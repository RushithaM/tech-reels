# Reels: rules for every new video

This code is for one Instagram page: everyday tech, explained simply. The what-if reels in `reels/` are samples of what the engine can do, not part of the page.

| | This page |
|---|---|
| Look | Clean, bright, 3D objects that open up |
| Voice | Friendly and quick |
| Formula | Question, journey inside, surprising fact |
| Language | English |
| Accent colour | Not chosen yet. `torn-qr` uses a provisional orange, set once as `ACCENT` in its `scene.js` |

The samples are dark and use ember orange (#ff8240). Don't carry either into a tech reel. Until the owner picks an accent, ask. The orange is set in `src/stage/stage.js` (captions), `src/stage/kit.js`, `src/stage/city3d.js` and `src/stage/index.html`.

The bright studio set is `src/stage/studio3d.js`. Reuse it, with `reels/torn-qr` as the example.

Get the owner's approval on the topic, script, voice and still pictures before building a full reel.

The owner wants all five of these, properly matched, in every video:

1. **Procedural noise**: no flat colours on large surfaces.
2. **Normal + roughness**: every material has both. Use `std()` or `surface()` from `src/stage/cinema.js`, never a bare `MeshStandardMaterial`.
3. **HDR sky + shadows**: light comes from the generated HDR sky. Change its `mood` to suit the story. Main objects cast and receive shadows.
4. **Volumetric light + particles**: add every visible light to the haze (`cars3d`, `extraLamps`), so beams match their source.
5. **Filmic grade + motion blur**: always render through `world.draw`. Give fast shots `blur: 2`.

New reels use the 3D engine (`world()` and `frame`). Copy `reels/torn-qr` as the starting point.

## Style

- About 30 seconds, 1080 x 1920. Narration with a mood on every line.
- Captions stay around y 1325, clear of Instagram's buttons. Keep the subject above them.
- Check every fact before writing the script. Put estimates and sources in the README.
- Show danger, never injured people.
- Never present made-up visuals as real footage or evidence.

## Before a full render

1. `npm run stills <reel>` and look at each shot at full size.
2. `npm run clip <reel> <from> <to>` on the fastest shot to check motion.
3. `npm run render <reel>`.

## The watch-again loop

The owner wants every reel to be hard to stop watching. Build it from real curiosity and real payoffs:

1. **0 to 1 s: start inside the action.** The first frame already shows something impossible. No slow intro.
2. **By 2 s: one clear question** the viewer needs answered.
3. **Every 2 to 3 s: a reward.** A new shot, number, surprise or sound hit. Never two similar shots in a row.
4. **Always show progress.** A countdown, height or distance that keeps climbing.
5. **Hold back the best part.** Hint at it early, show it in the last third.
6. **Go quiet before the biggest moment**, then hit hard.
7. **End where it began.** The last frame and sound flow into the first, so the replay feels seamless.
8. **One line worth sending to a friend.** True, surprising and easy to repeat.

Never promise something the reel does not show, and never use rapid full-screen flashing (more than three flashes a second can trigger seizures).
