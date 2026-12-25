# PsyFit

A phone-first web app for a daily calisthenics fat-loss plan: four home strength sessions, one weekly gym session that alternates lower and upper body, one zone 2 day and one rest day, run as a 12-week block with deloads in weeks 4, 8 and 12.

## What it does

- **Today**: the session for the day with sets, reps, reps in reserve and rest times already adjusted for the block week, the gym week (lower or upper) and your morning readiness. Log reps and load per set, pick the exercise variation from its progression ladder, run a rest timer, mark the session done.
- **Check-in**: weight, sleep, resting HR, steps, energy, mood, soreness, hunger, pain and a note. Sleep, resting HR and energy drive a push / adjust / back off call.
- **Plan**: the 12-week block, this week's days, daily targets, the readiness rules and the ladders.
- **Guide**: for every exercise, a looping animation of the movement (start to finish) beside a front-and-back muscle map with primary muscles in red and secondary in blue. The same pair opens inside each exercise on the Today screen. Figures and maps are original schematic drawings.
- **Body**: weigh-ins and waist, the 7-day average, change against last week and a 12-week chart.
- **Review**: weekly numbers and the plan's adjustment rules applied to your log, plus a summary to copy into a chat with Claude.
- **Setup**: gym day, which gym week you are in, program week, step target, backup and restore.

## Programs

- **12-week plan** (default): pull-up bar at home plus one gym day.
- **28-day bodyweight challenge**: an original bodyweight program (pull-up bar only) with five short sessions a week and its own calendar. Switch in Setup.
- **Full-Body Blueprint**: a single dumbbell session you can swap into any day.

## Run it

No build step. Serve the folder and open it:

```
python3 -m http.server 8000
```

To put it on your phone, turn on GitHub Pages for this repository (Settings → Pages → deploy from the `main` branch, root folder), open the Pages address in Chrome on Android and choose **Add to Home screen**. It then opens full screen and works offline.

Data is kept in the browser on that device (`localStorage`, key `psyfit.v1`). Use Setup → Copy backup to keep a copy. When the same files are published as a Claude artifact, the data also syncs to the artifact's database.

## Tests

```
node tests/plan.test.js
```

## Layout

| File | Purpose |
|---|---|
| `js/plan.js` | The program as data and the pure rules: schedule, set adjustments, readiness, progression, weekly review. No DOM. |
| `js/figs.js` | Poses, animation, target muscles and the muscle map for each exercise. |
| `js/store.js` | State, local save, optional cloud sync, backup and restore. |
| `js/app.js` | The five views and their events. |
| `css/app.css` | Styles, light and dark. |
| `sw.js`, `manifest.webmanifest`, `icons/` | Install and offline support. |

## Android version (planned)

A web page cannot read Health Connect or Samsung Health, so watch data is typed into the check-in for now. The seam for a native wrapper is already there: if the page finds `window.PsyFitNative.getDaily(date)`, it calls it and prefills any empty check-in fields from the result:

```js
{ steps: 9120, sleepH: 7.4, rhr: 54, weight: 82.1 }
```

The intended route is a small Android shell (Capacitor or a WebView activity) that requests Health Connect read permissions for steps, sleep, resting heart rate and weight and exposes that one method.

## Note

The plan and its rules are general fitness information, not medical or dietary advice.
