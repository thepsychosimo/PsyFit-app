// Run: node tests/plan.test.js
const assert = require('assert');
const P = require('../js/plan.js');
const S = { gymDow: 6, firstGym: 'lower', start: '2026-11-30', stepsTarget: 9000 };

// schedule
assert.strictEqual(P.cycleStartFor(6, '2026-12-01'), '2026-11-30');
assert.strictEqual(P.cycleStartFor(3, '2026-12-01'), '2026-11-27'); // Wed gym -> Fri start
const wk = d => P.dayInfo(d, S);
assert.deepStrictEqual(P.weekDates('2026-11-30').map(d => wk(d).sid), ['upperA', 'lowerA', 'zone2', 'upperB', 'cond', 'gymLower', 'rest']);
assert.deepStrictEqual(P.weekDates('2026-12-07').map(d => wk(d).sid), ['upperA', 'lowerA', 'zone2', 'upperB', 'lowerB', 'gymUpper', 'rest']);
assert.strictEqual(wk('2026-12-05').type, 'A');
assert.strictEqual(wk('2026-12-21').blockWeek, 4);
assert.strictEqual(wk('2026-12-21').phase.deload, true);
assert.strictEqual(wk('2027-02-22').blockWeek, 1); // week 13 starts a new block
assert.strictEqual(P.dayInfo('2026-12-01', Object.assign({}, S, { firstGym: 'upper' })).type, 'B');

// set adjustments
const sets = (d, r) => Object.fromEntries(P.buildSession(d, S, r).list.map(e => [e.id, e.sets]));
assert.strictEqual(sets('2026-11-30')['ua.pull'], 3);            // baseline: -1 set
assert.strictEqual(sets('2026-12-14')['ua.pull'], 4);            // build: as written
assert.strictEqual(sets('2026-12-21')['ua.pull'], 2);            // deload: 4 -> 2
assert.strictEqual(sets('2026-12-28')['ua.pull'], 5);            // volume: +1 on mains
assert.strictEqual(sets('2026-12-28')['ua.row'], 3);
assert.strictEqual(sets('2026-12-14', { level: 'adjust' })['ua.pull'], 3);
const ubB = P.buildSession('2026-12-10', S, null);               // week 2 (B) Thursday
assert.ok(ubB.list.every(e => e.sets <= 2) && !ubB.list.some(e => e.fin));
const ubA = P.buildSession('2026-12-17', S, null);               // week 3 (A) Thursday
assert.ok(ubA.list.some(e => e.id === 'ub.emom'));
assert.ok(!P.buildSession('2026-12-15', S, null).list.some(e => e.fin)); // Lower A, week A: no finisher
assert.ok(P.buildSession('2026-12-08', S, null).list.some(e => e.fin));  // Lower A, week B: finisher
const off = P.buildSession('2026-12-14', S, { level: 'backoff' });
assert.strictEqual(off.sid, 'zone2'); assert.strictEqual(off.swapped, true);
assert.strictEqual(P.buildSession('2026-12-06', S, { level: 'backoff' }).sid, 'rest');

// readiness
const ci = c => ({ '2026-12-14': { checkin: c } });
assert.strictEqual(P.readiness({}, '2026-12-14'), null);
assert.strictEqual(P.readiness(ci({ sleepH: 7.5, energy: 4 }), '2026-12-14').level, 'push');
assert.strictEqual(P.readiness(ci({ sleepH: 6.5, energy: 4 }), '2026-12-14').level, 'adjust');
assert.strictEqual(P.readiness(ci({ sleepH: 6.5, soreness: 4 }), '2026-12-14').level, 'backoff');
assert.strictEqual(P.readiness(ci({ sleepH: 5.5 }), '2026-12-14').level, 'backoff');
assert.strictEqual(P.readiness(ci({ sleepH: 8, ill: true }), '2026-12-14').level, 'backoff');
const hr = {}; ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'].forEach(d => hr[d] = { checkin: { rhr: 55 } });
hr['2026-12-14'] = { checkin: { rhr: 59, sleepH: 8 } };
assert.strictEqual(P.readiness(hr, '2026-12-14').level, 'adjust');

// progression
const E = P.findExercise('ua.pull');
const h = (...r) => r.map(a => ({ sets: a.map(x => ({ r: x })) }));
assert.strictEqual(P.progression(h([6, 6, 6, 6], [6, 6, 6, 6]), E), 'up');
assert.strictEqual(P.progression(h([6, 6, 5, 5], [6, 6, 6, 6]), E), null);
assert.strictEqual(P.progression(h([4, 4, 4, 4], [5, 5, 5, 4], [6, 5, 5, 5]), E), 'down');

