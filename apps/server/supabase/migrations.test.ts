import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { newId } from '@numis/shared';
import { beforeEach, describe, expect, it } from 'vitest';

const here = import.meta.dirname;
const read = (...parts: string[]) => readFileSync(join(here, ...parts), 'utf8');
const migrations = readdirSync(join(here, 'migrations'))
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((f) => read('migrations', f));

const now = '2026-12-15T17:30:00.000Z';
let db: PGlite;
const userA = newId();
const userB = newId();

async function asUser(userId: string | null) {
  if (userId === null) {
    await db.exec('reset role');
    return;
  }
  await db.exec(`set role authenticated; set request.jwt.claim.sub = '${userId}'`);
}

async function insertPocket(userId: string, id = newId()) {
  await db.query(
    `insert into pockets (id, user_id, name, kind, icon, color, created_at, updated_at)
     values ($1, $2, 'Efectivo', 'cash', 'wallet', '#B5562F', $3, $3)`,
    [id, userId, now],
  );
  return id;
}

async function insertCategory(userId: string, id = newId()) {
  await db.query(
    `insert into categories (id, user_id, name, kind, icon, color, created_at, updated_at)
     values ($1, $2, 'Transporte', 'expense', 'bus', '#5B6B3A', $3, $3)`,
    [id, userId, now],
  );
  return id;
}

type Tx = Partial<Record<string, string | number | null>>;
async function insertTx(row: Tx) {
  const tx = {
    id: newId(),
    user_id: userA,
    type: 'expense',
    amount: 3200,
    pocket_id: null,
    to_pocket_id: null,
    category_id: null,
    goal_id: null,
    ...row,
  };
  await db.query(
    `insert into transactions (id, user_id, type, amount, pocket_id, to_pocket_id, category_id,
       goal_id, occurred_at, source, created_at, updated_at)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'manual', $9, $9)`,
    [tx.id, tx.user_id, tx.type, tx.amount, tx.pocket_id, tx.to_pocket_id, tx.category_id, tx.goal_id, now],
  );
  return tx.id as string;
}

beforeEach(async () => {
  db = new PGlite();
  await db.exec(read('test', 'supabase-stub.sql'));
  for (const sql of migrations) await db.exec(sql);
  await db.query('insert into auth.users (id) values ($1), ($2)', [userA, userB]);
});

describe('esquema inicial', () => {
  it('assigns a new, ever-growing server_version on every write (docs/06)', async () => {
    const p = await insertPocket(userA);
    const c = await insertCategory(userA);
    const v = async (table: string, id: string) =>
      Number((await db.query<{ v: string }>(`select server_version as v from ${table} where id = $1`, [id])).rows[0]?.v);

    const v1 = await v('pockets', p);
    const v2 = await v('categories', c);
    expect(v1).toBeGreaterThan(0);
    expect(v2).toBeGreaterThan(v1);

    await db.query(`update pockets set name = 'Nequi', updated_at = $2 where id = $1`, [p, now]);
    expect(await v('pockets', p)).toBeGreaterThan(v2);
  });

  it('enforces the columns of each transaction type', async () => {
    const pocket = await insertPocket(userA);
    const other = await insertPocket(userA);
    const category = await insertCategory(userA);

    await expect(insertTx({ pocket_id: pocket, category_id: category })).resolves.toBeTruthy();
    await expect(insertTx({ pocket_id: pocket })).rejects.toThrow(/transactions_category_by_type/);
    await expect(insertTx({ type: 'transfer', pocket_id: pocket, to_pocket_id: other })).resolves.toBeTruthy();
    await expect(insertTx({ type: 'transfer', pocket_id: pocket, to_pocket_id: pocket })).rejects.toThrow(
      /transactions_transfer_target/,
    );
    await expect(insertTx({ type: 'goal_deposit', pocket_id: pocket })).rejects.toThrow(/transactions_goal_by_type/);
  });

  it('rejects zero and negative amounts (RNF-06)', async () => {
    const pocket = await insertPocket(userA);
    const category = await insertCategory(userA);
    await expect(insertTx({ pocket_id: pocket, category_id: category, amount: 0 })).rejects.toThrow();
    await expect(insertTx({ pocket_id: pocket, category_id: category, amount: -500 })).rejects.toThrow();
  });

  it('accepts children before parents inside one sync batch (deferred foreign keys)', async () => {
    const pocket = newId();
    const category = newId();
    await db.exec('begin');
    await insertTx({ pocket_id: pocket, category_id: category });
    await insertCategory(userA, category);
    await insertPocket(userA, pocket);
    await db.exec('commit');
    const count = await db.query<{ n: number }>('select count(*)::int as n from transactions');
    expect(count.rows[0]?.n).toBe(1);
  });

  it('allows repeated names (they are validated in the app, docs/05)', async () => {
    await insertPocket(userA);
    await expect(insertPocket(userA)).resolves.toBeTruthy();
  });
});

describe('RLS: each user only reaches their own rows (RNF-08)', () => {
  it('hides other users rows and blocks writing as someone else', async () => {
    await insertPocket(userA);
    await insertPocket(userB);

    await asUser(userA);
    const visible = await db.query<{ user_id: string }>('select user_id from pockets');
    expect(visible.rows).toHaveLength(1);
    expect(visible.rows[0]?.user_id).toBe(userA);

    await expect(insertPocket(userB)).rejects.toThrow(/row-level security/);
    await expect(insertPocket(userA)).resolves.toBeTruthy();

    const updated = await db.query(`update pockets set name = 'hack' where user_id = $1`, [userB]);
    expect(updated.affectedRows).toBe(0);
    await asUser(null);
  });

  it('blocks hard deletes for signed-in users (soft delete only)', async () => {
    await insertPocket(userA);
    await asUser(userA);
    await expect(db.query('delete from pockets')).rejects.toThrow(/permission denied/);
    await asUser(null);
  });

  it('lets the server role (service_role) read and write every table', async () => {
    await db.exec('set role service_role');
    await insertPocket(userA);
    await insertPocket(userB);
    const all = await db.query<{ n: number }>('select count(*)::int as n from pockets');
    expect(all.rows[0]?.n).toBe(2);
    await db.query(`insert into profiles (id, username, display_name) values ($1, 'caro.92', 'Caro')`, [userA]);
    await db.exec('reset role');
  });

  it('profiles: username must be lowercase and unique', async () => {
    const profile = (id: string, username: string) =>
      db.query(`insert into profiles (id, username, display_name) values ($1, $2, 'Caro')`, [id, username]);
    await expect(profile(userA, 'caro.92')).resolves.toBeTruthy();
    await expect(profile(userB, 'caro.92')).rejects.toThrow(/unique/);
    await expect(profile(userB, 'Caro')).rejects.toThrow(/check/);
  });
});
