# OLA · You vs You

Build a workout by tapping a 3D body, train alongside a coach or your own avatar, then see the areas you worked light up in **Body replay**. Ghost remembers your actual sets so your next challenge is personal.

[Watch a 20-second example highlight with music](docs/OLA-Example.mp4)

![OLA’s interactive map showing the chest region, the Ghost companion and movement choices](docs/body-map.png)

## Coach studio and Ghost duel

Open **Coach studio** on the body map to fit your coach, change the surroundings and preview a movement before saving. Kai starts in Midnight. Switch to Drift for a black tee and gathered trousers. Choose Piano for a gentle original arpeggio. The trainer appears in live exercise guides. Small library thumbnails show the base outfits.

Use **Hear coach** in a workout to play its instructions with your browser’s voice. Voice availability varies by device. **Ghost duel** plays the [five-second rooftop film](public/glance.mp4) once and holds the clash until you replay it. Select **Play with sound** or **Replay with sound** to hear the stereo mix. Use the full-screen button for a presentation. With reduced motion enabled the supplied reference still replaces the video. [Meeting walkthrough](docs/Meeting.md) · [Training sources](docs/Training.md) · [Environment production](docs/Scenes.md). Use the moon button for dark mode. Echo is the default coach style. Tap a landscape in Coach studio to change the training space and the speaker to hear the location. Choose Save coach to use that space for workouts. Select Human in Coach studio to customize hair and skin.

**Ghost duel** compares sets with your previous workout. For untimed, unweighted rep exercises, Faster finish tracks your time for a fixed number of reps. **Run pace** calculates minutes per kilometre for a known distance you enter. It does not use GPS. Save a finish to set the next benchmark. **Stability** opens an editable three-stop route. Finish or cancel an existing route before starting another.

**Photos** stores resized check-ins in IndexedDB for the current browser profile and OLA user. The first and latest photos appear alongside a designed Future me. Delete photos individually here. Anyone using the same guest profile can see its album. Photos and timed benchmarks stay on this device, even with cloud login. Clearing site data removes them. Use the same address and browser for these features.

[Launch graphics, captions and video ideas](brand/launch.md) · Rebuild with `npm run brand`. Test the production build with `npm run test:club` in Chrome.

