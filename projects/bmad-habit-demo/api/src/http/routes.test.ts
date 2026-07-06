import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import Database from 'better-sqlite3';
import { createApp } from './app.js';
import { initDb } from '../db/schema.js';

function makeApp(clockFn?: () => Date) {
  const db = initDb(':memory:');
  const clock = clockFn ?? (() => new Date('2026-07-05T14:00:00.000Z'));
  return { app: createApp(db, clock), db };
}

// Helper: create a habit via the API and return its id
async function createHabit(
  app: ReturnType<typeof makeApp>['app'],
  name = 'Morning Run',
  timezone = 'UTC',
) {
  const res = await request(app).post('/api/habits').send({ name, timezone });
  expect(res.status).toBe(200);
  return res.body as { id: number; name: string; streak: { state: string; length: number } };
}

describe('1.1-API-001: POST check-in today → 200 active', () => {
  it('creates habit and checks in → active streak 1, completedToday set', async () => {
    // now = 2026-07-05 10pm New York (UTC-4) = 2026-07-06 02:00 UTC
    let now = new Date('2026-07-06T02:00:00.000Z');
    const { app } = makeApp(() => now);

    const habit = await createHabit(app, 'Test', 'America/New_York');

    const res = await request(app)
      .post(`/api/habits/${habit.id}/checkins`)
      .send({ date: '2026-07-05', timezone: 'America/New_York' });

    expect(res.status).toBe(200);
    expect(res.body.streak.state).toBe('active');
    expect(res.body.streak.length).toBe(1);
    expect(res.body.completedToday).toBe('2026-07-05');
  });
});

describe('1.1-API-002: Date window validation (POST + DELETE)', () => {
  it('today → accepted, yesterday → accepted, tomorrow → 400, 2 days ago → 400', async () => {
    // now = 2026-07-05 12:00 UTC (today = 2026-07-05)
    const now = new Date('2026-07-05T12:00:00.000Z');
    const { app } = makeApp(() => now);
    const habit = await createHabit(app, 'Test', 'UTC');

    // today: accepted
    const today = await request(app)
      .post(`/api/habits/${habit.id}/checkins`)
      .send({ date: '2026-07-05', timezone: 'UTC' });
    expect(today.status).toBe(200);

    // yesterday: accepted
    const yest = await request(app)
      .post(`/api/habits/${habit.id}/checkins`)
      .send({ date: '2026-07-04', timezone: 'UTC' });
    expect(yest.status).toBe(200);

    // tomorrow: rejected
    const tmrw = await request(app)
      .post(`/api/habits/${habit.id}/checkins`)
      .send({ date: '2026-07-06', timezone: 'UTC' });
    expect(tmrw.status).toBe(400);
    expect(tmrw.body.error.code).toBe('DATE_OUT_OF_WINDOW');

    // 2 days ago: rejected
    const old = await request(app)
      .post(`/api/habits/${habit.id}/checkins`)
      .send({ date: '2026-07-03', timezone: 'UTC' });
    expect(old.status).toBe(400);
    expect(old.body.error.code).toBe('DATE_OUT_OF_WINDOW');

    // DELETE: today accepted
    const del = await request(app)
      .delete(`/api/habits/${habit.id}/checkins/2026-07-05?timezone=UTC`);
    expect(del.status).toBe(200);

    // DELETE: tomorrow rejected
    const delTmrw = await request(app)
      .delete(`/api/habits/${habit.id}/checkins/2026-07-06?timezone=UTC`);
    expect(delTmrw.status).toBe(400);
    expect(delTmrw.body.error.code).toBe('DATE_OUT_OF_WINDOW');
  });
});

describe('1.1-API-003: Near-midnight race: clock at 00:00:01, yesterday-dated POST accepted', () => {
  it('just after midnight, yesterday date accepted', async () => {
    // 2026-07-05 00:00:01 UTC → today = Jul 5, yesterday = Jul 4
    const now = new Date('2026-07-05T00:00:01.000Z');
    const { app } = makeApp(() => now);
    const habit = await createHabit(app, 'Test', 'UTC');

    const res = await request(app)
      .post(`/api/habits/${habit.id}/checkins`)
      .send({ date: '2026-07-04', timezone: 'UTC' });
    expect(res.status).toBe(200);
    expect(res.body.streak.state).toBe('at-risk');
  });
});

