# Phase 01 Flight Lab

Use Node 24 LTS, npm and a desktop browser with WebGL 2. Run `npm ci`, then `npm run dev`.
Adjust **Yön** (heading), **Açı** (pitch) and **Güç** (power). Click **Fırlat** or press Enter.

- W lowers the nose, S pulls up. Use short taps to trade speed for height. The Turkish stall warning uses the same absolute angle of attack as the lift curve. Above +15°, press W to lower the nose. Below −15°, press S to raise it. Release to trim when the warning clears.
- A and D bank left and right. Release to level. Esc pauses or resumes. R returns to launch with the same settings.
- Try the default launch without input. The gold streaks mark rising air 24 m ahead. Watch vertical speed and height, then try banking back into the column.

## Implementation and tuning

- `src/sim` owns pure SI math, flight and seed-based wind. North is +Z, east +X, up +Y. Heading increases clockwise from north. Body-to-world quaternion (x,y,z,w) uses active Y(heading) X(−pitch) Z(−bank) rotations. Positive bank lowers the right wing. The renderer reflects Z for Three.js.
- `src/config/flight.ts` centralizes the fixed tick, launch limits, aerodynamic coefficients, angular gains and limits, keyboard sensitivity, wind and thermal settings.
- Start at 35 m. Power 0–100% maps linearly to 4–16 m/s, with pitch −15° to 45°. The 5 g, 0.025 m² wing uses air density 1.225 kg/m³ and gravity 9.81 m/s². A cubic lift curve starts at 4/rad and flattens at CL 1 at 15°. Post-stall lift halves after another 14°. CD starts at 0.07 with 0.12 CL² induced drag and up to 0.95 additional stall drag.
- Damped, acceleration-limited angular controls approximate pilot stabilization. Pitch targets −9° ±42°. Keyboard bank uses 53% of the 55° command limit for about 103°/s in a sustained still-air turn. Coordinated yaw uses bank and airspeed with sideslip correction and a 2.6 rad/s cap. No thrust or direct velocity steering.
- Seed 42 supplies a sinusoidal crosswind up to 0.16 m/s, a 0.55 m/s flow toward +Z and a Gaussian updraft peaking at 2.1 m/s with a 6 m scale radius. The updraft retains full strength up to `thermal.fadeStart` (30 m), then tapers with a cubic smoothstep to zero at `thermal.ceiling` (50 m). The slope is zero at both ends. Centerline wind at 40 m is 1.05 m/s. Horizontal wind is independent of altitude. The wind readout gives horizontal speed and direction of travel. The thermal indicator reports vertical wind separately.
- `src/game` owns semi-implicit 120 Hz ticks, up to 12 per frame, pause, telemetry and the first ground crossing. Long frames discard excess time. Range is horizontal displacement from the X/Z origin captured on each launch or reset. It excludes altitude and does not accumulate path length. The final display retains impact velocity.
- `src/input.ts`, `src/main.ts`, `index.html` and `src/style.css` handle keyboard and Turkish UI. `src/render` reads interpolated poses with a 0.1 s orbit time constant. Reduced motion removes orbit lag and thermal animation.
- The SVG mark, paper geometry, motifs, sky and field are original procedural work for this repository. No third-party reference artwork or textures were used. The repository's existing license status applies.

## Verification

On Linux with Node 24.22.3 and Chromium 156 using software WebGL, the following checks passed locally after the PR #2 refinements.

| Command | Result |
| --- | --- |
| npm ci | Clean lockfile install |
| npm run typecheck | Strict TypeScript passed |
| npm run lint | Oxlint passed with warnings denied |
| npm test | 20 Vitest checks in two files |
| npm run build | Vite relative-base build passed. JS 507.05 kB, 129.01 kB gzip. Vite flagged the 500 kB chunk threshold. |
| CHROMIUM_PATH=/usr/bin/chromium npm run smoke | One Playwright test passed against the production build |

For managed Playwright Chromium use `npx playwright install chromium` followed by `npm run smoke`. The smoke test writes launch and flight screenshots under `test-results/`.

| Gate | Evidence |
| --- | --- |
| F01–F02 | Launch vector and reset, gravity-only fall within 0.041 m at 1 s, lift perpendicularity, opposing drag, co-moving air |
| F03 | 1,200 identical input ticks at 30, 60 and 120 render FPS within 0.000001 m |
| F04 | Signed warnings tested at and on either side of both stall thresholds, pull-up stall, nose-down recovery and still-air energy checks including changing controls. Allowed positive change in translational kinetic plus gravitational energy is 1e−10 J per tick for roundoff. |
| F05 | At 0° heading, 5° pitch, 55% power and hands off, measured range was 99.40 m with 1 m/s headwind, 150.42 m in calm air and 201.47 m with 1 m/s tailwind. Seed 42 climbed from 32.53 m at 4 s to 35.01 m at 8 s, a gain of 2.49 m using unrounded values. The original >2 m criterion is unchanged. |
| F06–F07 | Keyboard sensitivity, angular acceleration limits, trim, pause timing, orbit smoothing, telemetry units and displacement after a nonzero launch and reset tested. Chromium exercised launch, stall, recovery, blur with W held, pause, resume and reset. Launch and flight captures reviewed. |
| T01 | All commands above passed locally. |

These are simulation baselines. The field uses flat swept ground contact, decorative distant terrain and a single stationary thermal. The vertical taper is a tuning approximation. Chromium exercised positive stall recovery. Negative stall guidance was verified in unit tests. No landing classification or full rigid-body torque model. Desktop automation cannot establish subjective flight feel or mobile performance. Owner playtest should assess bank sensitivity, stall cue and chase framing before approving Phase 02 core gameplay.
