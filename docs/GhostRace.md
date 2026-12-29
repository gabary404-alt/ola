# Ghost Duel · Race your reps

Choose an unweighted rep exercise on the body map, then **Race your reps** on the You vs You card. This also lives in **Ghost duel → Faster finish → Tap each rep**. Use **Timer only** when your hands are busy, or have a partner tap. The last tap stops the clock. **Undo last rep** corrects an accidental tap before saving. Only **Save as next rival** replaces the target. For a rematch choose the same exercise and rep count.

A tap is a self-reported finish for a rep. OLA has no camera or GPS running here. Blue follows your taps and red follows the saved cumulative times. A translucent figure at the finish marks an empty lane. When there's only a previous total, the marker stands at the finish and no red rep count is fabricated. A replay compresses both timelines to one shared 2.4–6.5 second window and stops. **Rep times** gives the real elapsed time and gap at each rep, including with reduced motion. The opening duel film still ends on the hand-lock.

Race records stay in this browser under the existing account, exercise, load and target key. These practice races do not add workout entries, change streaks or sync to Supabase. Clearing site data removes them. Older time-only records still work. Damaged splits are discarded without losing a valid total. Replacing a recorded race with a timer-only finish saves a total only.

## Focused audit

Baseline `c4af455` · local production build in an isolated Chrome guest profile, with synthetic records. All 27 baseline automated checks passed. Four findings from a separate read-only review and browser reproduction led to these changes.

| Severity | Baseline in src/Club.tsx | Reproduce and observe | Expected behavior and fix |
| --- | --- | --- | --- |
| Medium | 300–304, 380–396 | Move the test clock backward between Start timer and Finish timer. A negative result of −1,105 ms could be saved. | Measure elapsed time with the monotonic browser clock. Keep wall time only for the date. |
| Medium | 293–299, 401–407 | Start the same 1 km trial in two tabs. Save 1,820 ms in one. An older trial silently replaced it with 2,250 ms. | Compare the original record before committing, inside a Web Lock where supported. Leave a changed rival alone and offer reset. |
| Medium | 293–299, 363–373 | Store an empty JSON object for a 1 km rival. The race displayed NaN and Invalid Date. | Accept only positive whole milliseconds and a valid date. Let the user time a new first round. |
| Low | 311, 371 | Compare 1,010 ms with 1,030 ms. Both displayed 1.0 s with a 0.0 s win. | Derive the verdict from the same rounded tenths used by both clocks. Show Matched. |

The audit covered normal paths, bad input, storage and clock failures, then repeated the cases with alternate accounts, distances, limits and equal-time controls. No additional issue was reproduced in the last pass.

## Repeat the checks

- `npm test` exercises the scoring rules, clock, split validation, replay boundaries and existing application logic.
- `npm run build` then `npm run test:race` runs the race in a disposable Chrome profile on loopback with external requests blocked. It uses synthetic input and checks results, permission failures and simultaneous edits.
- `npm run test:club` checks the existing duel film, timer-only modes, studio and other controls.
- `npm run stride` regenerates the transparent WebP from the same original athlete art as the film using installed Chrome. Production serves the finished sprite sheet. No media generation service is used at runtime.

Tests use simulated input and screens. Real touch hardware, device sleep, live account sync and a hosted release need separate verification. Browsers without Web Locks still compare the saved record, but two exactly simultaneous writes can race there. No database or infrastructure change is required.