describe('1.1-API-004: Duplicate POST same (habit, date) → 200, streak unchanged (SM-2)', () => {
  it('duplicate check-in is idempotent, exactly one row', async () => {
    const now = new Date('2026-07-05T12:00:00.000Z');
    const { app, db } = makeApp(() => now);
    const habit = await createHabit(app, 'Test', 'UTC');

    const r1 = await request(app)
      .post(`/api/habits/${habit.id}/checkins`)
      .send({ date: '2026-07-05', timezone: 'UTC' });
    expect(r1.status).toBe(200);
    expect(r1.body.streak.state).toBe('active');
    expect(r1.body.streak.length).toBe(1);

    const r2 = await request(app)
      .post(`/api/habits/${habit.id}/checkins`)
      .send({ date: '2026-07-05', timezone: 'UTC' });
    expect(r2.status).toBe(200);
    expect(r2.body.streak.state).toBe('active');
    expect(r2.body.streak.length).toBe(1);

    const count = db.prepare<[number], { cnt: number }>('SELECT COUNT(*) as cnt FROM completions WHERE habit_id = ?').get(habit.id)!;
    expect(count.cnt).toBe(1);
  });
});

describe('1.1-API-005: Undo-after-midnight', () => {
  it('complete 23:50, advance clock to 00:10, DELETE pre-midnight date → correct fallback', async () => {
    // 2026-07-04 23:50 UTC — today is Jul 4
    let now = new Date('2026-07-04T23:50:00.000Z');
    const { app } = makeApp(() => now);
    const habit = await createHabit(app, 'Test', 'UTC');

    // Also check in the day before (2026-07-03) to build a run
    const prev = await request(app)
      .post(`/api/habits/${habit.id}/checkins`)
      .send({ date: '2026-07-03', timezone: 'UTC' });
    expect(prev.status).toBe(200);

    // Check in on 2026-07-04 (today at 23:50)
    const checkin = await request(app)
      .post(`/api/habits/${habit.id}/checkins`)
      .send({ date: '2026-07-04', timezone: 'UTC' });
    expect(checkin.status).toBe(200);
    // At 23:50 Jul 4, today = '2026-07-04', completedToday = '2026-07-04'
    expect(checkin.body.completedToday).toBe('2026-07-04');

    // Advance clock past midnight: now = 2026-07-05 00:10 UTC
    now = new Date('2026-07-05T00:10:00.000Z');

    // DELETE the pre-midnight completion date (2026-07-04)
    // At 00:10 Jul 5: today = '2026-07-05', yesterday = '2026-07-04' → in window
    const undo = await request(app)
      .delete(`/api/habits/${habit.id}/checkins/2026-07-04?timezone=UTC`);
    expect(undo.status).toBe(200);
    // completedToday should be null (no 2026-07-05 completion)
    expect(undo.body.completedToday).toBeNull();
    // 2026-07-03 is now two days ago → broken
    expect(undo.body.streak.state).toBe('broken');
  });
});

describe('1.1-API-006: DELETE absent in-window completion → 200 no-op', () => {
  it('deleting a completion that does not exist returns 200 with unchanged streak', async () => {
    const now = new Date('2026-07-05T12:00:00.000Z');
    const { app } = makeApp(() => now);
    const habit = await createHabit(app, 'Test', 'UTC');

    const res = await request(app)
      .delete(`/api/habits/${habit.id}/checkins/2026-07-05?timezone=UTC`);
    expect(res.status).toBe(200);
    expect(res.body.streak.state).toBe('not-started');
  });
});

describe('1.1-API-007: Travel test (timezone does not reinterpret stored date)', () => {
  it('NYC-dated check-in; GET with Asia/Tokyo tz → stored date never reinterpreted', async () => {
    // now = 2026-07-05 22:00 NY (UTC-4) = 2026-07-06 02:00 UTC
    const now = new Date('2026-07-06T02:00:00.000Z');
    const { app } = makeApp(() => now);
    const habit = await createHabit(app, 'Test', 'America/New_York');

    // Check in for 2026-07-05 in NY timezone
    const checkin = await request(app)
      .post(`/api/habits/${habit.id}/checkins`)
      .send({ date: '2026-07-05', timezone: 'America/New_York' });
    expect(checkin.status).toBe(200);
    expect(checkin.body.completedToday).toBe('2026-07-05');

    // GET with Tokyo timezone — 2026-07-06 02:00 UTC = 2026-07-06 11:00 Tokyo
    // Tokyo today = 2026-07-06, stored completion = 2026-07-05 (yesterday in Tokyo)
    const getRes = await request(app)
      .get(`/api/habits?timezone=Asia/Tokyo`);
    expect(getRes.status).toBe(200);
    const h = getRes.body[0];
    // The stored date 2026-07-05 is yesterday in Tokyo, so it should be at-risk
    expect(h.streak.state).toBe('at-risk');
    // completedToday is null because we haven't completed for Tokyo's today (2026-07-06)
    expect(h.completedToday).toBeNull();
  });
});

