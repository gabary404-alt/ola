# Ghost Duel · Rooftop

[Play the film](../public/glance.mp4) or [open the hand lock](../public/glance.jpg). The home banner and the player’s held frame use the same hand lock. The film plays once per opening and waits for a deliberate replay. The supplied blue and rose artwork remains the reduced motion and unavailable video fallback.

The two rivals share a single illustrated body design. The goal is recognition before competition. The red athlete shifts his weight before blue answers. Their feet land at different times, but they meet together. Neither strikes the other.

| Time | Action | Sound |
| --- | --- | --- |
| 0–2.4 s | The rivals watch each other and widen their stance. | Breaths cross the stereo field, then two shoes hit wet concrete. |
| 2.4–3.8 s | They gather low and drive toward one another. The lens follows the acceleration. | The approach cuts to silence for the last 230 ms. |
| 3.8–4.04 s | The hands lock at two heights. Water sprays from their shoulders. | A short crack and a descending bass hit return in staggered echoes. |
| 4.04–5 s | Frame 194 holds as the spray clears both faces. The final pose stays on screen after playback ends. | The echo and rain fade to silence. |

## Render and check

Use Node, the locked dependencies and Chrome with H.264 and AAC encoding available.

- `npm run duel -- --proof` makes a ten-frame contact sheet under `.test`.
- `npm run duel -- --draft` writes an 864 × 432 motion proof with sound to `.test/wet.mp4`.
- `npm run duel` rebuilds the 1600 × 800 film at 48 frames per second, its stereo 48 kHz soundtrack and the poster.
- `npm run build` then `npm run test:club` checks the hand lock, automatic stop, replay, sound controls and reduced motion.

The renderer uses the Rain location from [the scene library](Scenes.md). The poses and camera are in `scripts/choreography.mjs`, the contour drawings in `ink.mjs`, the grip in `lock.mjs`, and the stage, water, compositing and encoder in `downpour.mjs`. The stereo sound comes from oscillators, noise filters and envelopes in `foley.mjs`. The render needs no recording or reference video on disk.
