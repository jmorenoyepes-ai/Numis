import { newId } from '@numis/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { createTestDb } from '@/db/testing/node-sqlite';
import {
  goalsRepo,
  pocketsRepo,
  RepoError,
  transactionsRepo,
  type PocketRow,
  type RepoContext,
} from '@/repos';
import {
  applyGoalNotices,
  GOAL_DONE_PREFIX,
  GOAL_NOTICE_PREFIX,
  goalsToCelebrate,
  goalNoticesEnabled,
  noticesKey,
  planGoalNotices,
  type Notifier,
  type PlannedNotice,
} from './reminders';
import { depositToGoal, goalDetail, goalsOverview, withdrawFromGoal } from './service';

let ctx: RepoContext;
let clock: Date;
let nequi: PocketRow;
const tick = () => {
  clock = new Date(clock.getTime() + 60_000);
};
const viaje = () =>
  goalsRepo.create(ctx, {
    name: 'Viaje',
    target_amount: 600_000,
    deadline: '2027-02-12',
    icon: 'Airplane',
    color: '#396354',
  });
const balance = (pocketId: string) => transactionsRepo.balances(ctx).byPocket.get(pocketId);
const code = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return e instanceof RepoError ? e.code : String(e);
  }
  return 'no error';
};

beforeEach(async () => {
  clock = new Date(2026, 11, 15, 10, 0); // 15 dic 2026: 60 days to 12 feb 2027 counting today
  ctx = { db: await createTestDb(), userId: newId(), now: () => clock };
  nequi = pocketsRepo.create(ctx, {
    name: 'Nequi',
    kind: 'digital_wallet',
    icon: 'Wallet',
    color: '#396354',
    initial_balance: 100_000,
  });
});