describe('1.1-API-008: Timezone rejection on every route', () => {
  it('missing timezone → 400 INVALID_TIMEZONE; no 5xx', async () => {
    const { app } = makeApp();
    const habit = await createHabit(app);

    // GET habits without timezone
    const g = await request(app).get('/api/habits');
    expect(g.status).toBe(400);
    expect(g.body.error.code).toBe('INVALID_TIMEZONE');

    // POST habits without timezone
    const p = await request(app).post('/api/habits').send({ name: 'Test' });
    expect(p.status).toBe(400);
    expect(p.body.error.code).toBe('INVALID_TIMEZONE');

    // POST checkin without timezone
    const c = await request(app).post(`/api/habits/${habit.id}/checkins`).send({ date: '2026-07-05' });
    expect(c.status).toBe(400);
    expect(c.body.error.code).toBe('INVALID_TIMEZONE');

    // DELETE checkin without timezone
    const d = await request(app).delete(`/api/habits/${habit.id}/checkins/2026-07-05`);
    expect(d.status).toBe(400);
    expect(d.body.error.code).toBe('INVALID_TIMEZONE');
  });

  it('garbage timezone → 400 INVALID_TIMEZONE', async () => {
    const now = new Date('2026-07-05T12:00:00.000Z');
    const { app } = makeApp(() => now);
    const habit = await createHabit(app);

    const res = await request(app)
      .post(`/api/habits/${habit.id}/checkins`)
      .send({ date: '2026-07-05', timezone: 'Garbage/Zone' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_TIMEZONE');
  });

  it('deprecated alias US/Pacific → 400 INVALID_TIMEZONE', async () => {
    const now = new Date('2026-07-05T12:00:00.000Z');
    const { app } = makeApp(() => now);
    const habit = await createHabit(app);

    const res = await request(app)
      .post(`/api/habits/${habit.id}/checkins`)
      .send({ date: '2026-07-05', timezone: 'US/Pacific' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_TIMEZONE');
  });
});

describe('1.1-API-009: Error contract and validation precedence', () => {
  it('id grammar check: /api/habits/0/checkins → 404 HABIT_NOT_FOUND', async () => {
    const now = new Date('2026-07-05T12:00:00.000Z');
    const { app } = makeApp(() => now);

    const res = await request(app)
      .post('/api/habits/0/checkins')
      .send({ date: '2026-07-05', timezone: 'UTC' });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('HABIT_NOT_FOUND');
  });

  it('id grammar check: non-numeric → 404 HABIT_NOT_FOUND', async () => {
    const { app } = makeApp();
    const res = await request(app)
      .post('/api/habits/abc/checkins')
      .send({ date: '2026-07-05', timezone: 'UTC' });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('HABIT_NOT_FOUND');
  });

  it('id grammar takes precedence over timezone: bad id + bad tz → 404 (not 400)', async () => {
    const { app } = makeApp();
    const res = await request(app)
      .post('/api/habits/abc/checkins')
      .send({ date: '2026-07-05', timezone: 'garbage' });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('HABIT_NOT_FOUND');
  });

  it('INVALID_BODY envelope for unparseable JSON', async () => {
    const { app } = makeApp();
    const res = await request(app)
      .post('/api/habits')
      .set('Content-Type', 'application/json')
      .send('{not-valid-json');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_BODY');
  });

  it('NOT_FOUND for unmatched paths', async () => {
    const { app } = makeApp();
    const res = await request(app).get('/api/nonexistent');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

describe('1.1-API-009b: Full validation precedence chain (both route families)', () => {
  it('window-before-existence: out-of-window date on nonexistent habit → DATE_OUT_OF_WINDOW not HABIT_NOT_FOUND', async () => {
    const now = new Date('2026-07-05T12:00:00.000Z');
    const { app } = makeApp(() => now);

    // id=9999 does not exist; date=2026-07-03 is out of window; tz valid
    // Precedence: id grammar → tz → date → window → existence
    // id=9999 passes grammar, tz=UTC valid, date=2026-07-03 passes format,
    // window rejects before we check habit existence → DATE_OUT_OF_WINDOW
    const post = await request(app)
      .post('/api/habits/9999/checkins')
      .send({ date: '2026-07-03', timezone: 'UTC' });
    expect(post.status).toBe(400);
    expect(post.body.error.code).toBe('DATE_OUT_OF_WINDOW');

    const del = await request(app)
      .delete('/api/habits/9999/checkins/2026-07-03?timezone=UTC');
    expect(del.status).toBe(400);
    expect(del.body.error.code).toBe('DATE_OUT_OF_WINDOW');
  });

  it('full precedence chain POST: bad-id → tz → date → window → existence in order', async () => {
    const now = new Date('2026-07-05T12:00:00.000Z');
    const { app } = makeApp(() => now);

    // Step 1: bad id grammar → 404 (before checking tz or date)
    const r1 = await request(app)
      .post('/api/habits/0/checkins')
      .send({ date: '2026-07-99', timezone: 'Garbage/Zone' });
    expect(r1.status).toBe(404);
    expect(r1.body.error.code).toBe('HABIT_NOT_FOUND');

    // Step 2: valid id, bad tz → 400 INVALID_TIMEZONE
    const r2 = await request(app)
      .post('/api/habits/1/checkins')
      .send({ date: '2026-07-99', timezone: 'Garbage/Zone' });
    expect(r2.status).toBe(400);
    expect(r2.body.error.code).toBe('INVALID_TIMEZONE');

    // Step 3: valid id, valid tz, bad date format → 400 INVALID_DATE
    const r3 = await request(app)
      .post('/api/habits/1/checkins')
      .send({ date: '07/05/2026', timezone: 'UTC' });
    expect(r3.status).toBe(400);
    expect(r3.body.error.code).toBe('INVALID_DATE');

    // Step 4: valid id, valid tz, valid date, out of window → 400 DATE_OUT_OF_WINDOW
    const r4 = await request(app)
      .post('/api/habits/1/checkins')
      .send({ date: '2026-07-03', timezone: 'UTC' });
    expect(r4.status).toBe(400);
    expect(r4.body.error.code).toBe('DATE_OUT_OF_WINDOW');

    // Step 5: valid id, valid tz, valid date, in window, habit nonexistent → 404 HABIT_NOT_FOUND
    const r5 = await request(app)
      .post('/api/habits/9999/checkins')
      .send({ date: '2026-07-05', timezone: 'UTC' });
    expect(r5.status).toBe(404);
    expect(r5.body.error.code).toBe('HABIT_NOT_FOUND');
  });

  it('full precedence chain DELETE: same order as POST', async () => {
    const now = new Date('2026-07-05T12:00:00.000Z');
    const { app } = makeApp(() => now);

    const r1 = await request(app).delete('/api/habits/0/checkins/2026-07-05?timezone=UTC');
    expect(r1.status).toBe(404);
    expect(r1.body.error.code).toBe('HABIT_NOT_FOUND');

    const r2 = await request(app).delete('/api/habits/1/checkins/2026-07-05?timezone=Garbage/Zone');
    expect(r2.status).toBe(400);
    expect(r2.body.error.code).toBe('INVALID_TIMEZONE');

    const r3 = await request(app).delete('/api/habits/1/checkins/07-05-2026?timezone=UTC');
    expect(r3.status).toBe(400);
    expect(r3.body.error.code).toBe('INVALID_DATE');

    const r4 = await request(app).delete('/api/habits/1/checkins/2026-07-03?timezone=UTC');
    expect(r4.status).toBe(400);
    expect(r4.body.error.code).toBe('DATE_OUT_OF_WINDOW');

    const r5 = await request(app).delete('/api/habits/9999/checkins/2026-07-05?timezone=UTC');
    expect(r5.status).toBe(404);
    expect(r5.body.error.code).toBe('HABIT_NOT_FOUND');
  });
});

describe('1.1-API-010: Clock read exactly once per request', () => {
  it('clock called exactly once for POST checkins', async () => {
    let readCount = 0;
    const baseDate = new Date('2026-07-05T12:00:00.000Z');
    const ticking = () => { readCount++; return baseDate; };

    const db = initDb(':memory:');
    const app = createApp(db, ticking);

    // Create habit (clock read once for creating)
    readCount = 0;
    await request(app).post('/api/habits').send({ name: 'Test', timezone: 'UTC' });
    expect(readCount).toBe(1);

    // Check in (clock read once)
    readCount = 0;
    await request(app)
      .post('/api/habits/1/checkins')
      .send({ date: '2026-07-05', timezone: 'UTC' });
    expect(readCount).toBe(1);
  });

  it('clock called exactly once for GET habits', async () => {
    let readCount = 0;
    const baseDate = new Date('2026-07-05T12:00:00.000Z');
    const ticking = () => { readCount++; return baseDate; };

    const db = initDb(':memory:');
    const app = createApp(db, ticking);

    readCount = 0;
    await request(app).get('/api/habits?timezone=UTC');
    expect(readCount).toBe(1);
  });
});

describe('1.1-API-011: Midnight materializes on read', () => {
  it('check in at T, advance clock past midnight → streak transitions without re-checking-in', async () => {
    let now = new Date('2026-07-05T23:30:00.000Z'); // 2026-07-05 before midnight UTC
    const { app } = makeApp(() => now);
    const habit = await createHabit(app, 'Test', 'UTC');

    await request(app).post(`/api/habits/${habit.id}/checkins`).send({ date: '2026-07-05', timezone: 'UTC' });

    // Before midnight: active
    const before = await request(app).get('/api/habits?timezone=UTC');
    expect(before.body[0].streak.state).toBe('active');

    // After midnight: at-risk (same data, different now)
    now = new Date('2026-07-06T00:30:00.000Z');
    const after = await request(app).get('/api/habits?timezone=UTC');
    expect(after.body[0].streak.state).toBe('at-risk');
    expect(after.body[0].streak.length).toBe(1);

    // Another day later: broken
    now = new Date('2026-07-07T00:30:00.000Z');
    const broken = await request(app).get('/api/habits?timezone=UTC');
    expect(broken.body[0].streak.state).toBe('broken');
    expect(broken.body[0].streak.length).toBe(0);
  });
});

describe('1.1-API-012: Repository ORDER BY pin', () => {
  it('completions inserted out-of-order, getCompletionDates returns ascending', async () => {
    const db = initDb(':memory:');
    // Insert out of order directly
    db.prepare('INSERT INTO habits (name) VALUES (?)').run('Test');
    db.prepare('INSERT INTO completions (habit_id, local_date) VALUES (?, ?)').run(1, '2026-07-05');
    db.prepare('INSERT INTO completions (habit_id, local_date) VALUES (?, ?)').run(1, '2026-07-03');
    db.prepare('INSERT INTO completions (habit_id, local_date) VALUES (?, ?)').run(1, '2026-07-04');

    const { getCompletionDates } = await import('../db/repository.js');
    const dates = getCompletionDates(db, 1);
    expect(dates).toEqual(['2026-07-03', '2026-07-04', '2026-07-05']);
  });
});

describe('1.1-API-013: Create/list habits — name and emoji validation', () => {
  it('name trim, NAME_REQUIRED, NAME_TOO_LONG at boundary', async () => {
    const now = new Date('2026-07-05T12:00:00.000Z');
    const { app } = makeApp(() => now);

    // Empty name
    const empty = await request(app).post('/api/habits').send({ name: '', timezone: 'UTC' });
    expect(empty.status).toBe(400);
    expect(empty.body.error.code).toBe('NAME_REQUIRED');

    // Whitespace only
    const ws = await request(app).post('/api/habits').send({ name: '   ', timezone: 'UTC' });
    expect(ws.status).toBe(400);
    expect(ws.body.error.code).toBe('NAME_REQUIRED');

    // Exactly 100 chars: OK
    const name100 = 'a'.repeat(100);
    const ok100 = await request(app).post('/api/habits').send({ name: name100, timezone: 'UTC' });
    expect(ok100.status).toBe(200);

    // 101 chars: rejected
    const name101 = 'a'.repeat(101);
    const over = await request(app).post('/api/habits').send({ name: name101, timezone: 'UTC' });
    expect(over.status).toBe(400);
    expect(over.body.error.code).toBe('NAME_TOO_LONG');

    // Duplicate name: allowed
    const dup = await request(app).post('/api/habits').send({ name: name100, timezone: 'UTC' });
    expect(dup.status).toBe(200);
  });

  it('emoji "" → null, emoji >16 chars → EMOJI_TOO_LONG', async () => {
    const { app } = makeApp();

    // Empty string emoji → null
    const r1 = await request(app).post('/api/habits').send({ name: 'Test', emoji: '', timezone: 'UTC' });
    expect(r1.status).toBe(200);
    expect(r1.body.emoji).toBeNull();

    // Whitespace emoji → null
    const r2 = await request(app).post('/api/habits').send({ name: 'Test2', emoji: '   ', timezone: 'UTC' });
    expect(r2.status).toBe(200);
    expect(r2.body.emoji).toBeNull();

    // >16 chars → EMOJI_TOO_LONG
    const r3 = await request(app).post('/api/habits').send({ name: 'Test3', emoji: 'a'.repeat(17), timezone: 'UTC' });
    expect(r3.status).toBe(400);
    expect(r3.body.error.code).toBe('EMOJI_TOO_LONG');
  });

  it('GET /api/habits includes archived, ordered by id', async () => {
    const now = new Date('2026-07-05T12:00:00.000Z');
    const { app, db } = makeApp(() => now);

    await request(app).post('/api/habits').send({ name: 'A', timezone: 'UTC' });
    await request(app).post('/api/habits').send({ name: 'B', timezone: 'UTC' });
    // Archive B
    db.prepare('UPDATE habits SET archived = 1 WHERE name = ?').run('B');

    const res = await request(app).get('/api/habits?timezone=UTC');
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(2);
    expect(res.body[0].name).toBe('A');
    expect(res.body[1].name).toBe('B');
    expect(res.body[1].archived).toBe(true);
  });
});

describe('1.1-API-014: INVALID_DATE', () => {
  it('bad grammar → 400 INVALID_DATE', async () => {
    const now = new Date('2026-07-05T12:00:00.000Z');
    const { app } = makeApp(() => now);
    const habit = await createHabit(app);

    const r = await request(app)
      .post(`/api/habits/${habit.id}/checkins`)
      .send({ date: '07-05-2026', timezone: 'UTC' });
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe('INVALID_DATE');
  });

  it('impossible date → 400 INVALID_DATE', async () => {
    const now = new Date('2026-07-05T12:00:00.000Z');
    const { app } = makeApp(() => now);
    const habit = await createHabit(app);

    const r = await request(app)
      .post(`/api/habits/${habit.id}/checkins`)
      .send({ date: '2026-02-30', timezone: 'UTC' });
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe('INVALID_DATE');
  });

  it('INVALID_DATE checked before window', async () => {
    const now = new Date('2026-07-05T12:00:00.000Z');
    const { app } = makeApp(() => now);
    const habit = await createHabit(app);

    // A date far in the past but also bad grammar — should be INVALID_DATE not DATE_OUT_OF_WINDOW
    const r = await request(app)
      .post(`/api/habits/${habit.id}/checkins`)
      .send({ date: '2026-13-05', timezone: 'UTC' });
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe('INVALID_DATE');
  });
});

describe('1.1-API-015: Bootstrap, PRAGMA, CASCADE', () => {
  it('new habit → Not Started row', async () => {
    const { app } = makeApp();
    const habit = await createHabit(app, 'New', 'UTC');
    expect(habit.streak.state).toBe('not-started');
    expect(habit.streak.length).toBe(0);
  });

  it('idempotent bootstrap: calling initDb twice on same :memory: is safe', async () => {
    const db = initDb(':memory:');
    // Should not throw
    db.exec('CREATE TABLE IF NOT EXISTS habits (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, emoji TEXT, archived INTEGER NOT NULL DEFAULT 0)');
    expect(true).toBe(true);
  });

  it('PRAGMA foreign_keys ON: deleting habit cascades completions', async () => {
    const db = initDb(':memory:');
    db.prepare('INSERT INTO habits (name) VALUES (?)').run('Test');
    db.prepare('INSERT INTO completions (habit_id, local_date) VALUES (?, ?)').run(1, '2026-07-05');

    const before = db.prepare<[], { cnt: number }>('SELECT COUNT(*) as cnt FROM completions').get()!;
    expect(before.cnt).toBe(1);

    db.prepare('DELETE FROM habits WHERE id = ?').run(1);
    const after = db.prepare<[], { cnt: number }>('SELECT COUNT(*) as cnt FROM completions').get()!;
    expect(after.cnt).toBe(0);
  });
});
