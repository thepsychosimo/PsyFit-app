/* PsyFit store: one state object, saved on this device and, when the page
   runs as a Claude artifact, synced to the artifact's database.
   Shape: { settings, variants, days: { 'YYYY-MM-DD': { session, checkin, weight, waist, t } } } */
(function (root) {
  'use strict';
  var P = root.PsyPlan, KEY = 'psyfit.v1';
  var listeners = [], db = null, timers = {}, dirty = {}, busy = {}, fails = {};

  function defaults() {
    return {
      settings: { gymDow: 6, firstGym: 'lower', start: P.cycleStartFor(6, P.today()), stepsTarget: 9000, t: 0 },
      variants: {}, days: {}
    };
  }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  var Store = { state: defaults(), sync: 'local' };

  function saveLocal() { try { localStorage.setItem(KEY, JSON.stringify(Store.state)); } catch (e) { /* storage may be unavailable */ } }
  function loadLocal() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && s.settings && s.days) Store.state = Object.assign(defaults(), s);
    } catch (e) { /* start fresh */ }
    saveLocal(); // pins the default start date on first run
  }
  function emit(what) { listeners.forEach(function (f) { f(what); }); }
  function setSync(s) { if (Store.sync !== s) { Store.sync = s; emit('sync'); } }

  // ---- cloud writes: one at a time per document, coalesced ----
  function body(path) {
    if (path === 'psyfit/settings') return { settings: clone(Store.state.settings), variants: clone(Store.state.variants), t: Store.state.settings.t || 0 };
    return clone(Store.state.days[path.slice(5)] || { t: Date.now() });
  }
  function push(path) {
    if (!db) return;
    dirty[path] = true;
    clearTimeout(timers[path]);
    timers[path] = setTimeout(function () { flush(path); }, 900);
  }
  function flush(path) {
    if (!db || busy[path] || !dirty[path]) return;
    dirty[path] = false; busy[path] = true;
    db.doc(path).set(body(path)).then(function () {
      busy[path] = false; fails[path] = 0; setSync('cloud');
      if (dirty[path]) push(path);
    }, function (e) {
      busy[path] = false; dirty[path] = true; fails[path] = (fails[path] || 0) + 1;
      var transient = !e || !e.code || e.code === 'unavailable' || e.code === 'resource_exhausted';
      if (transient && fails[path] <= 2) timers[path] = setTimeout(function () { flush(path); }, 4000 * fails[path]);
      else setSync('error');
    });
  }

  function timeout(p, ms) {
    return new Promise(function (res, rej) {
      var t = setTimeout(function () { rej({ code: 'unavailable' }); }, ms);
      p.then(function (v) { clearTimeout(t); res(v); }, function (e) { clearTimeout(t); rej(e); });
    });
  }

  Store.connect = function () {
    if (!root.claude || typeof root.claude.use !== 'function') return Promise.resolve(false);
    setSync('connecting');
    return root.claude.use('db').then(function (d) {
      if (!d) { setSync('local'); return false; }
      return timeout(Promise.all([d.collection('days').limit(1000).get(), d.doc('psyfit/settings').get()]), 10000).then(function (r) {
        db = d;
        var changed = false, st = Store.state, remote = {};
        r[0].docs.forEach(function (doc) {
          var data = doc.data(); if (!data) return;
          remote[doc.id] = true;
          var local = st.days[doc.id];
          if (!local || (data.t || 0) > (local.t || 0)) { st.days[doc.id] = clone(data); changed = true; }
          else if ((local.t || 0) > (data.t || 0)) push('days/' + doc.id);
        });
        Object.keys(st.days).forEach(function (k) { if (!remote[k]) push('days/' + k); });
        var s = r[1].exists ? r[1].data() : null;
        if (s && s.settings && (s.t || 0) >= (st.settings.t || 0)) {
          st.settings = Object.assign(defaults().settings, clone(s.settings)); st.variants = clone(s.variants || {}); changed = true;
        } else push('psyfit/settings');
        saveLocal(); setSync('cloud');
        if (changed) emit('data');
        return true;
      });
    }).catch(function () { setSync('local'); return false; });
  };

  // ---- access ----
  Store.day = function (date, create) {
    var d = Store.state.days[date];
    if (!d && create) d = Store.state.days[date] = { t: 0 };
    return d || null;
  };
  Store.touchDay = function (date) {
    var d = Store.day(date, true); d.t = Date.now();
    saveLocal(); push('days/' + date);
  };
  Store.touchSettings = function () {
    Store.state.settings.t = Date.now();
    saveLocal(); push('psyfit/settings');
  };
  Store.on = function (f) { listeners.push(f); };

  Store.exportJSON = function () { return JSON.stringify({ app: 'PsyFit', version: 1, exported: new Date().toISOString(), data: Store.state }, null, 1); };
  Store.importJSON = function (text) {
    var o = JSON.parse(text), s = o && o.data ? o.data : o;
    if (!s || !s.settings || !s.days) throw new Error('This is not a PsyFit backup.');
    var now = Date.now();
    Store.state = Object.assign(defaults(), s);
    Store.state.settings.t = now;
    Object.keys(Store.state.days).forEach(function (k) { Store.state.days[k].t = now; push('days/' + k); });
    saveLocal(); push('psyfit/settings'); emit('data');
  };

  // Seam for a future Android wrapper: if a native bridge exposes Health Connect
  // readings, use them to prefill the check-in. See README.
  Store.native = function (date) {
    var b = root.PsyFitNative;
    if (!b || typeof b.getDaily !== 'function') return Promise.resolve(null);
    return Promise.resolve(b.getDaily(date)).then(function (v) { return typeof v === 'string' ? JSON.parse(v) : v; }).catch(function () { return null; });
  };

  loadLocal();
  root.PsyStore = Store;
})(typeof globalThis !== 'undefined' ? globalThis : this);