describe('goals (HU-32..35)', () => {
  it('a goal of $ 600.000 in 60 days shows $ 10.000 / 70.000 / 300.000 (HU-32)', () => {
    const goal = viaje();
    const view = goalDetail(ctx, goal.id, clock);
    expect(view).toMatchObject({
      saved: 0,
      remaining: 600_000,
      progress: 0,
      status: 'active',
      sync_status: 'pending',
    });
    expect(view?.plan).toMatchObject({
      daysLeft: 60,
      daily: 10_000,
      weekly: 70_000,
      monthly: 300_000,
    });
    expect(view?.scenarios).toEqual([]);
  });

  it('without deadline shows scenarios instead of a plan (RF-GOAL-04)', () => {
    const goal = goalsRepo.create(ctx, {
      name: 'Moto',
      target_amount: 10_000,
      icon: 'Motorcycle',
      color: '#9A4322',
    });
    const view = goalDetail(ctx, goal.id, clock);
    expect(view?.plan).toBeNull();
    expect(view?.scenarios.map((s) => s.days)).toEqual([5, 2, 1]);
  });

  it('depositing $ 30.000 from Nequi leaves Nequi at $ 70.000 and the goal at $ 30.000 (HU-33)', () => {
    const goal = viaje();
    const { completed, message } = depositToGoal(ctx, {
      goalId: goal.id,
      pocketId: nequi.id,
      amount: 30_000,
    });
    expect(completed).toBe(false);
    expect(message).toBe('Listo: $ 30.000 a Viaje');
    expect(balance(nequi.id)).toBe(70_000);
    expect(goalsRepo.saved(ctx, goal.id)).toBe(30_000);
    // the plan is computed again with the deposit (RF-GOAL-03)
    expect(goalDetail(ctx, goal.id, clock)?.plan?.daily).toBe(9_500);
  });

  it('withdrawing gives the money back to a pocket, never more than what the goal has', () => {
    const goal = viaje();
    depositToGoal(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 30_000 });
    const efectivo = pocketsRepo.create(ctx, {
      name: 'Efectivo',
      kind: 'cash',
      icon: 'Money',
      color: '#8A5A14',
    });
    expect(
      withdrawFromGoal(ctx, { goalId: goal.id, pocketId: efectivo.id, amount: 10_000 }).message,
    ).toBe('Listo: sacaste $ 10.000 de Viaje');
    expect(balance(efectivo.id)).toBe(10_000);
    expect(goalsRepo.saved(ctx, goal.id)).toBe(20_000);
    expect(
      code(() => goalsRepo.withdraw(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 20_001 })),
    ).toBe('NOT_ENOUGH_MONEY');
  });

  it('goal movements are not income nor expense, and show in the goal detail', () => {
    const goal = viaje();
    depositToGoal(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 30_000 });
    tick();
    withdrawFromGoal(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 5_000 });
    const detail = goalDetail(ctx, goal.id, clock);
    expect(detail?.movements.map((m) => m.type)).toEqual(['goal_withdrawal', 'goal_deposit']);
    expect(
      transactionsRepo.forReport(ctx, '2026-01-01T00:00:00.000Z', '2028-01-01T00:00:00.000Z'),
    ).toEqual([]);
  });

  it('the deposit that reaches the target says so, for the celebration (HU-35)', () => {
    const goal = goalsRepo.create(ctx, {
      name: 'Tenis',
      target_amount: 50_000,
      icon: 'Sneaker',
      color: '#B5562F',
    });
    expect(
      depositToGoal(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 20_000 }).completed,
    ).toBe(false);
    const last = depositToGoal(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 30_000 });
    expect(last).toMatchObject({ completed: true, message: '¡Lo lograste! Completaste Tenis' });
    expect(goalDetail(ctx, goal.id, clock)?.status).toBe('completed');
    // a completed goal takes no more money (RF-GOAL-08)
    expect(() =>
      depositToGoal(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 1_000 }),
    ).toThrow('Tenis ya está cumplida');
  });

  it('a deposit never takes more than the pocket has nor more than the goal lacks (RF-GOAL-08)', () => {
    const goal = goalsRepo.create(ctx, {
      name: 'Tenis',
      target_amount: 50_000,
      icon: 'Sneaker',
      color: '#B5562F',
    });
    const pobre = pocketsRepo.create(ctx, {
      name: 'Alcancía',
      kind: 'cash',
      icon: 'Money',
      color: '#B5562F',
      initial_balance: 8_000,
    });
    expect(() =>
      depositToGoal(ctx, { goalId: goal.id, pocketId: pobre.id, amount: 9_000 }),
    ).toThrow('En Alcancía solo hay $ 8.000');
    depositToGoal(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 45_000 });
    expect(() =>
      depositToGoal(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 6_000 }),
    ).toThrow('A Tenis solo le faltan $ 5.000');
    expect(goalsRepo.room(ctx, goal.id, pobre.id)).toEqual({
      pocket: 8_000,
      goal: 5_000,
      max: 5_000,
    });
  });

  it('an expired goal can extend its deadline or adjust its amount (HU-34)', () => {
    const goal = viaje();
    clock = new Date(2027, 1, 13, 9);
    expect(goalDetail(ctx, goal.id, clock)).toMatchObject({ status: 'expired', plan: null });
    // "Extender plazo": the plan is computed again for the new date
    goalsRepo.update(ctx, goal.id, { deadline: '2027-03-14' });
    expect(goalDetail(ctx, goal.id, clock)).toMatchObject({
      status: 'active',
      plan: { daysLeft: 30, daily: 20_000 },
    });

    // "Ajustar monto": lowering the target to what is saved completes it
    depositToGoal(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 40_000 });
    goalsRepo.update(ctx, goal.id, { deadline: '2027-02-12', target_amount: 40_000 });
    expect(goalDetail(ctx, goal.id, clock)?.status).toBe('completed');
    expect(code(() => goalsRepo.update(ctx, goal.id, { target_amount: 0 }))).not.toBe('no error');
  });

  it('a goal with money can not be archived nor deleted until it is withdrawn (RF-GOAL-07)', () => {
    const goal = viaje();
    depositToGoal(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 30_000 });
    expect(code(() => goalsRepo.archive(ctx, goal.id))).toBe('GOAL_HAS_MONEY');
    expect(code(() => goalsRepo.remove(ctx, goal.id))).toBe('GOAL_HAS_MONEY');
    withdrawFromGoal(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 30_000 });
    goalsRepo.archive(ctx, goal.id);
    expect(
      code(() => goalsRepo.deposit(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 1 })),
    ).toBe('INVALID_REFERENCE');
    expect(goalsOverview(ctx, clock).goals).toEqual([]);
    expect(goalsOverview(ctx, clock, { includeArchived: true }).goals[0]?.status).toBe('archived');
    goalsRepo.remove(ctx, goal.id);
    expect(goalsRepo.get(ctx, goal.id)).toBeUndefined();
  });

  it('lists expired goals first and adds what is saved', () => {
    const a = viaje();
    tick();
    const b = goalsRepo.create(ctx, {
      name: 'Celular',
      target_amount: 900_000,
      deadline: '2026-12-10',
      icon: 'Phone',
      color: '#9A4322',
    });
    depositToGoal(ctx, { goalId: a.id, pocketId: nequi.id, amount: 10_000 });
    depositToGoal(ctx, { goalId: b.id, pocketId: nequi.id, amount: 5_000 });
    const overview = goalsOverview(ctx, clock);
    expect(overview.goals.map((g) => [g.name, g.status])).toEqual([
      ['Celular', 'expired'],
      ['Viaje', 'active'],
    ]);
    expect(overview.totalSaved).toBe(15_000);
  });
});

