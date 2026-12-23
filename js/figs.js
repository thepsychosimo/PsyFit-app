/* PsyFit figures: two-position stick drawings for every exercise.
   A pose gives the hip, the neck and where the hands and feet are; elbows and
   knees are solved from limb lengths. Canvas is 100 wide, floor at y = 90. */
(function (root) {
  'use strict';
  var ARM = 13, LEG = 20;

  function joint(a, b, len, sign) {
    var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.sqrt(dx * dx + dy * dy) || 0.001;
    if (d >= len * 2) return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    var h = Math.sqrt(len * len - d * d / 4), ux = dx / d, uy = dy / d;
    return [a[0] + dx / 2 - uy * h * sign, a[1] + dy / 2 + ux * h * sign];
  }
  function path(pts) { return 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L'); }
  function limb(cls, a, mid, b) { return '<path class="' + cls + '" d="' + path([a, mid, b]) + '"/>'; }

  function draw(p) {
    var back = '', front = '', far = '', near = '';
    (p.props || []).forEach(function (q) {
      var t = q[0];
      if (t === 'box') back += '<rect class="fg-box" x="' + q[1] + '" y="' + q[2] + '" width="' + q[3] + '" height="' + q[4] + '" rx="1.5"/>';
      else if (t === 'wall') back += '<line class="fg-wall" x1="' + q[1] + '" x2="' + q[1] + '" y1="-8" y2="90"/>';
      else if (t === 'seg') back += '<line class="fg-wall" x1="' + q[1] + '" y1="' + q[2] + '" x2="' + q[3] + '" y2="' + q[4] + '"/>';
      else if (t === 'post') back += '<line class="fg-wall" x1="' + q[1] + '" x2="' + q[1] + '" y1="' + q[2] + '" y2="90"/>';
      else if (t === 'bar') front += '<line class="fg-thin" x1="' + q[1] + '" x2="' + q[1] + '" y1="-10" y2="' + (q[2] - 2.6) + '"/><circle class="fg-bar" cx="' + q[1] + '" cy="' + q[2] + '" r="2.6"/>';
      else if (t === 'rack') { back += '<line class="fg-wall" x1="' + q[1] + '" x2="' + q[1] + '" y1="' + q[2] + '" y2="90"/>'; front += '<circle class="fg-bar" cx="' + q[1] + '" cy="' + q[2] + '" r="2.6"/>'; }
      else if (t === 'bb') front += '<circle class="fg-plate" cx="' + q[1] + '" cy="' + q[2] + '" r="5.2"/><circle class="fg-bar" cx="' + q[1] + '" cy="' + q[2] + '" r="1.6"/>';
      else if (t === 'db') front += '<rect class="fg-bar" x="' + (q[1] - 4.5) + '" y="' + (q[2] - 2) + '" width="9" height="4" rx="1.2"/>';
      else if (t === 'line') front += '<line class="fg-thin" x1="' + q[1] + '" y1="' + q[2] + '" x2="' + q[3] + '" y2="' + q[4] + '"/>';
      else if (t === 'ft') near += '<line class="fg-body" x1="' + q[1] + '" y1="' + q[2] + '" x2="' + q[3] + '" y2="' + q[4] + '"/>';
    });
    var hp = p.hp, nk = p.nk, tx = nk[0] - hp[0], ty = nk[1] - hp[1], tl = Math.sqrt(tx * tx + ty * ty) || 1;
    var hd = p.hd || [nk[0] + tx / tl * 8, nk[1] + ty / tl * 8];
    var farCls = p.front ? 'fg-body' : 'fg-far';
    if (p.f2) far += limb(farCls, hp, p.k2 || joint(hp, p.f2, LEG, p.kb2 == null ? -1 : p.kb2), p.f2);
    if (p.h2) far += limb(farCls, nk, p.e2 || joint(nk, p.h2, ARM, p.eb2 == null ? 1 : p.eb2), p.h2);
    near += '<path class="fg-body" d="' + path([hp, nk]) + '"/>';
    if (p.f1) near += limb('fg-body', hp, p.k1 || joint(hp, p.f1, LEG, p.kb == null ? -1 : p.kb), p.f1);
    if (p.h1) near += limb('fg-body', nk, p.e1 || joint(nk, p.h1, ARM, p.eb == null ? 1 : p.eb), p.h1);
    near += '<circle class="fg-head" cx="' + hd[0].toFixed(1) + '" cy="' + hd[1].toFixed(1) + '" r="5"/>';
    return '<svg class="fig" viewBox="0 -12 100 106" aria-hidden="true"><line class="fg-floor" x1="2" x2="98" y1="90.6" y2="90.6"/>' + back + far + near + front + '</svg>';
  }

  // ---------- pose helpers ----------
  function mix(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }
  var STAND = { hp: [50, 50], nk: [50, 24], h1: [53, 49], f1: [50, 90] };
  function plank(sy) { // straight body, feet at left, hands under shoulders
    var rise = 88 - sy, run = Math.sqrt(66 * 66 - rise * rise);
    return { hp: [10 + run * 40 / 66, 88 - rise * 40 / 66], nk: [10 + run, sy], h1: [71.5, 90], f1: [10, 88] };
  }
  var BAR = ['bar', 56, 10];
  var HANG = { hp: [52, 60], nk: [54, 34], h1: [56, 10], f1: [44, 84], props: [BAR] };
  var CHIN = { hp: [50, 44], nk: [50, 18], hd: [51, 8], h1: [56, 10], f1: [42, 68], props: [BAR] };
  var PUSH_UP = [plank(64), plank(82)];
  var CALF = [
    { hp: [50, 44], nk: [50, 18], h1: [53, 43], f1: [50, 83], props: [['box', 46, 82, 30, 8], ['ft', 44, 85, 53, 82]] },
    { hp: [50, 38], nk: [50, 12], h1: [53, 37], f1: [47, 76], props: [['box', 46, 82, 30, 8], ['ft', 47, 76, 53, 82]] }
  ];
  var CRUNCH = [
    { k1: [40, 89], f1: [18, 89], hp: [38, 69], nk: [42, 43], hd: [47, 36], h1: [52, 32], eb: -1, props: [['line', 64, -12, 52, 32]] },
    { k1: [40, 89], f1: [18, 89], hp: [38, 69], nk: [57, 55], hd: [64, 60], h1: [64, 50], eb: -1, props: [['line', 64, -12, 64, 50]] }
  ];
  var BSS_BOX = ['box', 12, 66, 18, 24];

  var PRONE = { f1: [8, 88], hp: [46, 86], nk: [72, 86], hd: [80, 84] };
  var LUNGE = [mix(STAND, {}), { hp: [50, 64], nk: [51, 38], h1: [53, 63], f1: [66, 90], f2: [30, 90] }];
  var AIR_SQUAT = [mix(STAND, {}), { hp: [40, 68], nk: [54, 45], h1: [78, 48], f1: [50, 90] }];

  // exId -> [startPose, finishPose, labels?]
  var F = {
    'ua.pull': [HANG, CHIN],
    'ub.chin': [HANG, CHIN],
    'ua.chinneg': [CHIN, HANG, ['Top', 'Lower for 5 s']],
    'gu.pull': [mix(HANG, { props: [BAR, ['db', 50, 64]] }), mix(CHIN, { props: [BAR, ['db', 48, 48]] })],
    'ua.push': PUSH_UP, 'ua.diamond': PUSH_UP, 'ub.archer': PUSH_UP, 'ub.emom': PUSH_UP,
    'ua.row': [ // body pivots on the heels; the bar meets the upper chest at the top
      { hp: [44.5, 79], nk: [69.5, 72], h1: [55, 50], f1: [6, 90], props: [['rack', 55, 50]] },
      { hp: [38.7, 67], nk: [60, 52], e1: [65, 65], h1: [55, 50], f1: [6, 90], props: [['rack', 55, 50]] },
      ['Hang, arms straight', 'Chest to bar']
    ],
    'ua.pike': [
      { hp: [41, 54], nk: [64, 64], hd: [70, 71], h1: [62, 90], f1: [22, 90] },
      { hp: [50, 60], nk: [72, 79], hd: [79, 85], e1: [62, 77], h1: [62, 90], f1: [22, 90] }
    ],
    'ua.hollow': [
      { hp: [48, 87], nk: [72, 87], hd: [80, 85.5], h1: [96, 86], eb: -1, f1: [9, 88], kb: 1 },
      { hp: [48, 87], nk: [71, 80], hd: [78, 76], h1: [93, 66], f1: [12, 74] },
      ['Set up', 'Hold']
    ],
    'la.bss': [
      { hp: [46, 50], nk: [47, 24], h1: [49, 50], f1: [60, 90], f2: [22, 65], props: [BSS_BOX] },
      { hp: [44, 66], nk: [49, 41], h1: [52, 66], f1: [60, 90], f2: [22, 65], props: [BSS_BOX] }
    ],
    'la.rdl': [
      mix(STAND, { f2: [44, 90], h1: [53, 49], props: [['db', 53, 51]] }),
      { hp: [46, 52], nk: [70, 56], hd: [78, 57], h1: [70, 80], f1: [46, 90], f2: [8, 50], props: [['db', 70, 82]] }
    ],
    'la.pistol': [
      { hp: [52, 50], nk: [52, 24], h1: [55, 49], f1: [54, 90], props: [['box', 24, 68, 22, 22]] },
      { hp: [44, 66], nk: [51, 41], h1: [76, 50], f1: [56, 90], f2: [84, 70], props: [['box', 24, 68, 22, 22]] }
    ],
    'la.curl': [
      { nk: [18, 86], hd: [10, 85.5], hp: [42, 78], f1: [81, 88], h1: [40, 89], eb: -1 },
      { nk: [18, 86], hd: [10, 85.5], hp: [42, 72], f1: [62, 88], h1: [40, 89], eb: -1 }
    ],
    'la.calf': CALF, 'gl.calf': CALF,
    'la.side': [
      { f1: [12, 88], hp: [50, 85], nk: [72, 66], e1: [72, 88], h1: [85, 88], h2: [52, 76] },
      { f1: [12, 88], hp: [47, 71], nk: [72, 62], e1: [72, 88], h1: [85, 88], h2: [72, 36] },
      ['Set up', 'Hold']
    ],
    'la.fin': [
      { hp: [42, 68], nk: [54, 44], h1: [72, 54], f1: [50, 90] },
      { hp: [50, 42], nk: [50, 16], h1: [45, 40], f1: [50, 81] },
      ['Squat', 'Jump']
    ],
    'ub.dip': [
      { nk: [40, 36], hp: [44, 61], h1: [38, 62], f1: [76, 86], props: [['box', 12, 62, 26, 28]] },
      { nk: [40, 50], hp: [45, 75], h1: [38, 62], f1: [76, 86], props: [['box', 12, 62, 26, 28]] }
    ],
    'ub.face': [
      mix(STAND, { h1: [76, 32], props: [['wall', 95], ['line', 76, 32, 95, 30]] }),
      mix(STAND, { e1: [40, 25], h1: [57, 22], props: [['wall', 95], ['line', 57, 22, 95, 30]] })
    ],
    'ub.hang': [HANG, mix(HANG, { f1: [60, 72] })],
    'co.int': [
      mix(plank(64), { f1: [50, 86], f2: [10, 88] }),
      mix(plank(64), { f1: [10, 88], f2: [50, 86] }),
      ['Right knee in', 'Left knee in']
    ],
    'co.bug': [
      { hp: [46, 86], nk: [72, 86], hd: [80, 85], h1: [72, 60], f1: [27, 66], kb: 1 },
      { hp: [46, 86], nk: [72, 86], hd: [80, 85], h1: [96, 82], h2: [72, 60], f1: [8, 80], f2: [27, 66], kb2: 1 }
    ],
    'co.rock': [
      { hp: [48, 86], nk: [72, 84], hd: [80, 82], h1: [95, 76], f1: [13, 68] },
      { hp: [48, 86], nk: [70, 76], hd: [76, 70], h1: [90, 58], f1: [10, 82] },
      ['Rock back', 'Rock forward']
    ],
    'co.cop': [
      { f1: [8, 60], f2: [26, 84], kb2: 1, hp: [46, 80], nk: [72, 64], e1: [72, 88], h1: [85, 88], props: [['box', 2, 60, 18, 30]] },
      { f1: [8, 60], f2: [28, 76], kb2: 1, hp: [47, 66], nk: [72, 62], e1: [72, 88], h1: [85, 88], props: [['box', 2, 60, 18, 30]] },
      ['Set up', 'Hold']
    ],
    'co.bird': [
      { hp: [38, 68], nk: [64, 65], h1: [64, 90], k1: [38, 89], f1: [18, 89] },
      { hp: [38, 68], nk: [64, 65], h1: [90, 61], h2: [64, 90], k1: [38, 89], f1: [18, 89], f2: [0, 64] }
    ],
    'lb.step': [
      { hp: [44, 50], nk: [47, 25], h1: [48, 50], f1: [62, 76], f2: [40, 90], props: [['box', 54, 76, 32, 14]] },
      { hp: [66, 36], nk: [66, 10], h1: [69, 36], f1: [66, 76], f2: [60, 76], props: [['box', 54, 76, 32, 14]] }
    ],
    'lb.thrust': [
      { nk: [28, 62], hd: [19, 58], hp: [46, 78], h1: [40, 72], f1: [66, 90], props: [['box', 4, 62, 24, 28]] },
      { nk: [28, 62], hd: [19, 60], hp: [50, 62], h1: [42, 56], f1: [66, 90], f2: [88, 56], props: [['box', 4, 62, 24, 28]] }
    ],
    'lb.cossack': [
      { front: true, hp: [50, 54], nk: [50, 28], h1: [54, 44], h2: [46, 44], eb2: -1, f1: [28, 90], f2: [72, 90] },
      { front: true, hp: [36, 72], nk: [40, 47], h1: [54, 56], h2: [50, 60], f1: [28, 90], kb: 1, f2: [76, 88] }
    ],
    'lb.nordic': [
      { k1: [40, 89], f1: [14, 89], hp: [40, 69], nk: [40, 43], h1: [47, 56], props: [['box', 6, 80, 14, 10]] },
      { k1: [40, 89], f1: [14, 89], hp: [54, 75], nk: [75, 60], hd: [82, 55], h1: [84, 80], props: [['box', 6, 80, 14, 10]] },
      ['Tall', 'Lower slowly']
    ],
    'lb.wall': [
      { hp: [27, 50], nk: [26, 24], h1: [29, 49], f1: [32, 90], props: [['wall', 21]] },
      { hp: [27, 70], nk: [26, 44], h1: [42, 62], k1: [47, 70], f1: [47, 90], props: [['wall', 21]] },
      ['Set up', 'Hold']
    ],
    'lb.fin': [
      { hp: [50, 50], nk: [52, 24], h1: [62, 34], h2: [42, 50], f1: [60, 66], f2: [50, 90] },
      { hp: [50, 50], nk: [52, 24], h1: [42, 50], h2: [62, 34], f1: [50, 90], f2: [60, 66] },
      ['Right knee up', 'Left knee up']
    ],
    'z2.walk': [
      { hp: [50, 50], nk: [51, 24], h1: [60, 46], h2: [42, 47], eb2: -1, f1: [62, 90], f2: [38, 90] },
      { hp: [50, 50], nk: [51, 24], h1: [42, 47], eb: -1, h2: [60, 46], f1: [40, 90], f2: [60, 89] },
      ['Stride', 'Stride']
    ],
    'z2.mob': [
      { hp: [46, 70], nk: [62, 48], h1: [66, 89], f1: [70, 90], f2: [10, 88] },
      { k1: [50, 89], f1: [30, 89], hp: [36, 76], nk: [60, 82], hd: [68, 85], h1: [86, 89], eb: -1 },
      ['Lunge stretch', "Child's pose"]
    ],
    'gl.squat': [
      mix(STAND, { e1: [54, 37], h1: [48, 28], props: [['bb', 45, 28]] }),
      { hp: [40, 68], nk: [54, 46], e1: [58, 57], h1: [53, 46], f1: [50, 90], props: [['bb', 49, 49]] }
    ],
    'gl.rdl': [
      mix(STAND, { h1: [54, 50], props: [['bb', 55, 51]] }),
      { hp: [42, 52], nk: [66, 58], hd: [74, 58], h1: [63, 82], f1: [50, 90], props: [['bb', 63, 82]] }
    ],
    'gl.lunge': [
      mix(STAND, { props: [['db', 53, 51]] }),
      { hp: [50, 64], nk: [51, 38], h1: [53, 63], f1: [66, 90], f2: [30, 90], props: [['db', 53, 65]] }
    ],
    'gl.curl': [
      { nk: [70, 62], hd: [79, 60], hp: [44, 63], k1: [24, 64], f1: [4, 65], h1: [78, 74], props: [['box', 18, 66, 62, 6], ['post', 26, 72], ['post', 72, 72]] },
      { nk: [70, 62], hd: [79, 60], hp: [44, 63], k1: [24, 64], f1: [31, 45], h1: [78, 74], props: [['box', 18, 66, 62, 6], ['post', 26, 72], ['post', 72, 72]] }
    ],
    'gl.ext': [
      { hp: [40, 60], nk: [38, 34], h1: [44, 62], k1: [60, 60], f1: [60, 80], props: [['box', 28, 62, 26, 28]] },
      { hp: [40, 60], nk: [38, 34], h1: [44, 62], k1: [60, 60], f1: [80, 60], props: [['box', 28, 62, 26, 28]] }
    ],
    'gl.core': CRUNCH,
    'gu.press': [
      { nk: [30, 67], hd: [21, 67], hp: [56, 67], h1: [32, 41], f1: [76, 90], props: [['box', 14, 70, 50, 5], ['post', 22, 75], ['post', 56, 75], ['bb', 32, 40]] },
      { nk: [30, 67], hd: [21, 67], hp: [56, 67], e1: [40, 75], h1: [33, 60], f1: [76, 90], props: [['box', 14, 70, 50, 5], ['post', 22, 75], ['post', 56, 75], ['bb', 33, 59]] }
    ],
    'gu.row': [
      { hp: [36, 68], nk: [44, 43], h1: [68, 52], f1: [66, 76], props: [['box', 22, 70, 26, 20], ['wall', 96], ['line', 68, 52, 96, 54]] },
      { hp: [36, 68], nk: [37, 42], e1: [29, 55], h1: [45, 56], f1: [66, 76], props: [['box', 22, 70, 26, 20], ['wall', 96], ['line', 45, 56, 96, 54]] }
    ],
    'gu.ohp': [
      { hp: [46, 66], nk: [46, 40], e1: [56, 50], h1: [56, 37], f1: [62, 90], props: [['box', 34, 68, 24, 22], ['db', 56, 35]] },
      { hp: [46, 66], nk: [46, 40], h1: [50, 14], f1: [62, 90], props: [['box', 34, 68, 24, 22], ['db', 50, 12]] }
    ],
    'gu.dip': [
      { nk: [50, 27], hp: [50, 53], h1: [54, 52], f1: [42, 84], props: [['post', 54, 52], ['db', 46, 58]] },
      { nk: [53, 44], hp: [46, 68], h1: [54, 52], f1: [34, 88], props: [['post', 54, 52], ['db', 42, 73]] }
    ],
    'gu.lat': [
      mix(STAND, { front: true, h1: [43, 49], h2: [57, 49], eb: -1, props: [['db', 43, 51], ['db', 57, 51]] }),
      mix(STAND, { front: true, h1: [25, 26], h2: [75, 26], props: [['db', 25, 28], ['db', 75, 28]] })
    ],
    'fb.lunge': [
      { front: true, hp: [38, 70], nk: [42, 45], e1: [35, 56], h1: [37, 44], e2: [50, 57], h2: [48, 45], f1: [28, 90], kb: 1, f2: [76, 88], props: [['db', 36, 42], ['db', 49, 43]] },
      { front: true, hp: [50, 50], nk: [50, 24], h1: [44, -1], h2: [56, -1], eb: -1, f1: [44, 90], f2: [56, 90], props: [['db', 44, -3], ['db', 56, -3]] },
      ['Side lunge', 'Stand and press']
    ],
    'fb.rdl': [
      mix(STAND, { h1: [54, 50], props: [['db', 55, 52]] }),
      { hp: [42, 52], nk: [66, 58], hd: [74, 58], h1: [63, 82], f1: [50, 90], props: [['db', 63, 84]] }
    ],
    'fb.row': [
      { front: true, hp: [40, 66], nk: [56, 50], hd: [63, 45], h1: [50, 75], h2: [62, 75], f1: [28, 90], kb: 1, f2: [78, 88], props: [['db', 50, 77], ['db', 62, 77]] },
      { front: true, hp: [40, 66], nk: [56, 50], hd: [63, 45], e1: [47, 42], h1: [50, 56], h2: [62, 75], f1: [28, 90], kb: 1, f2: [78, 88], props: [['db', 50, 58], ['db', 62, 77]] },
      ['Hinge in the lunge', 'Row one side']
    ],
    'fb.press': [
      { nk: [28, 50], hd: [21, 44], hp: [48, 68], h1: [30, 24], f1: [72, 90], props: [['seg', 16, 46, 50, 74], ['post', 24, 54], ['post', 48, 73], ['db', 30, 22]] },
      { nk: [28, 50], hd: [21, 44], hp: [48, 68], e1: [38, 60], h1: [35, 46], f1: [72, 90], props: [['seg', 16, 46, 50, 74], ['post', 24, 54], ['post', 48, 73], ['db', 35, 44]] }
    ],
    'fb.pull': [
      { nk: [30, 67], hd: [21, 67], hp: [56, 67], h1: [31, 41], f1: [76, 90], props: [['box', 14, 70, 50, 5], ['post', 22, 75], ['post', 56, 75], ['db', 31, 39]] },
      { nk: [30, 67], hd: [21, 67], hp: [56, 67], h1: [7, 60], eb: -1, f1: [76, 90], props: [['box', 14, 70, 50, 5], ['post', 22, 75], ['post', 56, 75], ['db', 6, 59]] },
      ['Over the chest', 'Behind the head']
    ],
    'fb.halo': [
      { k1: [40, 89], f1: [18, 89], hp: [40, 69], nk: [40, 43], e1: [51, 46], h1: [53, 33], props: [['db', 54, 31]] },
      { k1: [40, 89], f1: [18, 89], hp: [40, 69], nk: [40, 43], e1: [42, 29], h1: [31, 31], props: [['db', 29, 31]] },
      ['In front', 'Behind the head']
    ],
    'cp.tap': [plank(64), mix(plank(64), { h2: [71.5, 90], e1: [60, 75], h1: [67, 66] }), ['Plank', 'Tap the far shoulder']],
    'cl.squat': AIR_SQUAT, 'cl.lunge': LUNGE, 'cc.lunge': LUNGE,
    'cl.bridge': [
      { nk: [18, 86], hd: [10, 85.5], hp: [42, 85], h1: [40, 89], eb: -1, f1: [62, 89] },
      { nk: [18, 86], hd: [10, 85.5], hp: [44, 70], h1: [40, 89], eb: -1, f1: [62, 89], f2: [80, 52] }
    ],
    'cc.plank': [
      { f1: [10, 88], hp: [48, 86], nk: [74, 80], e1: [74, 89], h1: [86, 89] },
      { f1: [10, 88], hp: [48.8, 78.3], nk: [74, 72], e1: [74, 89], h1: [86, 89] },
      ['Set up', 'Hold']
    ],
    'cb.w': [
      mix(PRONE, { h1: [96, 86], eb: -1 }),
      { f1: [9, 84], kb: 1, hp: [46, 86], nk: [70, 78], hd: [77, 72], e1: [59, 73], h1: [70, 66] }
    ],
    'cb.angel': [
      { f1: [8, 88], hp: [46, 86], nk: [70, 79], hd: [77, 73], h1: [94, 70] },
      { f1: [8, 88], hp: [46, 86], nk: [70, 79], hd: [77, 73], h1: [47, 76] },
      ['Arms overhead', 'Sweep to hips']
    ],
    'cf.split': [
      { hp: [50, 52], nk: [51, 26], h1: [53, 51], f1: [66, 90], f2: [30, 90] },
      LUNGE[1]
    ],
    'cf.hinge': [
      mix(STAND, { f2: [44, 90] }),
      { hp: [46, 52], nk: [70, 56], hd: [78, 57], h1: [70, 80], f1: [46, 90], f2: [8, 50] }
    ],
    'cf.super': [
      mix(PRONE, { h1: [96, 86], eb: -1 }),
      { f1: [9, 80], kb: 1, hp: [46, 86], nk: [70, 78], hd: [77, 72], h1: [94, 68] },
      ['Set up', 'Hold']
    ],
    'gu.arms': [
      mix(STAND, { e1: [52, 37], h1: [62, 30], props: [['line', 64, -12, 62, 30]] }),
      mix(STAND, { e1: [52, 37], h1: [58, 49], props: [['line', 64, -12, 58, 49]] }),
      ['Pushdown: up', 'Pushdown: down']
    ]
  };

  // challenge moves that reuse an existing drawing
  var SAME = { 'cp.push': 'ua.push', 'cp.pike': 'ua.pike', 'cp.dip': 'ub.dip', 'cp.hollow': 'ua.hollow', 'cl.wall': 'lb.wall', 'cl.calf': 'la.calf',
    'cc.jump': 'la.fin', 'cc.push': 'ua.push', 'cc.chin': 'ua.pull', 'cb.pull': 'ua.pull', 'cb.row': 'ua.row', 'cb.hang': 'ub.hang', 'cb.side': 'la.side', 'cf.chin': 'ua.pull', 'cf.maxpull': 'ua.pull', 'cf.push': 'ua.push', 'cf.max': 'ua.push' };
  Object.keys(SAME).forEach(function (k) { F[k] = F[SAME[k]]; });
  F['cc.jump'] = [F['la.fin'][0], F['la.fin'][1], ['Squat', 'Jump']];

  var api = {
    has: function (id) { return !!F[id]; },
    pair: function (id) {
      var f = F[id]; if (!f) return '';
      var lab = f[2] || ['Start', 'Finish'];
      return '<div class="figs"><figure>' + draw(f[0]) + '<figcaption><b>1</b> ' + lab[0] + '</figcaption></figure><figure>' + draw(f[1]) + '<figcaption><b>2</b> ' + lab[1] + '</figcaption></figure></div>';
    },
    ids: function () { return Object.keys(F); }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PsyFigs = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
