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

// ── Sincronización (docs/06 › Casos de prueba obligatorios) ─────────────────
type Change = { table: string; row: Record<string, unknown> };
type PushResult = { id: string; status: 'accepted' | 'conflict' | 'invalid'; serverVersion?: number; reason?: string; serverRow?: Record<string, unknown> };

async function push(userId: string, changes: Change[]): Promise<PushResult[]> {
  await db.exec('set role service_role');
  try {
    const res = await db.query<{ r: PushResult[] }>('select sync_push($1, $2::jsonb) as r', [userId, JSON.stringify(changes)]);
    return res.rows[0]?.r ?? [];
  } finally {
    await db.exec('reset role');
  }
}

async function pull(userId: string, cursor = 0, limit = 500): Promise<Change[]> {
  await db.exec('set role service_role');
  try {
    const res = await db.query<{ r: Change[] }>('select sync_pull($1, $2, $3) as r', [userId, cursor, limit]);
    return res.rows[0]?.r ?? [];
  } finally {
    await db.exec('reset role');
  }
}

const pocketRow = (over: Record<string, unknown> = {}) => ({
  id: newId(),
  user_id: userA,
  name: 'Efectivo',
  kind: 'cash',
  icon: 'Money',
  color: '#B5562F',
  initial_balance: 0,
  include_in_total: true,
  sort_order: 0,
  archived_at: null,
  created_at: now,
  updated_at: now,
  deleted_at: null,
  ...over,
});

