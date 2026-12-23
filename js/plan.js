/* PsyFit plan: the program as data, plus the pure rules that read it.
   No DOM here, so this file also runs under Node for tests. */
(function (root) {
  'use strict';

  // ---------- dates (local, as YYYY-MM-DD strings) ----------
  function ymd(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return ymd(d); }
  function diffDays(a, b) { return Math.round((parse(b) - parse(a)) / 86400000); }
  function today() { return ymd(new Date()); }

  // ---------- ladders (regression -> progression) ----------
  var LADDERS = {
    hpush: ['Incline push-up', 'Push-up', 'Deficit / feet-elevated push-up', 'Pseudo-planche push-up', 'Archer push-up', 'Assisted one-arm push-up'],
    vpush: ['Pike push-up', 'Feet-elevated pike push-up', 'Deficit feet-elevated pike', 'Wall handstand push-up negatives', 'Wall handstand push-up'],
    vpull: ['Band-assisted pull-up', 'Strict pull-up', 'Backpack-loaded pull-up', 'L-sit pull-up', 'Archer / typewriter pull-up'],
    hpull: ['Inverted row, knees bent', 'Inverted row, legs straight', 'Inverted row, feet elevated', 'Archer row', 'Assisted one-arm row'],
    dip: ['Chair dip, feet on floor', 'Chair dip, feet elevated', 'Parallel-bar dip', 'Weighted dip'],
    squat: ['Split squat', 'Bulgarian split squat', 'Backpack-loaded Bulgarian split squat'],
    pistol: ['Box pistol', 'Assisted pistol', 'Skater squat', 'Full pistol / shrimp squat'],
    hinge: ['Glute bridge', 'Single-leg hip thrust', 'Single-leg RDL', 'Loaded single-leg RDL'],
    ham: ['Sliding leg curl', 'Single-leg sliding curl', 'Nordic negatives', 'Partial Nordics'],
    hang: ['Hanging knee raise', 'Hanging leg raise', 'Toes-to-bar'],
    hold: ['Dead bug', 'Hollow body hold'],
    side: ['Side plank', 'Copenhagen plank']
  };

  // ---------- exercises ----------
  // unit: reps | sec | min | total.  main: gets +1 set in volume blocks.  fin: finisher.
  function ex(id, name, sets, lo, hi, o) {
    o = o || {};
    return {
      id: id, name: name, sets: sets, lo: lo, hi: hi, unit: o.unit || 'reps', side: !!o.side,
      rir: o.rir || '', rest: o.rest || 0, main: !!o.main, fin: !!o.fin, load: !!o.load,
      ladder: o.ladder || null, step: o.step == null ? 0 : o.step, note: o.note || ''
    };
  }

  var SESSIONS = {
    upperA: {
      name: 'Upper A', sub: 'Strength', kind: 'upper', glyph: 'U', mins: 40, list: [
        ex('ua.pull', 'Strict pull-up', 4, 4, 6, { rir: '2', rest: 90, main: true, ladder: 'vpull', step: 1, note: 'Pair with push-ups: rest 90 s, then go to the other.' }),
        ex('ua.push', 'Push-up progression', 4, 6, 12, { rir: '2', rest: 90, main: true, ladder: 'hpush', step: 2 }),
        ex('ua.row', 'Inverted row', 3, 8, 15, { rir: '1–2', rest: 60, ladder: 'hpull', step: 1, note: 'Under a sturdy table, or band rows.' }),
        ex('ua.pike', 'Pike push-up', 3, 6, 12, { rir: '2', rest: 90, ladder: 'vpush', step: 0 }),
        ex('ua.chinneg', 'Chin-up eccentric', 2, 3, 5, { rir: '1', rest: 60, note: '5 s lowering. Or band-assisted chin-ups for 8–12.' }),
        ex('ua.diamond', 'Diamond push-up', 2, null, null, { rir: '2', rest: 60, note: 'Stop 2 reps short of your max.' }),
        ex('ua.hollow', 'Hollow body hold', 3, 20, 40, { unit: 'sec', rest: 45, ladder: 'hold', step: 1 })
      ]
    },
    lowerA: {
      name: 'Lower A', sub: 'Strength + core', kind: 'lower', glyph: 'L', mins: 40, list: [
        ex('la.bss', 'Bulgarian split squat', 4, 6, 12, { side: true, rir: '1–2', rest: 60, main: true, load: true, ladder: 'squat', step: 1, note: 'Rear foot on a couch or chair. Add a loaded backpack once 12 is easy.' }),
        ex('la.rdl', 'Single-leg RDL', 3, 8, 12, { side: true, rir: '2', rest: 60, load: true, ladder: 'hinge', step: 2 }),
        ex('la.pistol', 'Pistol progression', 3, 5, 8, { side: true, rir: '2', rest: 60, ladder: 'pistol', step: 0 }),
        ex('la.curl', 'Sliding leg curl', 3, 8, 15, { rir: '2', rest: 60, ladder: 'ham', step: 0, note: 'Socks or a towel on a smooth floor. Nordic negatives: 3–5 reps.' }),
        ex('la.calf', 'Single-leg calf raise', 3, 10, 20, { side: true, rir: '1', rest: 45, note: 'On a step, 3 s lowering.' }),
        ex('la.side', 'Side plank', 2, 30, 45, { unit: 'sec', side: true, rest: 30, ladder: 'side', step: 0 }),
        ex('la.fin', 'Interval finisher', 1, 6, 6, { unit: 'min', fin: true, note: '6 × (20 s hard squat jumps or fast step-ups / 40 s easy). Gym-upper weeks only.' })
      ]
    },
    upperB: {
      name: 'Upper B', sub: 'Volume / density', kind: 'upper', glyph: 'U', mins: 40, list: [
        ex('ub.chin', 'Chin-up', 3, 5, 8, { rir: '1–2', rest: 75, main: true, note: 'Top up with band-assisted reps if needed. Pair with dips.' }),
        ex('ub.dip', 'Dip', 3, 8, 15, { rir: '2', rest: 75, main: true, ladder: 'dip', step: 0, note: 'Between two sturdy chairs or off a bench; parallel bars at a park.' }),
        ex('ub.archer', 'Archer push-up', 3, 5, 8, { side: true, rir: '2', rest: 60, note: 'Or wide push-ups with a 3 s lowering.' }),
        ex('ub.face', 'Band face pull / pull-apart', 3, 15, 20, { rir: '1', rest: 45 }),
        ex('ub.emom', 'Density finisher: 8-min EMOM', 1, null, null, { unit: 'total', fin: true, note: 'Alternate push-ups and inverted rows each minute at about half your max. Log total reps and beat it next week.' }),
        ex('ub.hang', 'Hanging knee raise', 3, 8, 15, { rir: '1–2', rest: 60, ladder: 'hang', step: 0 })
      ]
    },
    cond: {
      name: 'Conditioning', sub: 'Intervals + core', kind: 'cardio', glyph: 'C', mins: 30, list: [
        ex('co.int', 'Intervals 10 × (30 s hard / 30 s easy)', 1, 10, 10, { unit: 'min', note: 'Low impact: burpees without the jump, mountain climbers, swings, skipping, fast step-ups. Hard bits at 85–90% of max heart rate. Keep leg fatigue modest: gym legs is tomorrow.' }),
        ex('co.bug', 'Dead bug', 3, 10, 10, { side: true }),
        ex('co.rock', 'Hollow rock', 3, 15, 15),
        ex('co.cop', 'Copenhagen plank', 3, 15, 20, { unit: 'sec', side: true }),
        ex('co.bird', 'Bird dog', 3, 8, 8, { side: true })
      ]
    },
    lowerB: {
      name: 'Lower B', sub: 'Strength + intervals', kind: 'lower', glyph: 'L', mins: 40, list: [
        ex('lb.step', 'Step-up (backpack-loaded)', 3, 10, 12, { side: true, rir: '2', rest: 60, main: true, load: true, note: 'Onto a high, stable chair or bench.' }),
        ex('lb.thrust', 'Single-leg hip thrust', 3, 10, 15, { side: true, rir: '1', rest: 60, note: 'Shoulders on the couch.' }),
        ex('lb.cossack', 'Cossack squat', 3, 6, 10, { side: true, rir: '2', rest: 60 }),
        ex('lb.nordic', 'Nordic negatives / single-leg sliding curl', 3, 4, 10, { rir: '2', rest: 75, ladder: 'ham', step: 2 }),
        ex('lb.wall', 'Wall sit', 2, 30, 45, { unit: 'sec', rir: '2', rest: 60, note: 'Or reverse Nordic, partial range, 6–8 reps.' }),
        ex('lb.fin', 'Interval finisher', 1, 8, 8, { unit: 'min', fin: true, note: '8 × (20 s hard / 40 s easy) on a bike, fast stairs or skipping.' })
      ]
    },
    zone2: {
      name: 'Zone 2', sub: 'Easy cardio + mobility', kind: 'cardio', glyph: 'Z', mins: 45, list: [
        ex('z2.walk', 'Zone 2 walk or cycle', 1, 30, 45, { unit: 'min', note: 'You can talk in full sentences: about 60–70% of max heart rate. Record it on the watch in Samsung Health. Go early or late in summer heat.' }),
        ex('z2.mob', 'Mobility', 1, 10, 10, { unit: 'min', note: 'Use the cool-down list and stay longer in each stretch.' })
      ]
    },
    gymLower: {
      name: 'Gym: Lower', sub: 'Heavy legs', kind: 'gym', glyph: 'G', mins: 70, list: [
        ex('gl.squat', 'Back squat, hack squat or leg press', 3, 6, 10, { rir: '1–2', rest: 150, main: true, load: true }),
        ex('gl.rdl', 'Romanian deadlift', 3, 8, 10, { rir: '2', rest: 150, main: true, load: true }),
        ex('gl.lunge', 'Walking lunge (dumbbells)', 3, 10, 12, { side: true, rir: '2', rest: 90, load: true }),
        ex('gl.curl', 'Leg curl', 3, 10, 15, { rir: '1', rest: 90, load: true }),
        ex('gl.ext', 'Leg extension', 2, 12, 15, { rir: '1', rest: 60, load: true }),
        ex('gl.calf', 'Calf raise', 3, 10, 15, { rir: '1', rest: 60, load: true }),
        ex('gl.core', 'Cable crunch or hanging leg raise', 3, 10, 15, { rir: '1', rest: 60, load: true })
      ]
    },
    gymUpper: {
      name: 'Gym: Upper', sub: 'Heavy push + pull', kind: 'gym', glyph: 'G', mins: 70, list: [
        ex('gu.press', 'Bench or incline dumbbell press', 3, 6, 10, { rir: '1–2', rest: 150, main: true, load: true }),
        ex('gu.pull', 'Weighted pull-up or lat pulldown', 3, 5, 10, { rir: '1–2', rest: 150, main: true, load: true }),
        ex('gu.row', 'Chest-supported or cable row', 3, 8, 12, { rir: '1–2', rest: 90, load: true }),
        ex('gu.ohp', 'Dumbbell shoulder press', 3, 8, 12, { rir: '2', rest: 90, load: true }),
        ex('gu.dip', 'Weighted dip', 2, 6, 10, { rir: '2', rest: 90, load: true }),
        ex('gu.lat', 'Lateral raise', 3, 12, 20, { rir: '1', rest: 60, load: true }),
        ex('gu.arms', 'Triceps pushdown + curl superset', 2, 10, 15, { rir: '1', rest: 60, load: true })
      ]
    },
    blueprint: {
      name: 'Full-Body Blueprint', sub: 'Dumbbells, 2–3 times a week', kind: 'gym', glyph: 'F', mins: 45, extra: true, list: [
        ex('fb.lunge', 'DB lateral lunge to overhead press', 3, 8, 8, { side: true, rir: '2', rest: 90, main: true, load: true, note: 'Dumbbells at the shoulders. Sit into one hip, push back to standing, then press overhead.' }),
        ex('fb.rdl', 'Romanian deadlift', 3, 8, 10, { rir: '2', rest: 90, main: true, load: true }),
        ex('fb.row', 'Side lunge gorilla row', 3, 8, 8, { side: true, rir: '2', rest: 75, load: true, note: 'Hold the side lunge with a flat back and row the dumbbell on the bent-leg side.' }),
        ex('fb.press', 'Incline dumbbell press', 3, 8, 10, { rir: '2', rest: 90, load: true }),
        ex('fb.pull', 'Dumbbell pullover', 3, 10, 12, { rir: '2', rest: 60, load: true, note: 'Slight bend in the elbows. Lower behind the head only as far as your shoulders allow.' }),
        ex('fb.halo', 'Kneeling DB core halo', 3, 10, 10, { rir: '2', rest: 60, load: true, note: '10 circles each direction. Ribs down, hips still.' })
      ]
    },
    // ---- 28-day bodyweight challenge (original program, pull-up bar only) ----
    c28push: {
      name: 'Push + Core', sub: 'Floor and a chair', kind: 'upper', glyph: 'P', mins: 25, list: [
        ex('cp.push', 'Push-up', 3, 8, 15, { rir: '2', rest: 60, main: true, ladder: 'hpush', step: 1 }),
        ex('cp.pike', 'Pike push-up', 3, 6, 10, { rir: '2', rest: 60, main: true, ladder: 'vpush', step: 0 }),
        ex('cp.dip', 'Chair dip', 3, 8, 12, { rir: '2', rest: 60, ladder: 'dip', step: 0 }),
        ex('cp.tap', 'Plank shoulder tap', 3, 8, 10, { side: true, rest: 45, note: 'Feet wide, hips still. Slow beats fast.' }),
        ex('cp.hollow', 'Hollow body hold', 3, 20, 40, { unit: 'sec', rest: 45, ladder: 'hold', step: 1 })
      ]
    },
    c28legs: {
      name: 'Legs + Glutes', sub: 'Floor, wall and a step', kind: 'lower', glyph: 'L', mins: 25, list: [
        ex('cl.squat', 'Tempo squat', 3, 12, 20, { rir: '2', rest: 60, main: true, note: '3 seconds down, stand up fast.' }),
        ex('cl.lunge', 'Reverse lunge', 3, 8, 12, { side: true, rir: '2', rest: 60, main: true }),
        ex('cl.bridge', 'Single-leg glute bridge', 3, 10, 15, { side: true, rir: '1', rest: 45 }),
        ex('cl.wall', 'Wall sit', 2, 30, 60, { unit: 'sec', rest: 60 }),
        ex('cl.calf', 'Single-leg calf raise', 3, 12, 20, { side: true, rir: '1', rest: 30, note: 'On a step, 3 s lowering.' })
      ]
    },
    c28circuit: {
      name: 'Full-Body Circuit', sub: 'Rounds, 60 s rest between', kind: 'cardio', glyph: 'C', mins: 25, strength: true, list: [
        ex('cc.jump', 'Squat jump', 3, 10, 15, { main: true, note: 'Each set is one round: do one set of every move, rest 60 s, repeat. Step up onto your toes instead of jumping if your knees complain.' }),
        ex('cc.push', 'Push-up', 3, 8, 12, { main: true }),
        ex('cc.chin', 'Chin-up', 3, 3, 6, { main: true, note: 'Stop 2 short of your max so the later rounds stay clean.' }),
        ex('cc.lunge', 'Reverse lunge', 3, 8, 10, { side: true, main: true }),
        ex('cc.plank', 'Forearm plank', 3, 30, 45, { unit: 'sec', main: true })
      ]
    },
    c28back: {
      name: 'Back + Core', sub: 'Pull-up bar', kind: 'upper', glyph: 'B', mins: 30, list: [
        ex('cb.pull', 'Pull-up', 3, 4, 8, { rir: '2', rest: 90, main: true, ladder: 'vpull', step: 1 }),
        ex('cb.row', 'Inverted row', 3, 8, 12, { rir: '2', rest: 60, main: true, ladder: 'hpull', step: 1, note: 'Under a sturdy table or a low bar. No setup for it? Do band-assisted pull-ups for 8–12 instead.' }),
        ex('cb.w', 'Prone W raise', 3, 10, 15, { rir: '2', rest: 45, note: 'Face down, lift the chest and pull the elbows back and down. Pause 1 s at the top.' }),
        ex('cb.hang', 'Hanging knee raise', 3, 8, 15, { rir: '1–2', rest: 60, ladder: 'hang', step: 0 }),
        ex('cb.side', 'Side plank', 2, 30, 45, { unit: 'sec', side: true, rest: 30, ladder: 'side', step: 0 })
      ]
    },
    c28full: {
      name: 'Full-Body Strength', sub: 'Slow reps + weekly benchmark', kind: 'lower', glyph: 'S', mins: 30, list: [
        ex('cf.split', 'Split squat', 3, 8, 12, { side: true, rir: '2', rest: 60, main: true, ladder: 'squat', step: 0 }),
        ex('cf.push', 'Tempo push-up', 3, 6, 10, { rir: '2', rest: 75, main: true, note: '3 seconds down, 1 second pause at the bottom.' }),
        ex('cf.hinge', 'Single-leg RDL', 3, 8, 12, { side: true, rir: '2', rest: 45, note: 'Bodyweight. Reach long through the back heel.' }),
        ex('cf.chin', 'Chin-up', 3, 4, 8, { rir: '2', rest: 90, note: 'Top up with slow 5 s lowerings if you run out of full reps.' }),
        ex('cf.max', 'Benchmark: max push-ups', 1, null, null, { unit: 'max', note: 'One all-out set with clean form. Compare it week to week.' }),
        ex('cf.maxpull', 'Benchmark: max pull-ups', 1, null, null, { unit: 'max', note: 'Rest 3 minutes after the push-ups, then one all-out set from a dead hang.' })
      ]
    },
    rest: {
      name: 'Rest', sub: 'Steps and light stretching', kind: 'rest', glyph: 'R', mins: 0, list: []
    }
  };

  var WARMUP = ['1 min easy jumping jacks or marching', 'Arm circles × 10 each way', 'Scapular pull-ups × 8', 'Band pull-aparts × 15', 'Cat-cow × 6', "World's-greatest-stretch × 3 per side", 'Bodyweight squats × 10', 'Glute bridges × 10', 'One easy ramp-up set of your first exercise'];
  var COOLDOWN = ['Dead hang 30 s', 'Doorway pec stretch 45 s', 'Couch (hip-flexor) stretch 45 s per side', '90/90 hip switch 45 s per side', "Child's pose 45 s", '1 min slow nasal breathing'];

  // ---------- 12-week block ----------
  function phase(w) {
    if (w === 1) return { key: 'base', name: 'Baseline', rir: '3', deload: false, note: 'One set fewer than written. Test and record: max strict pull-ups, max push-ups, split-squat reps, hollow hold. Record weight and waist.' };
    if (w === 4 || w === 8) return { key: 'deload', name: 'Deload', rir: '3–4', deload: true, note: 'About 40% fewer sets, same exercises, no finishers. Keep steps up.' };
    if (w === 12) return { key: 'deload', name: 'Retest + deload', rir: '3–4', deload: true, note: 'Repeat the week-1 tests. Then consider 1–2 weeks at maintenance calories.' };
    if (w <= 3) return { key: 'build', name: 'Build', rir: null, deload: false, note: 'Sessions as written. Add reps before anything else.' };
    if (w <= 7) return { key: 'volume', name: 'Volume', rir: '1–2', deload: false, note: 'One extra set on the first two exercises. Move most patterns one notch up the ladder.' };
    return { key: 'intensify', name: 'Intensify', rir: '0–2', deload: false, note: 'Go to 0 reps in reserve only on the last set of safe moves. Add backpack load to pull-ups once 4 × 8 is solid.' };
  }

  var C28 = [null,
    { key: 'base', name: 'Learn', rir: '3', deload: false, note: 'One set fewer. Learn each move and stop 3 reps short of failure.' },
    { key: 'build', name: 'Build', rir: null, deload: false, note: 'Sessions as written. Add reps wherever it felt easy last week.' },
    { key: 'volume', name: 'Push', rir: '1–2', deload: false, note: 'One extra set on the main moves. Take a harder variation where you hit the top of the range.' },
    { key: 'intensify', name: 'Peak', rir: '0–2', deload: false, note: 'Same sets as week 3, closer to failure on the last set. Beat your week-1 benchmark.' }];
  var C28_DAYS = ['c28push', 'c28legs', 'zone2', 'c28circuit', 'c28back', 'c28full', 'rest'];

  // Cycle day 0 is Upper A; the gym session is cycle day 5.
  function cycleStartFor(gymDow, onOrBefore) {
    var want = (gymDow - 5 + 7) % 7, d = parse(onOrBefore);
    while (d.getDay() !== want) d.setDate(d.getDate() - 1);
    return ymd(d);
  }

  function dayInfo(date, settings) {
    if (settings.program === 'c28') {
      var cn = diffDays(settings.c28Start || settings.start, date), ci = ((cn % 7) + 7) % 7, cw = Math.floor(cn / 7) + 1;
      var bw = Math.min(4, Math.max(1, cw));
      return { date: date, idx: ci, week: cw, type: 'A', blockWeek: bw, phase: C28[bw], sid: C28_DAYS[ci], weekStart: addDays(date, -ci), c28: true, dayNo: cn + 1 };
    }
    var n = diffDays(settings.start, date);
    var idx = ((n % 7) + 7) % 7;
    var week = Math.floor(n / 7) + 1;
    var lowerFirst = settings.firstGym !== 'upper';
    var odd = (((week - 1) % 2) + 2) % 2 === 0;
    var type = odd === lowerFirst ? 'A' : 'B'; // A = gym lower week
    var blockWeek = (((week - 1) % 12) + 12) % 12 + 1;
    var ids = ['upperA', 'lowerA', 'zone2', 'upperB', type === 'A' ? 'cond' : 'lowerB', type === 'A' ? 'gymLower' : 'gymUpper', 'rest'];
    return { date: date, idx: idx, week: week, type: type, blockWeek: blockWeek, phase: phase(blockWeek), sid: ids[idx], weekStart: addDays(date, -idx) };
  }

  // readiness: null | {level:'push'|'adjust'|'backoff'}
  function buildSession(date, settings, readiness, swap) {
    var info = dayInfo(date, settings);
    var sid = swap && SESSIONS[swap] ? swap : info.sid, changes = [], swapped = false;
    if (sid !== info.sid) changes.push('You swapped ' + SESSIONS[info.sid].name + ' for ' + SESSIONS[sid].name + ' today.');
    if (readiness && readiness.level === 'backoff' && sid !== 'rest' && sid !== 'zone2') {
      swapped = true;
      changes.push('Back-off day: zone 2 and mobility replace ' + SESSIONS[sid].name + '.');
      sid = 'zone2';
    }
    var s = SESSIONS[sid], ph = info.phase;
    var strength = s.strength || s.kind === 'upper' || s.kind === 'lower' || s.kind === 'gym';
    var adjust = readiness && readiness.level === 'adjust' && strength;
    var list = [];
    s.list.forEach(function (e) {
      var o = Object.assign({}, e);
      if (o.fin) {
        if (ph.deload || adjust) return;
        if (sid === 'upperB' && info.type === 'B') return;
        if (sid === 'lowerA' && info.type === 'A') return;
      }
      var counted = strength && !o.fin && o.unit !== 'min';
      if (counted) {
        if (ph.key === 'base') o.sets = Math.max(1, o.sets - 1);
        else if (ph.deload) o.sets = Math.max(1, Math.round(o.sets * 0.6));
        else if ((ph.key === 'volume' || ph.key === 'intensify') && o.main) o.sets += 1;
        if (sid === 'upperB' && info.type === 'B') o.sets = Math.min(o.sets, 2);
        if (adjust && ph.key !== 'base' && !ph.deload) o.sets = Math.max(1, o.sets - 1);
        if (o.rir) o.rir = adjust ? '3' : (ph.rir || o.rir);
      }
      list.push(o);
    });
    if (strength) {
      if (ph.key === 'base') changes.push('Baseline week: one set fewer, 3 reps in reserve.');
      if (ph.deload) changes.push('Deload week: about 40% fewer sets, no finishers.');
      if (ph.key === 'volume' || ph.key === 'intensify') changes.push(ph.name + ' block: one extra set on the first two exercises.');
      if (sid === 'upperB' && info.type === 'B') changes.push('Gym upper is in 2 days: 2 sets per exercise, no finisher.');
      if (adjust) changes.push(ph.key === 'base' || ph.deload ? 'Adjust day: sets are already reduced this week. Stay at 3 reps in reserve.' : 'Adjust day: one set fewer per exercise, 3 reps in reserve, no finisher.');
    }
    return { info: info, sid: sid, planned: info.sid, swapped: swapped, name: s.name, sub: s.sub, kind: s.kind, glyph: s.glyph, mins: s.mins, list: list, changes: changes };
  }

  // ---------- readiness (push / adjust / back off) ----------
  function mean(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; }
  function num(v) { return typeof v === 'number' && isFinite(v) ? v : null; }

  function rhrBaseline(days, date) {
    var vals = [], d = date;
    for (var i = 0; i < 21 && vals.length < 7; i++) {
      d = addDays(d, -1);
      var c = days[d] && days[d].checkin;
      if (c && num(c.rhr) != null) vals.push(c.rhr);
    }
    return vals.length >= 3 ? mean(vals) : null;
  }

  function readiness(days, date) {
    var c = days[date] && days[date].checkin;
    if (!c) return null;
    var amber = [], red = [];
    var sleep = num(c.sleepH), rhr = num(c.rhr);
    if (sleep != null) {
      if (sleep < 6) red.push('Slept under 6 h');
      else if (sleep < 7) amber.push('Slept 6–7 h');
    }
    var base = rhrBaseline(days, date);
    if (rhr != null && base != null) {
      var delta = rhr - base;
      var y = days[addDays(date, -1)] && days[addDays(date, -1)].checkin;
      var yBase = rhrBaseline(days, addDays(date, -1));
      var yHigh = y && num(y.rhr) != null && yBase != null && y.rhr - yBase >= 5;
      if (delta >= 5 && yHigh) red.push('Resting HR 5+ bpm above baseline for 2 days');
      else if (delta >= 3) amber.push('Resting HR ' + Math.round(delta) + ' bpm above baseline');
    }
    if (num(c.soreness) != null && c.soreness >= 4) amber.push('Soreness ' + c.soreness + '/5');
    if (num(c.energy) != null && c.energy <= 2) amber.push('Energy ' + c.energy + '/5');
    if (c.scoreLow) amber.push('Energy Score below your usual');
    if (c.ill) red.push('Illness symptoms');
    var used = sleep != null || rhr != null || num(c.soreness) != null || num(c.energy) != null || c.scoreLow || c.ill;
    if (!used) return null;
    var level = red.length || amber.length >= 2 ? 'backoff' : amber.length === 1 ? 'adjust' : 'push';
    return { level: level, flags: red.concat(amber), baseline: base };
  }

  // ---------- exercise history and progression ----------
  function history(days, exId, before, limit) {
    var out = [], keys = Object.keys(days).filter(function (k) { return k < before; }).sort().reverse();
    for (var i = 0; i < keys.length && out.length < (limit || 3); i++) {
      var s = days[keys[i]].session, sets = s && s.sets && s.sets[exId];
      if (sets && sets.some(function (x) { return x && num(x.r) != null; })) {
        out.push({ date: keys[i], sets: sets, variant: s.variants ? s.variants[exId] : undefined });
      }
    }
    return out;
  }
  function total(sets) { return sets.reduce(function (a, x) { return a + (x && num(x.r) != null ? x.r : 0); }, 0); }

  // 'up' when the last two logged sessions hit the top of the range on every set;
  // 'down' when total reps fell twice in a row.
  function progression(hist, e) {
    if (e.hi == null || hist.length < 2) return null;
    var top = function (h) {
      var done = h.sets.filter(function (x) { return x && num(x.r) != null; });
      return done.length >= Math.min(e.sets, 2) && done.every(function (x) { return x.r >= e.hi; });
    };
    if (top(hist[0]) && top(hist[1])) return 'up';
    if (hist.length >= 3 && total(hist[0].sets) < total(hist[1].sets) && total(hist[1].sets) < total(hist[2].sets)) return 'down';
    return null;
  }

  // ---------- weekly numbers ----------
  function weekDates(weekStart) { var a = []; for (var i = 0; i < 7; i++) a.push(addDays(weekStart, i)); return a; }
  function vals(days, dates, get) {
    var a = [];
    dates.forEach(function (d) { var v = days[d] ? get(days[d]) : null; if (num(v) != null) a.push(v); });
    return a;
  }
  function avg7(days, end) {
    return mean(vals(days, weekDates(addDays(end, -6)), function (x) { return x.weight; }));
  }
  function lastWaist(days, dates) {
    for (var i = dates.length - 1; i >= 0; i--) { var x = days[dates[i]]; if (x && num(x.waist) != null) return x.waist; }
    return null;
  }

  function weekStats(days, settings, weekStart) {
    var dates = weekDates(weekStart);
    var ck = function (f) { return mean(vals(days, dates, function (x) { return x.checkin ? x.checkin[f] : null; })); };
    var planned = 0, done = 0;
    dates.forEach(function (d) {
      if (dayInfo(d, settings).sid !== 'rest') planned++;
      if (days[d] && days[d].session && days[d].session.done) done++;
    });
    var w = vals(days, dates, function (x) { return x.weight; });
    return {
      weekStart: weekStart, info: dayInfo(weekStart, settings), planned: planned, done: done,
      weight: mean(w), weighIns: w.length, waist: lastWaist(days, dates),
      steps: ck('steps'), sleep: ck('sleepH'), energy: ck('energy'), mood: ck('mood'), soreness: ck('soreness'), hunger: ck('hunger'),
      lowDays: dates.filter(function (d) { var c = days[d] && days[d].checkin; return c && ((num(c.energy) != null && c.energy <= 2) || (num(c.mood) != null && c.mood <= 2)); }).length,
      maxPain: Math.max.apply(null, [0].concat(vals(days, dates, function (x) { return x.checkin ? x.checkin.pain : null; })))
    };
  }

  function pct(now, prev) { return now != null && prev != null && prev > 0 ? (now - prev) / prev * 100 : null; }

  // Returns the stats for this week and the two before, and the plan's adjustment rules that fire.
  function review(days, settings, weekStart) {
    var w0 = weekStats(days, settings, weekStart), w1 = weekStats(days, settings, addDays(weekStart, -7)), w2 = weekStats(days, settings, addDays(weekStart, -14));
    var c0 = pct(w0.weight, w1.weight), c1 = pct(w1.weight, w2.weight);
    var waistD = w0.waist != null && w1.waist != null ? w0.waist - w1.waist : null;
    var items = [];
    var add = function (tone, title, text) { items.push({ tone: tone, title: title, text: text }); };

    if (c0 == null) add('info', 'Not enough weigh-ins yet', 'The weight trend needs weigh-ins in this week and the week before. Aim for 3–7 mornings a week and judge the average.');
    else if (c0 > -0.25 && c1 != null && c1 > -0.25 && !(waistD != null && waistD < 0))
      add('warn', 'Loss has stalled for 2 weeks', 'Weight is dropping by less than 0.25% a week and waist is not coming down. Cut about 150–250 kcal a day, or add about 2,000 steps a day. Change one lever at a time.');
    else if (c0 < -1 && c1 != null && c1 < -1)
      add('warn', 'Losing faster than 1% a week', 'Two weeks above the target rate risks muscle. Add about 150–250 kcal a day, mostly carbohydrate around training.');
    else if (Math.abs(c0) < 0.25 && waistD != null && waistD < 0)
      add('good', 'Recomposition', 'Weight is flat but your waist is down. Hold steady for another 2 weeks.');
    else if (c0 <= -0.5 && c0 >= -1)
      add('good', 'On target', 'Weight is down ' + Math.abs(c0).toFixed(1) + '% this week, inside the 0.5–1.0% target range.');
    else if (c0 < -1) add('info', 'Fast week', 'Down ' + Math.abs(c0).toFixed(1) + '% this week. One fast week is often water. Act only if next week is also above 1%.');
    else add('info', 'Slow week', 'Change of ' + (c0 > 0 ? '+' : '') + c0.toFixed(1) + '% this week. Use a 2–3 week trend before changing anything.');

    if (w0.lowDays >= 3) add('crit', 'Low energy or mood on ' + w0.lowDays + ' days', 'Take the deload week now and look at sleep and the size of your calorie deficit.');
    if (w0.sleep != null && w0.sleep < 6.5) add('warn', 'Sleep averaged ' + w0.sleep.toFixed(1) + ' h', 'Prioritise sleep. Do not deepen the deficit this week.');
    if (w0.maxPain > 3) add('crit', 'Pain reached ' + w0.maxPain + '/10', 'Regress that exercise one or two notches. See a physio if it lasts more than 48 hours or keeps returning.');
    if (addDays(weekStart, 6) > today()) add('info', w0.done + ' of ' + w0.planned + ' sessions so far', 'This week is still running. The target is at least 5 of 6.');
    else if (w0.planned && w0.done < 5) add(w0.done >= 4 ? 'info' : 'warn', w0.done + ' of ' + w0.planned + ' sessions done', 'The target is at least 5 of 6. If time is the blocker, keep the first two exercises of each session and drop the rest.');
    else if (w0.planned) add('good', w0.done + ' of ' + w0.planned + ' sessions done', 'Adherence is on target.');
    if (w0.steps != null && w0.steps < settings.stepsTarget) add('info', 'Steps averaged ' + Math.round(w0.steps).toLocaleString(), 'Below your ' + settings.stepsTarget.toLocaleString() + ' target. Add about 1,000 a day each week until you reach it.');

    // per-exercise flags from the logs
    var seen = {}, after = addDays(weekStart, 7);
    weekDates(weekStart).forEach(function (d) {
      var s = days[d] && days[d].session; if (!s || !s.sets) return;
      Object.keys(s.sets).forEach(function (id) {
        if (seen[id]) return; seen[id] = 1;
        var e = findExercise(id); if (!e) return;
        var p = progression(history(days, id, after, 3), e);
        if (p === 'up') add('good', 'Move up: ' + e.name, 'Top of the rep range on every set for two sessions. Take the next notch: slower tempo, an extra set, more load, or the next variation.');
        if (p === 'down') add('warn', 'Reps falling: ' + e.name, 'Down two sessions in a row. Hold the notch and check sleep and protein. If it repeats, deload that pattern.');
      });
    });
    return { now: w0, prev: w1, change: c0, prevChange: c1, waistDelta: waistD, items: items };
  }

  function findExercise(id) {
    var found = null;
    Object.keys(SESSIONS).forEach(function (k) { SESSIONS[k].list.forEach(function (e) { if (e.id === id) found = e; }); });
    return found;
  }

  var api = {
    ymd: ymd, parse: parse, addDays: addDays, diffDays: diffDays, today: today,
    LADDERS: LADDERS, SESSIONS: SESSIONS, C28: C28, C28_DAYS: C28_DAYS, WARMUP: WARMUP, COOLDOWN: COOLDOWN,
    phase: phase, cycleStartFor: cycleStartFor, dayInfo: dayInfo, buildSession: buildSession,
    readiness: readiness, rhrBaseline: rhrBaseline, history: history, progression: progression, total: total,
    weekDates: weekDates, avg7: avg7, weekStats: weekStats, review: review, findExercise: findExercise, mean: mean, num: num
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PsyPlan = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