describe('goal notices (RF-NOTIF-03)', () => {
  class FakeNotifier implements Notifier {
    granted = true;
    scheduled = new Map<string, PlannedNotice>();
    other = ['numis-reminder:daily'];
    allowed = async () => this.granted;
    scheduledIds = async (prefix: string) =>
      [...this.scheduled.keys(), ...this.other].filter((id) => id.startsWith(prefix));
    cancel = async (id: string) => {
      this.scheduled.delete(id);
    };
    schedule = async (n: PlannedNotice) => {
      this.scheduled.set(n.id, n);
    };
  }

  it('plans "falta una semana" and "se venció" with the goal name and what is missing', () => {
    const goal = viaje();
    depositToGoal(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 100_000 });
    const notices = planGoalNotices(goalsOverview(ctx, clock).goals, clock);
    expect(notices).toEqual([
      {
        id: `${GOAL_NOTICE_PREFIX}${goal.id}:due-soon`,
        at: new Date(2027, 1, 5, 9),
        title: 'A Viaje le queda una semana',
        body: 'Te faltan $ 500.000 para completarla.',
      },
      {
        id: `${GOAL_NOTICE_PREFIX}${goal.id}:expired`,
        at: new Date(2027, 1, 13, 9),
        title: 'Se venció el plazo de Viaje',
        body: 'Puedes extender el plazo o ajustar el monto.',
      },
    ]);
  });

  it('replaces only the goal notices, and does nothing without permission', async () => {
    const notifier = new FakeNotifier();
    viaje();
    notifier.scheduled.set(`${GOAL_NOTICE_PREFIX}old:expired`, {
      id: `${GOAL_NOTICE_PREFIX}old:expired`,
      at: clock,
      title: '',
      body: '',
    });
    const notices = planGoalNotices(goalsOverview(ctx, clock).goals, clock);
    expect(await applyGoalNotices(notifier, notices)).toBe(true);
    expect([...notifier.scheduled.keys()].sort()).toEqual(notices.map((n) => n.id).sort());
    expect(notifier.other).toEqual(['numis-reminder:daily']);

    notifier.granted = false;
    expect(await applyGoalNotices(notifier, [])).toBe(false);
    expect(notifier.scheduled.size).toBe(2);
  });

  it('the key changes when the plan changes', () => {
    const goal = viaje();
    const before = noticesKey(planGoalNotices(goalsOverview(ctx, clock).goals, clock));
    expect(noticesKey(planGoalNotices(goalsOverview(ctx, clock).goals, clock))).toBe(before);
    depositToGoal(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 1_000 });
    expect(noticesKey(planGoalNotices(goalsOverview(ctx, clock).goals, clock))).not.toBe(before);
  });

  it('can be turned off in the preferences (RF-NOTIF-06)', () => {
    expect(goalNoticesEnabled({})).toBe(true);
    expect(goalNoticesEnabled(undefined)).toBe(true);
    expect(goalNoticesEnabled({ notifications: { goals: false } })).toBe(false);
    expect(goalNoticesEnabled({ notifications: { goals: true, budget: false } })).toBe(true);
  });
});

describe('aviso de meta cumplida (RF-NOTIF-03, HU-35)', () => {
  const tenis = () =>
    goalsRepo.create(ctx, {
      name: 'Tenis',
      target_amount: 50_000,
      icon: 'Sneaker',
      color: '#B5562F',
    });
  const goals = () => goalsOverview(ctx, clock).goals;

  it('la primera vez solo anota las metas ya cumplidas, sin avisar', () => {
    const goal = tenis();
    depositToGoal(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 50_000 });
    expect(goalsToCelebrate(goals(), null, clock)).toEqual({ notices: [], celebrated: [goal.id] });
  });

  it('avisa una sola vez cuando se cumple', () => {
    const goal = tenis();
    let celebrated = goalsToCelebrate(goals(), null, clock).celebrated;
    depositToGoal(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 50_000 });

    const first = goalsToCelebrate(goals(), celebrated, clock);
    expect(first.notices).toHaveLength(1);
    expect(first.notices[0]).toMatchObject({
      title: '¡Cumpliste tu meta Tenis! 🎉',
      body: 'Juntaste $ 50.000. Tú decides si retiras la plata o la dejas ahí.',
      url: `/(app)/meta/${goal.id}`,
    });
    expect(first.notices[0]?.id.startsWith(GOAL_DONE_PREFIX)).toBe(true);
    celebrated = first.celebrated;

    expect(goalsToCelebrate(goals(), celebrated, clock).notices).toEqual([]);
  });

  it('si retiras y la vuelves a cumplir, avisa otra vez', () => {
    const goal = tenis();
    depositToGoal(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 50_000 });
    let celebrated = goalsToCelebrate(goals(), null, clock).celebrated;
    tick();
    withdrawFromGoal(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 10_000 });
    celebrated = goalsToCelebrate(goals(), celebrated, clock).celebrated;
    expect(celebrated).toEqual([]);
    tick();
    depositToGoal(ctx, { goalId: goal.id, pocketId: nequi.id, amount: 10_000 });
    expect(goalsToCelebrate(goals(), celebrated, clock).notices).toHaveLength(1);
  });
});