// review
const days = {};
const fill = (start, w, extra) => P.weekDates(start).forEach((d, i) => { days[d] = Object.assign({ weight: w, checkin: { steps: 9500, sleepH: 7.5, energy: 4, mood: 4 }, session: { done: i < 5 } }, extra && i === 6 ? extra : {}); });
fill('2026-11-30', 80, { waist: 90 }); fill('2026-12-07', 79.5, { waist: 89.5 });
let rv = P.review(days, S, '2026-12-07');
assert.ok(Math.abs(rv.change + 0.625) < 1e-9);
assert.strictEqual(rv.items[0].title, 'On target');
assert.strictEqual(rv.now.done, 5);
fill('2026-12-14', 79.5, { waist: 89.5 }); fill('2026-12-21', 79.5, { waist: 89.5 });
assert.strictEqual(P.review(days, S, '2026-12-21').items[0].title, 'Loss has stalled for 2 weeks');
fill('2026-12-28', 79.5, { waist: 88.5 });
assert.strictEqual(P.review(days, S, '2026-12-28').items[0].title, 'Recomposition');
P.weekDates('2026-12-28').slice(0, 3).forEach(d => { days[d].checkin.energy = 2; });
assert.ok(P.review(days, S, '2026-12-28').items.some(i => i.tone === 'crit'));
assert.strictEqual(P.avg7(days, '2026-12-06'), 80);
// swapping in the extra plan
const bp = P.buildSession('2026-12-15', S, null, 'blueprint');
assert.strictEqual(bp.sid, 'blueprint'); assert.strictEqual(bp.list.length, 6);
assert.ok(bp.list.every(e => e.sets === 3));
assert.strictEqual(P.buildSession('2026-12-15', S, { level: 'backoff' }, 'blueprint').sid, 'zone2');
assert.strictEqual(P.buildSession('2026-12-15', S, null, 'nope').sid, 'lowerA');
// 28-day challenge
const C = Object.assign({}, S, { program: 'c28', c28Start: '2026-12-23' });
assert.deepStrictEqual(P.weekDates('2026-12-23').map(d => P.dayInfo(d, C).sid), P.C28_DAYS);
assert.strictEqual(P.dayInfo('2026-12-23', C).dayNo, 1);
assert.strictEqual(P.dayInfo('2027-01-19', C).dayNo, 28);
assert.strictEqual(P.dayInfo('2027-01-19', C).blockWeek, 4);
assert.strictEqual(P.dayInfo('2027-01-25', C).blockWeek, 4); // past day 28: week 4 repeats
const cs = d => Object.fromEntries(P.buildSession(d, C, null).list.map(e => [e.id, e.sets]));
assert.strictEqual(cs('2026-12-23')['cp.push'], 2);  // week 1
assert.strictEqual(cs('2026-12-30')['cp.push'], 3);  // week 2
assert.strictEqual(cs('2027-01-06')['cp.push'], 4);  // week 3
assert.strictEqual(cs('2027-01-06')['cp.dip'], 3);
assert.ok(P.SESSIONS.c28back.list.some(e => e.id === 'cb.pull'));
assert.deepStrictEqual(Object.values(cs('2026-12-26')), [2, 2, 2, 2, 2]); // circuit rounds, week 1
assert.deepStrictEqual(Object.values(cs('2027-01-09')), [4, 4, 4, 4, 4]); // week 3
assert.strictEqual(P.review({}, C, '2026-12-23').now.planned, 6);
const Fg = require('../js/figs.js');
P.C28_DAYS.concat(['blueprint']).forEach(k => P.SESSIONS[k].list.forEach(e => assert.ok(Fg.has(e.id), 'figure for ' + e.id)));
Object.keys(P.SESSIONS).forEach(k => P.SESSIONS[k].list.forEach(e => { assert.ok(Fg.has(e.id), 'figure for ' + e.id); assert.ok(Fg.muscles(e.id), 'muscles for ' + e.id); assert.ok(Fg.card(e.id).indexOf('NaN') < 0, 'clean svg for ' + e.id); }));
// held weights, bars and planted hands or feet stay in contact through the whole animation
Fg.ids().forEach(id => assert.ok(Fg.gaps(id) <= 6.5, 'contact kept for ' + id + ' (gap ' + Fg.gaps(id).toFixed(1) + ')'));
console.log('all plan tests passed');