describe('sync_push: gana el más reciente (RF-SYNC-04)', () => {
  it('inserts new rows and returns their server_version', async () => {
    const p = pocketRow();
    const [r] = await push(userA, [{ table: 'pockets', row: p }]);
    expect(r).toMatchObject({ id: p.id, status: 'accepted' });
    expect(r?.serverVersion).toBeGreaterThan(0);
  });

  it('caso 2: re-sending the same batch does not duplicate anything', async () => {
    const p = pocketRow();
    await push(userA, [{ table: 'pockets', row: p }]);
    const [again] = await push(userA, [{ table: 'pockets', row: p }]);
    expect(again?.status).toBe('conflict');
    const count = await db.query<{ n: number }>('select count(*)::int as n from pockets');
    expect(count.rows[0]?.n).toBe(1);
  });

  it('caso 3: the newest edit wins; an older one gets the server row back', async () => {
    const p = pocketRow();
    await push(userA, [{ table: 'pockets', row: p }]);
    const [newer] = await push(userA, [{ table: 'pockets', row: { ...p, name: 'Billetera', updated_at: '2026-12-15T17:35:00.000Z' } }]);
    expect(newer?.status).toBe('accepted');
    const [older] = await push(userA, [{ table: 'pockets', row: { ...p, name: 'Viejo', updated_at: '2026-12-15T17:32:00.000Z' } }]);
    expect(older).toMatchObject({ status: 'conflict', serverRow: { name: 'Billetera' } });
  });

  it('caso 5: a delete made later wins over an earlier edit from another phone', async () => {
    const p = pocketRow();
    await push(userA, [{ table: 'pockets', row: p }]);
    await push(userA, [{ table: 'pockets', row: { ...p, deleted_at: '2026-12-15T17:40:00.000Z', updated_at: '2026-12-15T17:40:00.000Z' } }]);
    const [edit] = await push(userA, [{ table: 'pockets', row: { ...p, name: 'Otro', updated_at: '2026-12-15T17:38:00.000Z' } }]);
    expect(edit?.status).toBe('conflict');
    expect(edit?.serverRow?.deleted_at).not.toBeNull();
  });

  it('caso 6: a phone clock 1 hour ahead gets the server time', async () => {
    const future = new Date(Date.now() + 3_600_000).toISOString();
    const p = pocketRow({ updated_at: future });
    await push(userA, [{ table: 'pockets', row: p }]);
    const res = await db.query<{ ahead: boolean }>(
      `select updated_at > now() + interval '5 minutes' as ahead from pockets where id = $1`,
      [p.id],
    );
    expect(res.rows[0]?.ahead).toBe(false);
  });

  it('uses the user of the token, never the one in the row, and cannot touch other users rows', async () => {
    const p = pocketRow({ user_id: userB });
    await push(userA, [{ table: 'pockets', row: p }]);
    const owner = await db.query<{ user_id: string }>('select user_id from pockets where id = $1', [p.id]);
    expect(owner.rows[0]?.user_id).toBe(userA);
    const [hijack] = await push(userB, [{ table: 'pockets', row: { ...p, name: 'Mío', updated_at: '2026-12-15T18:00:00.000Z' } }]);
    expect(hijack).toMatchObject({ status: 'invalid', reason: 'Ese registro no existe' });
  });

  it('marks only the bad row invalid and keeps the rest of the batch', async () => {
    const good = pocketRow();
    const orphan = { id: newId(), user_id: userA, type: 'expense', amount: 3200, pocket_id: newId(), to_pocket_id: null, category_id: newId(), goal_id: null, note: null, occurred_at: now, source: 'manual', recurring_rule_id: null, created_at: now, updated_at: now, deleted_at: null };
    const results = await push(userA, [
      { table: 'pockets', row: good },
      { table: 'transactions', row: orphan },
      { table: 'pockets', row: pocketRow({ amount: 1, color: 'rojo' }) },
    ]);
    expect(results.map((r) => r.status)).toEqual(['accepted', 'invalid', 'invalid']);
    expect(results[1]?.reason).toMatch(/foreign key/);
  });

  it('profiles: only your own, and the username never changes through sync', async () => {
    await db.query(`insert into profiles (id, username, display_name, updated_at) values ($1, 'caro.92', 'Caro', $2)`, [userA, now]);
    const later = '2099-01-01T00:00:00.000Z'; // also checks the clock guard does not break profiles
    const [mine] = await push(userA, [{ table: 'profiles', row: { id: userA, username: 'otra', display_name: 'Carolina', avatar_color: '#396354', prefs: { tema: 'oscuro' }, updated_at: later } }]);
    expect(mine?.status).toBe('accepted');
    const row = await db.query<{ username: string; display_name: string }>('select username, display_name from profiles where id = $1', [userA]);
    expect(row.rows[0]).toEqual({ username: 'caro.92', display_name: 'Carolina' });
    const [other] = await push(userB, [{ table: 'profiles', row: { id: userA, display_name: 'X', avatar_color: '#396354', prefs: {}, updated_at: now } }]);
    expect(other?.status).toBe('invalid');
  });

  it('signed-in users cannot call the sync functions directly (only the API can)', async () => {
    await asUser(userA);
    await expect(db.query('select sync_pull($1, 0, 10)', [userB])).rejects.toThrow(/permission denied/);
    await asUser(null);
  });
});

describe('sync_pull: cursor (RF-SYNC-03)', () => {
  it('returns only my rows newer than the cursor, deleted ones included, in order', async () => {
    const a = pocketRow();
    await push(userA, [{ table: 'pockets', row: a }]);
    await push(userB, [{ table: 'pockets', row: pocketRow() }]);
    const first = await pull(userA);
    expect(first.map((c) => c.row.id)).toEqual([a.id]);
    const cursor = Number(first[0]?.row.server_version);
    expect(await pull(userA, cursor)).toEqual([]);
    await push(userA, [{ table: 'pockets', row: { ...a, deleted_at: '2026-12-15T18:00:00.000Z', updated_at: '2026-12-15T18:00:00.000Z' } }]);
    const next = await pull(userA, cursor);
    expect(next).toHaveLength(1);
    expect(next[0]?.row.deleted_at).not.toBeNull();
  });

  it('caso 8: 2.000 rows come in pages without gaps nor repeats', async () => {
    const rows = Array.from({ length: 2000 }, (_, i) => pocketRow({ name: `B${i}` }));
    for (let i = 0; i < rows.length; i += 200) {
      await push(userA, rows.slice(i, i + 200).map((row) => ({ table: 'pockets', row })));
    }
    const seen = new Set<unknown>();
    let cursor = 0;
    for (;;) {
      const page = await pull(userA, cursor, 500);
      if (page.length === 0) break;
      for (const c of page) seen.add(c.row.id);
      cursor = Number(page.at(-1)?.row.server_version);
    }
    expect(seen.size).toBe(2000);
  });
});

