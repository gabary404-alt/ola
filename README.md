# OLA · You vs You

This is the first local web edition. Use Node 24 and run `npm ci` in a fresh checkout. Run `npm run dev` for development or use **Open OLA.cmd** on Windows. The launcher uses the local address http://127.0.0.1:5173. Use the same browser and address to see previous guest workouts.

## Try a round

1. Tap a body region or rotate the figure. Front and Back restore the straight views. Each region has at least one bodyweight movement.
2. Select a movement, then start. Enter your result, or start the timer for a timed hold. Add set commits the current number to the pending workout. Finish workout includes the current result if it is positive.
3. Return to the same movement and load to see Ghost's previous sets. Review the best single set for each load in Progress. A training week begins on Monday in local time.
4. Open your profile to change your name, weekly goal, availability of dumbbells and completion sound.

Each workout covers one movement with up to 50 sets. Dumbbell weights are kilograms per dumbbell. Records are self-reported. The original 3D figure and exercise animations are simplified illustrations. Have a qualified trainer review the movement cues and animation before public fitness use.

## Storage

Guest mode stores the profile and log in this browser under `ola-v1`. Anyone with access to this browser profile can see the log. Clearing site data removes it. History supports deleting individual workouts. The cached production app supports offline guest use after first load.

Optional cloud mode requires a dedicated Supabase project. Inspect it before using the bootstrap SQL in `database/setup.sql`. Verify access controls with two test users and anonymous access. Enable email links and allow the precise development and production origins in the authentication redirect URLs. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in .env.local, then restart Vite or rebuild. Only use a publishable client key. Cloud accounts keep separate logs and require a connection. Guest workouts stay local after sign-in. Keep the exercise ordering in src/training.ts stable because saved records reference the numeric exercise index.

## Checks

- `npm test` runs the scoring, date boundary, validation and exercise coverage checks.
- `npm run build` type-checks and builds the installable app in dist.
- `node tests/browser.mjs` serves the production build temporarily and checks the guest flow using an isolated Chrome session. Screenshots go in .test.
- `npm run preview` serves the build for manual inspection. Guest data is separate on different ports.

The build uses a patched glob override for Workbox. Recheck the build and service worker when updating that dependency.
