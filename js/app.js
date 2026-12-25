/* PsyFit UI. Views: today, plan, body, review, setup. */
(function () {
  'use strict';
  var P = window.PsyPlan, S = window.PsyStore, G = window.PsyFigs;
  var main = document.getElementById('main');
  var VERSION = '26 Dec 2026, build 8';
  var hasSW = 'serviceWorker' in navigator && location.protocol === 'https:' && !window.claude;
  var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var VIEWS = ['today', 'plan', 'guide', 'body', 'review', 'setup'];
  var view = 'today', sel = P.today(), reviewWeek = null, ciOpen = null, lastLevel = undefined;
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function st() { return S.state; }
  function fmtDate(s, long) { var d = P.parse(s); return (long ? DOW[d.getDay()] + ' ' : '') + d.getDate() + ' ' + MON[d.getMonth()]; }
  function n1(v) { return v == null ? '–' : (Math.round(v * 10) / 10).toFixed(1); }
  function numOrNull(v) { v = String(v).replace(',', '.').trim(); if (v === '') return null; var n = parseFloat(v); return isFinite(n) ? n : null; }
  function unitWord(e) { return e.unit === 'sec' ? 's' : e.unit === 'min' ? 'min' : e.unit === 'total' ? 'total reps' : e.unit === 'max' ? 'max reps' : 'reps'; }

  // ---------- targets ----------
  function targetText(e) {
    if (e.unit === 'total') return '8 min · log total reps';
    if (e.unit === 'max') return '1 × max reps · log it';
    if (e.unit === 'min') return (e.lo === e.hi ? e.lo : e.lo + '–' + e.hi) + ' min';
    var range = e.lo == null ? 'max − 2' : (e.lo === e.hi ? e.lo : e.lo + '–' + e.hi) + (e.unit === 'sec' ? ' s' : '');
    var t = e.sets + ' × ' + range + (e.side ? ' per side' : '');
    if (e.rir) t += ' · ' + e.rir + ' in reserve';
    if (e.rest) t += ' · rest ' + e.rest + ' s';
    return t;
  }
  function variantIndex(e) { var v = st().variants[e.id]; return v == null ? e.step : v; }
  function exName(e) { return e.ladder ? P.LADDERS[e.ladder][variantIndex(e)] : e.name; }
  function setsSummary(sets, e) {
    return sets.filter(function (x) { return x && x.r != null; }).map(function (x) { return (x.kg != null ? x.kg + ' kg × ' : '') + x.r; }).join(', ') + (e.unit === 'sec' ? ' s' : e.unit === 'min' ? ' min' : '');
  }

  // ---------- Today ----------
  function swapOf(d) { var x = S.day(d); return x && x.swap && P.SESSIONS[x.swap] ? x.swap : null; }
  function sidOf(d) { return swapOf(d) || P.dayInfo(d, st().settings).sid; }
  function swapPicker() {
    var planned = P.dayInfo(sel, st().settings).sid, cur = swapOf(sel) || '';
    var h = '<label class="swap" for="swap"><span class="lab">Session for this day</span><select id="swap" data-act="swap"><option value="">Planned: ' + esc(P.SESSIONS[planned].name) + '</option>';
    ['blueprint', 'upperA', 'lowerA', 'upperB', 'lowerB', 'cond', 'zone2', 'gymLower', 'gymUpper', 'c28push', 'c28legs', 'c28circuit', 'c28back', 'c28full', 'rest'].forEach(function (k) {
      if (k !== planned) h += '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + esc(P.SESSIONS[k].name) + '</option>';
    });
    return h + '</select></label>';
  }
  function header(b) {
    var i = b.info, wk = i.week < 1 ? 'Starts ' + fmtDate(st().settings.start) : 'Week ' + i.week + ' · ' + i.phase.name;
    var tail = ' · Gym ' + (i.type === 'A' ? 'lower' : 'upper') + ' week';
    if (i.c28) { wk = i.dayNo < 1 ? 'Challenge starts ' + fmtDate(st().settings.c28Start) : i.dayNo > 28 ? 'Challenge complete · repeating week 4' : 'Day ' + i.dayNo + ' of 28 · Week ' + i.blockWeek + ': ' + i.phase.name; tail = ''; }
    return '<header class="bib kind-' + b.kind + '">' +
      '<p class="eyebrow">' + esc(wk) + tail + '</p>' +
      '<h1>' + esc(b.name) + '</h1>' +
      '<p class="bib-sub">' + esc(fmtDate(sel, true)) + (sel === P.today() ? ' · today' : '') + ' · ' + esc(b.sub) + (b.mins ? ' · about ' + b.mins + ' min' : '') + '</p>' +
      '</header>';
  }
  function strip() {
    var info = P.dayInfo(sel, st().settings), h = '<nav class="strip" aria-label="Days this week"><button class="arrow" data-act="week" data-n="-7" aria-label="Previous week">‹</button><div class="strip-days">';
    P.weekDates(info.weekStart).forEach(function (d) {
      var s = P.SESSIONS[sidOf(d)], day = S.day(d), done = day && day.session && day.session.done;
      h += '<button class="chip kind-' + s.kind + (d === sel ? ' is-sel' : '') + (d === P.today() ? ' is-today' : '') + '" data-act="day" data-d="' + d + '" aria-pressed="' + (d === sel) + '" aria-label="' + esc(fmtDate(d, true) + ': ' + s.name + (done ? ', done' : '')) + '">' +
        '<span class="chip-dow">' + DOW[P.parse(d).getDay()] + '</span><span class="chip-glyph">' + s.glyph + '</span><span class="chip-done">' + (done ? '✓' : '') + '</span></button>';
    });
    h += '</div><button class="arrow" data-act="week" data-n="7" aria-label="Next week">›</button></nav>';
    if (sel !== P.today()) h += '<p class="back"><button class="link" data-act="day" data-d="' + P.today() + '">Back to today</button></p>';
    return h;
  }
  function seg(field, label, val, lo, hi) {
    var h = '<div class="field"><span class="lab" id="lab-' + field + '">' + label + '</span><div class="seg" role="group" aria-labelledby="lab-' + field + '">';
    for (var i = 1; i <= 5; i++) h += '<button type="button" data-act="seg" data-f="' + field + '" data-v="' + i + '" aria-pressed="' + (val === i) + '">' + i + '</button>';
    return h + '</div><span class="hint">' + lo + ' → ' + hi + '</span></div>';
  }
  function inp(id, label, val, unit, attrs) {
    return '<label class="field" for="' + id + '"><span class="lab">' + label + '</span><span class="inwrap"><input id="' + id + '" ' + (attrs || 'inputmode="decimal"') + ' value="' + esc(val == null ? '' : val) + '" autocomplete="off">' + (unit ? '<span class="unit">' + unit + '</span>' : '') + '</span></label>';
  }
  function checkinCard() {
    var day = S.day(sel) || {}, c = day.checkin || {};
    var filled = !!day.checkin || day.weight != null;
    var open = ciOpen == null ? !filled : ciOpen;
    var bits = [];
    if (day.weight != null) bits.push(n1(day.weight) + ' kg');
    if (c.sleepH != null) bits.push(c.sleepH + ' h sleep');
    if (c.energy != null) bits.push('energy ' + c.energy + '/5');
    if (c.steps != null) bits.push(Math.round(c.steps).toLocaleString() + ' steps');
    return '<details class="card" id="checkin"' + (open ? ' open' : '') + '><summary><span class="card-title">Check-in</span><span class="sum">' + (bits.length ? esc(bits.join(' · ')) : 'Not filled in yet') + '</span></summary>' +
      '<div class="grid2">' +
      inp('ci-weight', 'Weight', day.weight, 'kg') +
      inp('ci-sleepH', 'Sleep', c.sleepH, 'h') +
      inp('ci-rhr', 'Resting HR', c.rhr, 'bpm') +
      inp('ci-steps', 'Steps', c.steps, '') +
      '</div>' +
      seg('energy', 'Energy', c.energy, 'flat', 'great') + seg('mood', 'Mood', c.mood, 'low', 'high') +
      seg('soreness', 'Soreness', c.soreness, 'none', 'very sore') + seg('hunger', 'Hunger', c.hunger, 'none', 'ravenous') +
      '<div class="grid2">' + inp('ci-pain', 'Pain 0–10', c.pain, '') + inp('ci-painWhere', 'Where', c.painWhere, '', 'type="text"') + '</div>' +
      '<div class="checks"><label><input type="checkbox" id="ci-scoreLow"' + (c.scoreLow ? ' checked' : '') + '> Energy Score lower than my usual</label>' +
      '<label><input type="checkbox" id="ci-ill"' + (c.ill ? ' checked' : '') + '> Illness symptoms</label></div>' +
      '<label class="field" for="ci-note"><span class="lab">How I feel</span><textarea id="ci-note" rows="2" placeholder="Anything worth remembering about today">' + esc(c.note || '') + '</textarea></label>' +
      '<p class="fine">Sleep, resting HR, Energy Score and steps come from Samsung Health on your watch. Weigh first thing, after the toilet, before food or drink.</p>' +
      '</details>';
  }
  function readyBanner(r) {
    if (!r) return '<div class="ready ready-none" id="ready"><strong>No readiness call yet</strong><span>Enter sleep and energy in the check-in to get push, adjust or back off.</span></div>';
    var t = { push: ['Push', 'Do the session as written and aim for a rep or notch best.'], adjust: ['Adjust', 'One amber flag: do the session with a set less per exercise, 3 in reserve, no finisher.'], backoff: ['Back off', 'Swap to zone 2 walking and mobility. If this lasts 3 days, take the deload week now.'] }[r.level];
    return '<div class="ready ready-' + r.level + '" id="ready"><strong>' + t[0] + '</strong><span>' + t[1] + (r.flags.length ? ' <em>' + esc(r.flags.join(' · ')) + '</em>' : '') + '</span></div>';
  }
  function exerciseCard(e, rec, canEdit) {
    var sets = (rec.sets && rec.sets[e.id]) || [], hist = P.history(st().days, e.id, sel, 3), prog = P.progression(hist, e);
    var h = '<article class="ex" data-ex="' + e.id + '"><div class="ex-head"><h3>' + esc(exName(e)) + '</h3><p class="target">' + esc(targetText(e)) + '</p></div>';
    if (e.ladder) {
      h += '<label class="ladder" for="lad-' + e.id + '"><span class="lab">Variation</span><select id="lad-' + e.id + '" data-act="ladder">';
      P.LADDERS[e.ladder].forEach(function (name, i) { h += '<option value="' + i + '"' + (i === variantIndex(e) ? ' selected' : '') + '>' + (i + 1) + '. ' + esc(name) + '</option>'; });
      h += '</select></label>';
    }
    if (G.has(e.id)) h += '<details class="how"><summary>Show the movement</summary>' + G.card(e.id, REDUCED) + '</details>';
    if (e.note) h += '<p class="note">' + esc(e.note) + '</p>';
    if (hist.length) h += '<p class="last">Last time, ' + fmtDate(hist[0].date) + ': <b>' + esc(setsSummary(hist[0].sets, e)) + '</b></p>';
    if (prog === 'up') h += '<p class="flag flag-good">▲ Ready to move up a notch</p>';
    if (prog === 'down') h += '<p class="flag flag-warn">▼ Reps fell twice. Hold this notch.</p>';
    h += '<div class="sets' + (e.load ? ' has-load' : '') + '">';
    for (var i = 0; i < e.sets; i++) {
      var x = sets[i] || {}, prev = hist.length && hist[0].sets[i] ? hist[0].sets[i] : {};
      h += '<div class="set"><span class="set-n">' + (e.sets > 1 ? i + 1 : '') + '</span>';
      if (e.load) h += '<input id="s-' + e.id + '-' + i + '-kg" data-set="' + i + '" data-f="kg" inputmode="decimal" aria-label="Set ' + (i + 1) + ' load in kg" placeholder="' + (prev.kg != null ? prev.kg : 'kg') + '" value="' + (x.kg != null ? x.kg : '') + '"><span class="times">×</span>';
      h += '<input id="s-' + e.id + '-' + i + '-r" data-set="' + i + '" data-f="r" inputmode="numeric" aria-label="Set ' + (i + 1) + ' ' + unitWord(e) + '" placeholder="' + (prev.r != null ? prev.r : unitWord(e)) + '" value="' + (x.r != null ? x.r : '') + '"></div>';
    }
    h += '</div>';
    if (e.rest) h += '<button class="btn-ghost" data-act="rest" data-s="' + e.rest + '">Start ' + e.rest + ' s rest</button>';
    return h + '</article>';
  }
  function listDetails(title, items) {
    return '<details class="card"><summary><span class="card-title">' + title + '</span><span class="sum">' + items.length + ' steps</span></summary><ol class="plain">' + items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></details>';
  }
  function sessionCard(b) {
    var day = S.day(sel) || {}, rec = day.session || {};
    if (b.kind === 'rest') {
      return '<section class="card" id="session"><h2>Rest day</h2><p>No training. Keep at least 7,000 steps and do some light stretching. Sunday is also your 20-minute weekly review.</p><p><button class="btn" data-go="review">Open weekly review</button></p></section>';
    }
    var h = '<section id="session">';
    if (b.changes.length) h += '<ul class="changes">' + b.changes.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>';
    if (b.kind !== 'cardio' || b.sid === 'cond') h += listDetails('Warm-up, 6–7 min', P.WARMUP);
    h += b.list.map(function (e) { return exerciseCard(e, rec); }).join('');
    h += listDetails('Cool-down, 5 min', P.COOLDOWN);
    h += '<div class="card"><label class="field" for="s-note"><span class="lab">Session note</span><textarea id="s-note" rows="2" placeholder="How it felt, what to change next time">' + esc(rec.note || '') + '</textarea></label>' +
      '<button class="btn' + (rec.done ? ' is-done' : '') + '" data-act="done" aria-pressed="' + !!rec.done + '">' + (rec.done ? '✓ Session done. Tap to undo' : 'Mark session done') + '</button></div>';
    return h + '</section>';
  }
  function viewToday() {
    var r = P.readiness(st().days, sel), b = P.buildSession(sel, st().settings, r, swapOf(sel));
    lastLevel = r ? r.level : null;
    return header(b) + strip() + swapPicker() + checkinCard() + (b.info.sid === 'rest' ? '' : readyBanner(r)) + sessionCard(b);
  }

  // ---------- Plan ----------
  function viewPlan() {
    var info = P.dayInfo(P.today(), st().settings), h = '<header class="bib"><p class="eyebrow">12-week block</p><h1>The plan</h1><p class="bib-sub">Five strength sessions, one easy cardio day, one rest day, steps every day.</p></header>';
    if (info.c28) {
      var c0 = st().settings.c28Start;
      h = '<header class="bib"><p class="eyebrow">28-day bodyweight challenge</p><h1>The plan</h1><p class="bib-sub">Five short sessions a week with a pull-up bar, one easy cardio day, one rest day. Each week adds work.</p></header>';
      h += '<section class="card"><h2>28 days</h2><div class="cal" role="list">';
      for (var n = 0; n < 28; n++) {
        var cd = P.addDays(c0, n), cs = P.SESSIONS[sidOf(cd)], cday = S.day(cd), cdone = cday && cday.session && cday.session.done;
        h += '<button role="listitem" class="cal-d' + (cd === P.today() ? ' is-now' : '') + (cdone ? ' is-done' : '') + '" data-act="open" data-d="' + cd + '" aria-label="Day ' + (n + 1) + ': ' + esc(cs.name) + (cdone ? ', done' : '') + '"><span>' + (n + 1) + '</span><small>' + (cdone ? '✓' : cs.glyph) + '</small></button>';
      }
      h += '</div><p><b>Week ' + info.blockWeek + ': ' + esc(info.phase.name) + '.</b> ' + esc(info.phase.note) + '</p><p class="fine">P push, L legs, Z easy cardio, C circuit, B back, S strength, R rest. Week 1 learn, 2 build, 3 push, 4 peak. Switch programs in Setup.</p></section>';
    } else {
    h += '<section class="card"><h2>Where you are</h2><ol class="block" aria-label="12-week block">';
    for (var w = 1; w <= 12; w++) {
      var ph = P.phase(w);
      h += '<li class="blk blk-' + ph.key + (w === info.blockWeek && info.week >= 1 ? ' is-now' : '') + '"><span>' + w + '</span><small>' + (ph.deload ? 'D' : ph.name.charAt(0)) + '</small></li>';
    }
    h += '</ol><p><b>Week ' + Math.max(1, info.week) + ': ' + esc(info.phase.name) + '.</b> ' + esc(info.phase.note) + '</p><p class="fine">B = baseline or build, V = volume, I = intensify, D = deload (weeks 4, 8 and 12).</p></section>';
    }

    h += '<section class="card"><h2>This week</h2><ul class="week">';
    P.weekDates(info.weekStart).forEach(function (d) {
      var s = P.SESSIONS[sidOf(d)], day = S.day(d), done = day && day.session && day.session.done;
      h += '<li><button data-act="open" data-d="' + d + '"><span class="chip-glyph kind-' + s.kind + '">' + s.glyph + '</span><span class="wk-day">' + fmtDate(d, true) + '</span><span class="wk-name">' + esc(s.name) + '<small>' + esc(s.sub) + '</small></span><span class="wk-done">' + (done ? '✓' : d === P.today() ? 'today' : '') + '</span></button></li>';
    });
    h += '</ul></section>';

    h += '<section class="card"><h2>Extra plans</h2><p><b>Full-Body Blueprint.</b> Six dumbbell moves, 3 sets each, about 45 minutes. Meant to be run 2–3 times a week.</p><p><b>28-day bodyweight challenge.</b> A separate bodyweight program built around your pull-up bar, with its own calendar. Turn it on in Setup.</p><p class="fine">Use it in place of a strength day, not on top of one: on the Today screen, choose it under "Session for this day". It needs dumbbells and an incline bench, so it suits your gym day or a home day if you have dumbbells.</p><button class="btn-ghost" data-go="guide">See the movements</button></section>';
    var w7 = P.avg7(st().days, P.today()), kg = w7;
    if (kg == null) { Object.keys(st().days).sort().forEach(function (k) { if (st().days[k].weight != null) kg = st().days[k].weight; }); }
    h += '<section class="card"><h2>Daily targets</h2><dl class="targets">' +
      '<div><dt>Steps</dt><dd>' + st().settings.stepsTarget.toLocaleString() + '+</dd></div>' +
      '<div><dt>Protein</dt><dd>' + (kg ? Math.round(kg * 1.6) + '–' + Math.round(kg * 2.2) + ' g' : '1.6–2.2 g/kg') + '</dd></div>' +
      '<div><dt>Weekly loss</dt><dd>' + (kg ? n1(kg * 0.005) + '–' + n1(kg * 0.01) + ' kg' : '0.5–1.0%') + '</dd></div>' +
      '<div><dt>Sleep</dt><dd>7–9 h</dd></div></dl>' +
      '<p class="fine">A deficit of about 300–500 kcal a day usually gives that rate of loss. General information, not personal medical or dietary advice.</p></section>';

    h += '<section class="card"><h2>Push, adjust or back off</h2><table class="rules"><tbody>' +
      '<tr><th class="t-push">Push</th><td>Slept 7 h or more, resting HR within about 3 bpm of your baseline, feeling 3/5 or better.</td></tr>' +
      '<tr><th class="t-adjust">Adjust</th><td>One flag: sleep 6–7 h, resting HR up 3–5 bpm, soreness 4/5, low energy, or a low Energy Score.</td></tr>' +
      '<tr><th class="t-backoff">Back off</th><td>Two or more flags, under 6 h sleep, resting HR 5+ bpm up for 2 days, or illness.</td></tr>' +
      '</tbody></table><p class="fine">If the score and how you feel disagree, do the warm-up and first set and let that decide.</p></section>';

    h += '<details class="card"><summary><span class="card-title">Progression ladders</span><span class="sum">easier → harder</span></summary><p>Move one step right when you hit the top of the rep range on every set, with 2 or fewer in reserve, for two sessions. Before that you can add reps, slow the lowering to 3 s, add a set, cut rest or add backpack load.</p>';
    var names = { hpush: 'Horizontal push', vpush: 'Vertical push', vpull: 'Vertical pull', hpull: 'Horizontal pull', dip: 'Dip', squat: 'Split squat', pistol: 'Single-leg squat', hinge: 'Hinge', ham: 'Hamstrings', hang: 'Hanging core', hold: 'Core hold', side: 'Side core' };
    Object.keys(P.LADDERS).forEach(function (k) { h += '<h3 class="lad-h">' + names[k] + '</h3><ol class="plain">' + P.LADDERS[k].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>'; });
    h += '</details>';
    return h;
  }

  // ---------- Guide ----------
  function viewGuide() {
    var order = ['upperA', 'lowerA', 'upperB', 'cond', 'lowerB', 'zone2', 'gymLower', 'gymUpper', 'blueprint'], ch = ['c28push', 'c28legs', 'c28circuit', 'c28back', 'c28full'];
    order = st().settings.program === 'c28' ? ch.concat(order) : order.concat(ch);
    var h = '<header class="bib"><p class="eyebrow">Every exercise, movement and muscles</p><h1>Guide</h1><p class="bib-sub">Left: the movement, start to finish. Right: the muscles it works, primary in red and secondary in blue.</p></header>';
    h += '<nav class="jump" aria-label="Sessions">' + order.map(function (k) { return '<button data-act="jump" data-k="' + k + '">' + esc(P.SESSIONS[k].name) + '</button>'; }).join('') + '</nav>';
    order.forEach(function (k) {
      var s = P.SESSIONS[k];
      h += '<section class="guide-sec" id="g-' + k + '"><h2 class="guide-h kind-' + s.kind + '"><span class="chip-glyph">' + s.glyph + '</span>' + esc(s.name) + '<small>' + esc(s.sub) + '</small></h2><div class="guide-grid">';
      s.list.forEach(function (e) {
        if (!G.has(e.id)) return;
        h += '<article class="gcard">' + G.card(e.id, REDUCED) + '<h3>' + esc(e.name) + '</h3><p class="target">' + esc(targetText(e)) + '</p>' + (e.note ? '<p class="note">' + esc(e.note) + '</p>' : '') + '</article>';
      });
      h += '</div></section>';
    });
    return h;
  }

  // ---------- Body ----------
  function weightSeries() {
    var from = P.addDays(P.today(), -83), out = [];
    Object.keys(st().days).sort().forEach(function (d) {
      var w = st().days[d].weight;
      if (d >= from && w != null) out.push({ d: d, w: w, a: P.avg7(st().days, d) });
    });
    return out;
  }
  function chart(pts) {
    if (pts.length < 2) return '<p class="empty">Add two or more weigh-ins to see your trend.</p>';
    var W = 340, H = 190, L = 34, R = 44, T = 12, B = 24;
    var d0 = pts[0].d, span = Math.max(1, P.diffDays(d0, pts[pts.length - 1].d));
    var all = pts.map(function (p) { return p.w; }).concat(pts.map(function (p) { return p.a; }));
    var lo = Math.floor(Math.min.apply(null, all) - 0.5), hi = Math.ceil(Math.max.apply(null, all) + 0.5);
    var X = function (d) { return L + (W - L - R) * P.diffDays(d0, d) / span; }, Y = function (v) { return T + (H - T - B) * (hi - v) / (hi - lo); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Weight over the last 12 weeks: daily weigh-ins and 7-day average">';
    var step = (hi - lo) <= 4 ? 1 : Math.ceil((hi - lo) / 4);
    for (var v = lo; v <= hi; v += step) s += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text class="ax" x="' + (L - 6) + '" y="' + (Y(v) + 3.5) + '" text-anchor="end">' + v + '</text>';
    s += '<text class="ax" x="' + L + '" y="' + (H - 6) + '">' + fmtDate(d0) + '</text><text class="ax" x="' + (W - R) + '" y="' + (H - 6) + '" text-anchor="end">' + fmtDate(pts[pts.length - 1].d) + '</text>';
    pts.forEach(function (p) { s += '<circle class="dot" cx="' + X(p.d).toFixed(1) + '" cy="' + Y(p.w).toFixed(1) + '" r="3"/>'; });
    s += '<polyline class="trend" points="' + pts.map(function (p) { return X(p.d).toFixed(1) + ',' + Y(p.a).toFixed(1); }).join(' ') + '"/>';
    var e = pts[pts.length - 1];
    s += '<circle class="end" cx="' + X(e.d).toFixed(1) + '" cy="' + Y(e.a).toFixed(1) + '" r="4.5"/><text class="endlab" x="' + (X(e.d) + 8).toFixed(1) + '" y="' + (Y(e.a) + 4).toFixed(1) + '">' + n1(e.a) + '</text>';
    s += '<line class="cross" id="cross" x1="0" x2="0" y1="' + T + '" y2="' + (H - B) + '" visibility="hidden"/></svg>';
    return '<div class="chart" id="chart" data-pts="' + esc(JSON.stringify(pts.map(function (p) { return [p.d, p.w, Math.round(p.a * 10) / 10, +X(p.d).toFixed(1)]; }))) + '">' + s +
      '<div class="tip" id="tip" hidden></div></div><p class="legend"><span><i class="lg-dot"></i>Weigh-in</span><span><i class="lg-line"></i>7-day average</span><span class="fine">kg</span></p>';
  }
  function viewBody() {
    var pts = weightSeries(), t = P.today(), a = P.avg7(st().days, t), prev = P.avg7(st().days, P.addDays(t, -7));
    var ch = a != null && prev != null ? (a - prev) / prev * 100 : null;
    var waists = Object.keys(st().days).sort().filter(function (d) { return st().days[d].waist != null; });
    var lastW = waists.length ? st().days[waists[waists.length - 1]].waist : null, firstW = waists.length > 1 ? st().days[waists[0]].waist : null;
    var tone = ch == null ? '' : ch <= -0.5 && ch >= -1 ? ' good' : ch < -1 ? ' warn' : '';
    var h = '<header class="bib"><p class="eyebrow">Weight and waist</p><h1>Body</h1><p class="bib-sub">Judge the 7-day average, never a single weigh-in.</p></header>';
    h += '<section class="tiles"><div class="tile"><span class="lab">7-day average</span><b>' + n1(a) + '<small> kg</small></b></div>' +
      '<div class="tile' + tone + '"><span class="lab">vs last week</span><b>' + (ch == null ? '–' : (ch > 0 ? '+' : '') + ch.toFixed(1)) + '<small> %</small></b><em>target −0.5 to −1.0</em></div>' +
      '<div class="tile"><span class="lab">Waist</span><b>' + n1(lastW) + '<small> cm</small></b>' + (firstW != null ? '<em>' + (lastW - firstW > 0 ? '+' : '') + n1(lastW - firstW) + ' since start</em>' : '') + '</div></section>';
    h += '<section class="card"><h2>Add a measurement</h2><div class="grid3">' +
      '<label class="field" for="b-date"><span class="lab">Date</span><input id="b-date" type="date" value="' + t + '" max="' + t + '"></label>' +
      inp('b-weight', 'Weight', '', 'kg') + inp('b-waist', 'Waist', '', 'cm') +
      '</div><button class="btn" data-act="addBody">Save</button><p class="fine">Waist: at the navel, relaxed, after breathing out, same morning each week. The watch body-fat reading is only useful as a 4-week trend.</p></section>';
    h += '<section class="card"><h2>Weight, last 12 weeks</h2>' + chart(pts) + '</section>';
    var rows = Object.keys(st().days).sort().reverse().filter(function (d) { var x = st().days[d]; return x.weight != null || x.waist != null; }).slice(0, 30);
    h += '<section class="card"><h2>Entries</h2>' + (rows.length ? '<table class="log"><thead><tr><th>Date</th><th>kg</th><th>7-day</th><th>Waist</th><th></th></tr></thead><tbody>' + rows.map(function (d) {
      var x = st().days[d];
      return '<tr><td>' + fmtDate(d, true) + '</td><td>' + (x.weight != null ? n1(x.weight) : '') + '</td><td>' + (x.weight != null ? n1(P.avg7(st().days, d)) : '') + '</td><td>' + (x.waist != null ? n1(x.waist) : '') + '</td><td><button class="link" data-act="delBody" data-d="' + d + '" aria-label="Delete entry for ' + fmtDate(d) + '">Delete</button></td></tr>';
    }).join('') + '</tbody></table>' : '<p class="empty">No measurements yet. Your first weigh-in starts the trend.</p>') + '</section>';
    return h;
  }

  // ---------- Review ----------
  function reviewText(rv) {
    var w = rv.now, f = function (v, d) { return v == null ? 'n/a' : (+v).toFixed(d == null ? 1 : d); };
    return ['PsyFit weekly review: week ' + w.info.week + ' (' + w.info.phase.name + '), ' + fmtDate(w.weekStart) + ' to ' + fmtDate(P.addDays(w.weekStart, 6)),
      'Sessions done: ' + w.done + ' of ' + w.planned,
      'Weight, weekly average: ' + f(w.weight) + ' kg from ' + w.weighIns + ' weigh-ins (previous week ' + f(rv.prev.weight) + ' kg, change ' + (rv.change == null ? 'n/a' : rv.change.toFixed(2) + '%') + ')',
      'Waist: ' + f(w.waist) + ' cm (change ' + (rv.waistDelta == null ? 'n/a' : rv.waistDelta.toFixed(1) + ' cm') + ')',
      'Averages: steps ' + f(w.steps, 0) + ', sleep ' + f(w.sleep) + ' h, energy ' + f(w.energy) + '/5, mood ' + f(w.mood) + '/5, soreness ' + f(w.soreness) + '/5, hunger ' + f(w.hunger) + '/5',
      'Flags: ' + rv.items.map(function (i) { return i.title; }).join('; ')].join('\n');
  }
  function viewReview() {
    var cur = P.dayInfo(P.today(), st().settings).weekStart;
    if (!reviewWeek) reviewWeek = cur;
    var rv = P.review(st().days, st().settings, reviewWeek), w = rv.now;
    var h = '<header class="bib"><p class="eyebrow">Sunday, 20 minutes</p><h1>Weekly review</h1><p class="bib-sub">Use 2–3 week trends. Change one thing at a time.</p></header>';
    h += '<nav class="weeknav"><button class="arrow" data-act="rweek" data-n="-7" aria-label="Previous week">‹</button><b>Week ' + w.info.week + ' · ' + fmtDate(reviewWeek) + ' – ' + fmtDate(P.addDays(reviewWeek, 6)) + '</b><button class="arrow" data-act="rweek" data-n="7" aria-label="Next week"' + (reviewWeek >= cur ? ' disabled' : '') + '>›</button></nav>';
    h += '<section class="tiles"><div class="tile"><span class="lab">Sessions</span><b>' + w.done + '<small> / ' + w.planned + '</small></b></div>' +
      '<div class="tile"><span class="lab">Avg weight</span><b>' + n1(w.weight) + '<small> kg</small></b><em>' + (rv.change == null ? w.weighIns + ' weigh-ins' : (rv.change > 0 ? '+' : '') + rv.change.toFixed(1) + '% vs last week') + '</em></div>' +
      '<div class="tile"><span class="lab">Waist</span><b>' + n1(w.waist) + '<small> cm</small></b>' + (rv.waistDelta != null ? '<em>' + (rv.waistDelta > 0 ? '+' : '') + n1(rv.waistDelta) + ' cm</em>' : '') + '</div>' +
      '<div class="tile"><span class="lab">Avg steps</span><b>' + (w.steps == null ? '–' : Math.round(w.steps).toLocaleString()) + '</b></div>' +
      '<div class="tile"><span class="lab">Avg sleep</span><b>' + n1(w.sleep) + '<small> h</small></b></div>' +
      '<div class="tile"><span class="lab">Energy · mood</span><b>' + n1(w.energy) + '<small> · ' + n1(w.mood) + '</small></b></div></section>';
    h += '<section class="card"><h2>What to do next week</h2><ul class="findings">' + rv.items.map(function (i) {
      var mark = { good: '✓', warn: '!', crit: '!!', info: 'i' }[i.tone];
      return '<li class="f-' + i.tone + '"><span class="f-mark" aria-hidden="true">' + mark + '</span><div><b>' + esc(i.title) + '</b><p>' + esc(i.text) + '</p></div></li>';
    }).join('') + '</ul><p class="fine">These are the plan\'s own rules applied to your log. General information, not medical advice.</p></section>';
    var notes = P.weekDates(reviewWeek).filter(function (d) { var x = S.day(d); return x && ((x.checkin && x.checkin.note) || (x.session && x.session.note)); });
    if (notes.length) h += '<section class="card"><h2>Your notes</h2><ul class="notes">' + notes.map(function (d) {
      var x = S.day(d), t = [x.checkin && x.checkin.note, x.session && x.session.note].filter(Boolean).join(' / ');
      return '<li><b>' + fmtDate(d, true) + '</b> ' + esc(t) + '</li>';
    }).join('') + '</ul></section>';
    h += '<section class="card"><h2>Share with Claude</h2><p>Copy this week\'s numbers and paste them into a chat for a second opinion.</p><button class="btn" data-act="copyReview">Copy summary</button><textarea id="rv-text" rows="7" readonly hidden>' + esc(reviewText(rv)) + '</textarea></section>';
    return h;
  }

  // ---------- Setup ----------
  function viewSetup() {
    var s = st().settings, info = P.dayInfo(P.today(), s), syncText = { cloud: 'Saved to your Claude account and on this device.', connecting: 'Connecting to your Claude account…', local: 'Saved on this device only. Take a backup now and then.', error: 'Could not reach your Claude account. Saved on this device for now.' }[S.sync];
    var h = '<header class="bib"><p class="eyebrow">Schedule and data</p><h1>Setup</h1><p class="bib-sub">' + esc(syncText) + '</p></header>';
    var c28 = s.program === 'c28';
    h += '<section class="card"><h2>Program</h2><label class="field" for="set-prog"><span class="lab">Follow</span><select id="set-prog"><option value="main"' + (c28 ? '' : ' selected') + '>12-week plan (pull-up bar + gym day)</option><option value="c28"' + (c28 ? ' selected' : '') + '>28-day bodyweight challenge (pull-up bar)</option></select></label>' +
      inp('set-cday', 'Challenge day today', c28 ? Math.min(28, Math.max(1, info.dayNo)) : 1, '', 'inputmode="numeric"') +
      '<button class="btn" data-act="saveSetup">Save</button><p class="fine">Switching keeps everything you have logged. "Challenge day today" only applies to the 28-day challenge: leave it at 1 to start today.</p></section>';
    h += '<section class="card"><h2>Your schedule</h2><div class="grid2">' +
      '<label class="field" for="set-gym"><span class="lab">Gym day</span><select id="set-gym">' + [1, 2, 3, 4, 5, 6, 0].map(function (d) { return '<option value="' + d + '"' + (d === s.gymDow ? ' selected' : '') + '>' + DOW[d] + '</option>'; }).join('') + '</select></label>' +
      '<label class="field" for="set-type"><span class="lab">This week at the gym</span><select id="set-type"><option value="lower"' + (info.type === 'A' ? ' selected' : '') + '>Lower body</option><option value="upper"' + (info.type === 'B' ? ' selected' : '') + '>Upper body</option></select></label>' +
      inp('set-week', 'Program week now', Math.max(1, info.week), '', 'inputmode="numeric"') +
      inp('set-steps', 'Daily step target', s.stepsTarget, '', 'inputmode="numeric"') +
      '</div><button class="btn" data-act="saveSetup">Save schedule</button><p class="fine">The week is built around the gym day: Upper A falls 5 days before it and the rest day follows it. Week 1 started ' + fmtDate(s.start, true) + '.</p></section>';
    h += '<section class="card"><h2>Backup</h2><p>Copy everything you have logged as text, or paste a backup to restore it.</p><button class="btn" data-act="copyBackup">Copy backup</button>' +
      '<label class="field" for="set-restore"><span class="lab">Restore from a backup</span><textarea id="set-restore" rows="3" placeholder="Paste backup text here"></textarea></label><button class="btn-ghost" data-act="restore">Restore</button><p class="fine" id="set-msg" role="status"></p></section>';
    h += '<section class="card"><h2>App version</h2><p>' + VERSION + '</p>' + (hasSW ? '<button class="btn-ghost" data-act="update">Check for update</button><p class="fine" id="upd-msg" role="status">Updates load when you open the app while online.</p>' : '') + '</section>';
    h += '<section class="card"><h2>Watch data</h2><p>PsyFit cannot read Samsung Health or Health Connect from a web page. For now, read sleep, resting HR, Energy Score and steps off the Samsung Health app and type them into the check-in. The planned Android version will fill them in for you.</p></section>';
    return h;
  }

  // ---------- render ----------
  var RENDER = { today: viewToday, plan: viewPlan, guide: viewGuide, body: viewBody, review: viewReview, setup: viewSetup };
  function render(keepScroll) {
    var y = window.scrollY;
    main.innerHTML = RENDER[view]();
    document.querySelectorAll('.tabs a').forEach(function (a) { var on = a.getAttribute('href') === '#' + view; a.classList.toggle('is-on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    window.scrollTo(0, keepScroll ? y : 0);
    if (view === 'today') prefillNative();
    watchAnims();
  }
  // run a figure's animation only while it is on screen
  var animObs = null;
  function watchAnims() {
    if (!('IntersectionObserver' in window)) return;
    if (animObs) animObs.disconnect();
    animObs = new IntersectionObserver(function (es) {
      es.forEach(function (x) { try { if (x.isIntersecting) x.target.unpauseAnimations(); else x.target.pauseAnimations(); } catch (e) { /* not supported */ } });
    }, { rootMargin: '80px' });
    document.querySelectorAll('svg.fig-anim').forEach(function (s) { try { s.pauseAnimations(); } catch (e) { /* ignore */ } animObs.observe(s); });
  }
  function go(v) { if (VIEWS.indexOf(v) < 0) v = 'today'; view = v; if (location.hash !== '#' + v) { try { history.replaceState(null, '', '#' + v); } catch (e) { location.hash = v; } } render(); }
  function refreshReady() {
    var r = P.readiness(st().days, sel), level = r ? r.level : null, el = document.getElementById('ready');
    if (level !== lastLevel) { // the session itself changes, so redraw it
      var b = P.buildSession(sel, st().settings, r, swapOf(sel)), old = document.getElementById('session');
      if (old) old.outerHTML = sessionCard(b);
      var bib = document.querySelector('.bib'); if (bib) bib.outerHTML = header(b);
      lastLevel = level;
    }
    if (el) el.outerHTML = readyBanner(r);
  }
  function prefillNative() {
    var date = sel;
    S.native(date).then(function (v) {
      if (!v || date !== sel) return;
      var day = S.day(date, true), c = day.checkin = day.checkin || {}, changed = false;
      ['steps', 'sleepH', 'rhr'].forEach(function (k) { if (v[k] != null && c[k] == null) { c[k] = v[k]; changed = true; } });
      if (v.weight != null && day.weight == null) { day.weight = v.weight; changed = true; }
      if (changed) { S.touchDay(date); render(true); }
    });
  }

  // ---------- session record helpers ----------
  function record() {
    var day = S.day(sel, true);
    if (!day.session) { var b = P.buildSession(sel, st().settings, P.readiness(st().days, sel), swapOf(sel)); day.session = { sid: b.sid, done: false, sets: {}, variants: {}, note: '' }; }
    return day.session;
  }

  // ---------- rest timer ----------
  var timer = { end: 0, id: 0 }, bar = document.getElementById('timer'), barText = document.getElementById('timer-text');
  function tick() {
    var left = Math.ceil((timer.end - Date.now()) / 1000);
    if (left <= 0) {
      clearInterval(timer.id); timer.id = 0; barText.textContent = 'Rest over. Go.';
      try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) { /* not supported */ }
      setTimeout(function () { if (!timer.id) bar.hidden = true; }, 4000);
      return;
    }
    barText.textContent = 'Rest ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
  }
  function startRest(s) { timer.end = Date.now() + s * 1000; bar.hidden = false; clearInterval(timer.id); timer.id = setInterval(tick, 250); tick(); }

  // ---------- events ----------
  function copy(text, fallbackId, btn) {
    var show = function () { var t = document.getElementById(fallbackId); if (t) { t.hidden = false; t.value = text; t.focus(); t.select(); } };
    try { navigator.clipboard.writeText(text).then(function () { if (btn) { btn.textContent = 'Copied'; } }, show); } catch (e) { show(); }
  }
  document.addEventListener('click', function (ev) {
    var goBtn = ev.target.closest('[data-go]'); if (goBtn) { go(goBtn.dataset.go); return; }
    var el = ev.target.closest('[data-act]'); if (!el || el.tagName === 'SELECT') return;
    var act = el.dataset.act, day, c;
    if (act === 'day') { sel = el.dataset.d; ciOpen = null; render(true); }
    else if (act === 'open') { sel = el.dataset.d; ciOpen = null; go('today'); }
    else if (act === 'week') { sel = P.addDays(sel, +el.dataset.n); ciOpen = null; render(true); }
    else if (act === 'rweek') { reviewWeek = P.addDays(reviewWeek, +el.dataset.n); render(true); }
    else if (act === 'seg') {
      day = S.day(sel, true); c = day.checkin = day.checkin || {};
      var v = +el.dataset.v; c[el.dataset.f] = c[el.dataset.f] === v ? null : v;
      el.parentNode.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.v === c[el.dataset.f])); });
      S.touchDay(sel); refreshReady();
    }
    else if (act === 'jump') { var sec = document.getElementById('g-' + el.dataset.k); if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (act === 'rest') startRest(+el.dataset.s);
    else if (act === 'timerStop') { clearInterval(timer.id); timer.id = 0; bar.hidden = true; }
    else if (act === 'done') { var r = record(); r.done = !r.done; S.touchDay(sel); render(true); }
    else if (act === 'addBody') {
      var d = document.getElementById('b-date').value || P.today(), w = numOrNull(document.getElementById('b-weight').value), wa = numOrNull(document.getElementById('b-waist').value);
      if (w == null && wa == null) { document.getElementById('b-weight').focus(); return; }
      day = S.day(d, true); if (w != null) day.weight = w; if (wa != null) day.waist = wa;
      S.touchDay(d); render(true);
    }
    else if (act === 'delBody') { day = S.day(el.dataset.d); if (day) { day.weight = null; day.waist = null; S.touchDay(el.dataset.d); render(true); } }
    else if (act === 'copyReview') copy(document.getElementById('rv-text').value, 'rv-text', el);
    else if (act === 'copyBackup') copy(S.exportJSON(), 'set-restore', el);
    else if (act === 'restore') {
      var msg = document.getElementById('set-msg');
      try { S.importJSON(document.getElementById('set-restore').value); msg.textContent = 'Backup restored.'; }
      catch (e) { msg.textContent = 'That text is not a PsyFit backup. Copy the whole backup and try again.'; }
    }
    else if (act === 'update') {
      var um = document.getElementById('upd-msg'); if (um) um.textContent = 'Checking…';
      var wipe = window.caches ? caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }) : Promise.resolve();
      wipe.then(function () { return navigator.serviceWorker.getRegistration(); }).then(function (r) { return r ? r.update() : null; })
        .catch(function () { /* offline */ }).then(function () { location.reload(); });
    }
    else if (act === 'saveSetup') {
      var s = st().settings, gym = +document.getElementById('set-gym').value, wk = Math.max(1, Math.round(numOrNull(document.getElementById('set-week').value) || 1));
      s.gymDow = gym; s.stepsTarget = Math.max(1000, Math.round(numOrNull(document.getElementById('set-steps').value) || 9000));
      s.start = P.addDays(P.cycleStartFor(gym, P.today()), -(wk - 1) * 7); s.firstGym = 'lower';
      var want = document.getElementById('set-type').value === 'lower' ? 'A' : 'B';
      if (P.dayInfo(P.today(), s).type !== want) s.firstGym = 'upper';
      s.program = document.getElementById('set-prog').value === 'c28' ? 'c28' : 'main';
      if (s.program === 'c28') s.c28Start = P.addDays(P.today(), -(Math.min(28, Math.max(1, Math.round(numOrNull(document.getElementById('set-cday').value) || 1))) - 1));
      S.touchSettings(); reviewWeek = null; go('today');
    }
  });

  function onField(ev) {
    var t = ev.target, id = t.id || '';
    if (id.indexOf('ci-') === 0) {
      var f = id.slice(3), day = S.day(sel, true), c = day.checkin = day.checkin || {};
      if (f === 'weight') day.weight = numOrNull(t.value);
      else if (f === 'note' || f === 'painWhere') c[f] = t.value;
      else if (t.type === 'checkbox') c[f] = t.checked;
      else c[f] = numOrNull(t.value);
      S.touchDay(sel);
      if (ev.type === 'change') refreshReady();
      return;
    }
    if (id === 's-note') { record().note = t.value; S.touchDay(sel); return; }
    var card = t.closest('.ex');
    if (card && t.dataset.set != null) {
      var r = record(), exId = card.dataset.ex, e = P.findExercise(exId), i = +t.dataset.set;
      var sets = r.sets[exId] = r.sets[exId] || [];
      sets[i] = sets[i] || {}; sets[i][t.dataset.f] = numOrNull(t.value);
      if (e && e.ladder) r.variants[exId] = variantIndex(e);
      S.touchDay(sel);
    }
  }
  document.addEventListener('input', onField);
  document.addEventListener('change', function (ev) {
    var t = ev.target;
    if (t.dataset && t.dataset.act === 'swap') {
      var dd = S.day(sel, true); dd.swap = t.value || null;
      if (dd.session && !dd.session.done) dd.session.sid = sidOf(sel);
      S.touchDay(sel); render(true); return;
    }
    if (t.dataset && t.dataset.act === 'ladder') {
      var exId = t.closest('.ex').dataset.ex; st().variants[exId] = +t.value; S.touchSettings();
      var h3 = t.closest('.ex').querySelector('h3'); if (h3) h3.textContent = t.options[t.selectedIndex].text.replace(/^\d+\.\s/, '');
      return;
    }
    onField(ev);
  });
  document.addEventListener('toggle', function (ev) { if (ev.target.id === 'checkin') ciOpen = ev.target.open; }, true);

  // chart crosshair + tooltip
  function chartHover(ev) {
    var box = ev.target.closest && ev.target.closest('#chart'); if (!box) return;
    var svg = box.querySelector('svg'), rect = svg.getBoundingClientRect(), x = (ev.clientX - rect.left) / rect.width * 340;
    var pts = JSON.parse(box.dataset.pts), best = pts[0];
    pts.forEach(function (p) { if (Math.abs(p[3] - x) < Math.abs(best[3] - x)) best = p; });
    var cross = document.getElementById('cross'), tip = document.getElementById('tip');
    cross.setAttribute('x1', best[3]); cross.setAttribute('x2', best[3]); cross.setAttribute('visibility', 'visible');
    tip.hidden = false; tip.textContent = fmtDate(best[0], true) + ' · ' + n1(best[1]) + ' kg · avg ' + n1(best[2]);
    var px = best[3] / 340 * rect.width; tip.style.left = Math.max(0, Math.min(rect.width - tip.offsetWidth, px - tip.offsetWidth / 2)) + 'px';
  }
  document.addEventListener('pointermove', chartHover);
  document.addEventListener('pointerdown', chartHover);

  window.addEventListener('hashchange', function () { var v = location.hash.slice(1); if (v !== view && VIEWS.indexOf(v) >= 0) { view = v; render(); } });
  S.on(function (what) {
    if (what === 'data') { var a = document.activeElement; if (!a || !/INPUT|TEXTAREA|SELECT/.test(a.tagName)) render(true); }
    if (what === 'sync' && view === 'setup') render(true);
  });

  var first = location.hash.slice(1);
  view = VIEWS.indexOf(first) >= 0 ? first : 'today';
  render();
  S.connect();

  if (hasSW) {
    try {
      var had = !!navigator.serviceWorker.controller, reloaded = false;
      navigator.serviceWorker.register('sw.js').then(function (r) { r.update().catch(function () {}); }).catch(function () { /* offline support is optional */ });
      // when a new version takes over, reload once so the screen matches it
      navigator.serviceWorker.addEventListener('controllerchange', function () { if (had && !reloaded) { reloaded = true; location.reload(); } });
    } catch (e) { /* ignore */ }
  }
})();