describe('fotos de perfil (RF-SET-02)', () => {
  it('creates a private avatars bucket, only for small images, and running it again keeps it private', async () => {
    await db.exec(`update storage.buckets set public = true where id = 'avatars'`);
    await db.exec(migrations.find((sql) => sql.includes("'avatars'")) ?? '');
    const row = (await db.query<{ public: boolean; file_size_limit: string; allowed_mime_types: string[] }>(
      `select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'avatars'`,
    )).rows[0];
    expect(row?.public).toBe(false);
    expect(Number(row?.file_size_limit)).toBe(2_097_152);
    expect(row?.allowed_mime_types).toEqual(['image/jpeg', 'image/png']);
  });
});

describe('correos y bancos (HU-91, HU-92)', () => {
  it('un aviso solo se registra una vez y el usuario no puede leerlos', async () => {
    const claim = () => db.query(`insert into email_events (user_id, kind, ref) values ($1, 'income', 'tx-1') on conflict do nothing returning ref`, [userA]);
    expect((await claim()).rows).toHaveLength(1);
    expect((await claim()).rows).toHaveLength(0);
    await asUser(userA);
    await expect(db.query('select * from email_events')).rejects.toThrow();
    await expect(db.query('select * from bank_link_codes')).rejects.toThrow();
    await asUser(null);
  });

  it('el bolsillo guarda solo los últimos 4 dígitos y la sincronización los lleva', async () => {
    const pocket = await insertPocket(userA);
    await expect(db.query(`update pockets set account_mask = '1234567890' where id = $1`, [pocket])).rejects.toThrow();
    await db.query(`update pockets set bank_name = 'Bancolombia', account_mask = '•••• 1234', linked_at = now() where id = $1`, [pocket]);
    const rows = (await db.query<{ rows: { table: string; row: { account_mask: string } }[] }>(`select sync_pull($1, 0, 50) as rows`, [userA])).rows[0]?.rows ?? [];
    expect(JSON.stringify(rows)).toContain('•••• 1234');
  });
});

describe('inicio con QR (HU-93)', () => {
  let n = 0;
  const hash = () => (++n).toString(16).padStart(64, '0');
  it('el usuario no puede leer los QR y un QR escaneado siempre tiene dueño', async () => {
    const insert = (id: string, status: string, user: string | null) =>
      db.query(
        `insert into qr_links (id, token_hash, browser_hash, code, browser_label, status, user_id, expires_at)
         values ($1, $2, $3, '123456', 'Chrome en Windows', $4, $5, now() + interval '3 minutes')`,
        [id, hash(), hash(), status, user],
      );
    await insert(newId(), 'pending', null);
    await expect(insert(newId(), 'scanned', null)).rejects.toThrow();
    await expect(insert(newId(), 'pending', userA)).rejects.toThrow();
    await asUser(userA);
    await expect(db.query('select * from qr_links')).rejects.toThrow();
    await asUser(null);
  });
});

describe('permisos mínimos (RNF-08)', () => {
  const grants = async (role: string) =>
    (
      await db.query<{ privilege_type: string }>(
        `select distinct privilege_type from information_schema.role_table_grants
         where table_schema = 'public' and grantee = $1 order by 1`,
        [role],
      )
    ).rows.map((r) => r.privilege_type);

  it('anon no tiene ningún permiso y authenticated solo lee, crea y edita', async () => {
    expect(await grants('anon')).toEqual([]);
    expect(await grants('authenticated')).toEqual(['INSERT', 'SELECT', 'UPDATE']);
  });

  it('las tablas que se creen después tampoco le dan TRUNCATE a nadie de la API', async () => {
    await db.exec('create table public.tabla_nueva (id int)');
    expect(await grants('anon')).toEqual([]);
    expect(await grants('authenticated')).toEqual(['INSERT', 'SELECT', 'UPDATE']);
  });
});