The previous prototype used training space photos under the [Unsplash license](https://unsplash.com/license) · [mountains](https://images.unsplash.com/photo-1470770841072-f978cf4d019e) · [snow](https://images.unsplash.com/photo-1464822759023-fed622ff2c3b) · [rain](https://images.unsplash.com/photo-1441974231531-c6227db76b6e) · [space](https://images.unsplash.com/photo-1475274047050-1d0c0975c63e).

## Start here

For a local production preview on Windows with Node.js 24 installed, double-click **Preview OLA.cmd** and keep its window open. It opens [the preview](http://127.0.0.1:4173/). The development address below uses separate browser storage.

Install Node.js 24 with npm. On Windows, double-click **Open OLA.cmd**. The launcher installs locked dependencies on first use, then opens [OLA](http://127.0.0.1:5173/). Keep its terminal open while you train. On other systems, or to work from the command line, use the following commands.

```sh
git clone https://github.com/gabary404-alt/ola.git
cd ola
npm ci
npm run dev
```

The app opens in guest mode with no account or keys required. To inspect the production web app, run `npm run build`, then `npm run preview`. Its first online visit caches the app for offline guest use. Use HTTPS or the local loopback origin for installation, video creation and offline support. A local address works on the computer running the server. A phone needs its own accessible secure site.

## Take a tour

1. **Body map** has 33 selectable training areas, including neck mobility, upper and lower traps, rotator cuff, mid back, lats and lower back. Drag to turn or tilt. Pinch or scroll to zoom. Shift-drag to pan, or use the hand button after zooming. Arrow keys rotate, Shift with arrows pans, plus and minus zoom, and Home resets. **All areas** also accepts search terms such as “rhomboids.”
2. **Edit avatar** lets you design Me and Future me, preview an outfit, and compare the two. Shapes are personal styling choices. The app makes no body scan or fitness prediction.
3. **Plan route** links up to five areas. Choose the exercise at each stop, reorder it, or try Ghost picks. Save one stop at a time. A paused route lives in the current tab across reloads. Completed stops stay in History after you close the tab.
4. **Start workout** opens one of 55 movement guides. Switch between Kai or Nova in your profile. In the player, choose the coach, My avatar or Future me. Rotate, scrub, slow down, highlight the target, or see a movement path. Follow along provides a countdown for repetition exercises. Always confirm the count you actually did.
5. **Progress** compares your best single set at the same load against your first round, latest round and chosen goal. A dumbbell weight is kilograms per hand. Finish saves the current positive count and up to 50 sets in all. Timed movements use seconds. A mobility round has no score. Training weeks start Monday in local time.
6. **Replay** shows up to 30 recent rounds or the route you just finished. Press Play, turn on the optional sound or select a light. **Highlight** saves a portrait PNG or makes a four-second video per round, up to five rounds ending at your selection. Music and scores are optional. Video format depends on the browser’s encoders. Try a current desktop Chrome build if video is unavailable. The clearly labeled first-visit example never enters your log.

## Recovery and privacy

GitHub preserves the website source, lockfile, database bootstrap, model, artwork and tests. Personal training data, installed packages, local settings and generated exports stay outside version control.

- Guest history uses `ola-v1` in browser storage. Keep the same browser profile, host and port. Other people with that browser profile can see it. Clearing site data deletes it. A fresh clone cannot recover guest workouts.
- Optional Supabase accounts have separate histories. Sign-in does not upload existing guest history. Cloud data requires a connection. To restore an existing project, copy `.env.example` to `.env.local` and fill in the original project URL and **publishable client key**. Restart Vite or rebuild. Keep server secrets out of client code.
- Only for a new empty project, review and run [database/setup.sql](database/setup.sql). Enable email sign-in links, allow the precise app origin in Auth redirects and check owner access with two accounts and an anonymous client. Existing deployments should use migrations. Workout IDs rely on the stable exercise order in [training.ts](src/training.ts).
- These are training illustrations and self-reported results. Have a qualified trainer review the cues and motion before a broad fitness release. The map groups exercise targets and does not model every anatomical structure. Background references include [NHS inform neck movements](https://www.nhsinform.scot/illnesses-and-conditions/muscle-bone-and-joints/neck-and-back-problems-and-conditions/exercises-for-neck-problems), [Leeds wrist exercises](https://www.leedsth.nhs.uk/patients/resources/wrist-exercises/) and [ACE bird dog](https://www.acefitness.org/resources/everyone/exercise-library/14/bird-dog/).

## Verify changes

Run `npm test` for the training, motion, rendering, route and audio checks. Run `npm run build` before `npm run test:browser` and `npm run test:highlight`. Both browser suites use installed Chrome in a temporary profile. The second suite verifies download, playback and audio tracks with networking disabled. Screenshots and generated test clips stay under `.test/`. Use `npm run format:check` to verify formatting.

## Assets and credits

The website uses React, TypeScript, Vite, Three.js math and Supabase. The renderer animates a weighted adult mesh. Static mesh, rig weights and shape targets come from the [MakeHuman community assets](https://static.makehumancommunity.org/about/license.html) under CC0, pinned to [MPFB2 revision 2323214](https://github.com/makehumancommunity/mpfb2/tree/232321450cb8f1090efb30dd70465c6749dc94d6/src/mpfb/data). OLA supplies the poses, clothing patterns, motion paths, body-region masks, Ghost artwork and synthesized music. Rebuild the optional source asset with `node scripts/prepare-body.mjs --download` and the movement sheets with `npm run posters`. The ready-to-use assets are in this repository.

[Mediabunny](https://mediabunny.dev/guide/writing-media-files) assembles the local video. See [third-party notices](public/THIRD-PARTY-NOTICES.txt) for the media library, fonts, icons and application dependencies. Regenerate notices with `npm run notices` after dependency changes.

## Race your reps

Choose a bodyweight rep exercise, open **Race your reps**, and tap after each rep. Save once, then race the same target against your own rhythm. [Timing, privacy and verification notes](docs/GhostRace.md)
