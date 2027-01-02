# Reels: rules for every new video

This code is for one Instagram page: everyday tech, explained simply. The what-if reels in `reels/` are samples of what the engine can do, not part of the page.

| | This page |
|---|---|
| Look | A bright miniature world on a wooden table, lit by one big window |
| Voice | Friendly and playful, at an unhurried pace |
| Formula | The subject decides. A question, a journey inside and a surprising fact is one good shape |
| Language | English |
| Accent colour | Orange `#f2681c`, for the one thing to look at; `#c2410c` for key caption words. Both are in `src/stage/look.js` |

The samples are dark and use ember orange (#ff8240). Don't carry either into a tech reel. That old orange is set in `src/stage/stage.js` (captions), `src/stage/kit.js`, `src/stage/city3d.js` and `src/stage/index.html`.

The bright studio set is `src/stage/studio3d.js`. Reuse it, with `reels/torn-qr` as the example.

The owner approved the page's look, storytelling guidelines and production spec on 2 January 2027. The full version is the [style and specs document](https://claude.ai/artifact/KzgHCaMCaJK9iTapuLx3dJ).

## Three approvals, then video

Never render a new reel as video until the owner has said yes to all three:

1. **Concept**: format, opening picture, question, surprising fact with its source, and cost size.
2. **Script, storyboard and spec sheet**, in one document.
3. **Stills of every main shot**, plus a voice sample when a mood or pace is new. Silent Toy has a sound list instead.

## The five formats

Backdrop colours are `ROOMS` in `src/stage/look.js`. The moves and lengths are habits, not limits.

| Format | `ROOMS` | Usual move | Narrator | Length |
|---|---|---|---|---|
| Polite Lies | `lies` | Walk behind the screen | A friend whispering gossip | 30 to 45 s |
| The Day It Broke | `broke` | One gauge, a cause that turns out tiny | Calm, tense, amazed | 45 to 70 s |
| The Worst Way to Build It | `worst` | The bad plan collapses, then one small fix | Completely serious | 35 to 50 s |
| Spot the Difference | `versus`, `versusRight` | Two sides match, until one doesn't | Quick and teasing | 25 to 40 s |
| Silent Toy | `toy` | One object, one loop | None; up to three short lines or one number | 10 to 15 s |

`peg()` makes the crew: wooden peg people with no faces. One wears orange, and that is the one to follow. `reels/style-frames` holds the approved test picture of each room.

## The five visual must-haves

The owner wants all five of these, properly matched, in every video:

1. **Procedural noise**: no flat colours on large surfaces.
2. **Normal + roughness**: every material has both. Use `std()` or `surface()` from `src/stage/cinema.js`, never a bare `MeshStandardMaterial`.
3. **HDR sky + shadows**: light comes from the generated HDR sky. Change its `mood` to suit the story. Main objects cast and receive shadows.
4. **Volumetric light + particles**: add every visible light to the haze (`cars3d`, `extraLamps`), so beams match their source.
5. **Filmic grade + motion blur**: always render through `world.draw`. Give fast shots `blur: 2`.

New reels use the 3D engine (`world()` and `frame`). Copy `reels/torn-qr` as the starting point.

## Style

- 1080 x 1920. The concept decides the length. Narration, where there is any, has a mood on every line.
- New reels export `theme` from `src/stage/look.js`. It centres captions at y 1150. All text stays inside `CLEAR` (y 270 to 1250, x 65 to 1015), because Instagram covers the rest. Keep the subject above the captions. `torn-qr` and `cab-match` still use the old position, y 1325.
- Use `counter()` or `gauge()` for the number that changes.
- For a Silent Toy, copy `reels/two-dials`: `"loop"` in `story.json` gives a voiceless, seamless loop.
- Check every fact before writing the script. Put estimates and sources in the README.
- Show danger, never injured people.
- Never present made-up visuals as real footage or evidence.

## Before a full render

1. `npm run stills <reel>` and look at each shot at full size.
2. `npm run clip <reel> <from> <to>` on the fastest shot to check motion.
3. `npm run render <reel>`.

## The watch-again loop

The owner wants every reel to be hard to stop watching. Build it from real curiosity and real payoffs. Truth and safety are fixed. The steps below are the usual way, and a reel can skip one when its subject has a better way to be told, if its spec says why:

1. **0 to 1 s: start inside the action.** The first frame already shows something impossible. No slow intro.
2. **By 2 s: one clear question** the viewer needs answered.
3. **Every 2 to 3 s: a reward.** A new shot, number, surprise or sound hit. Never two similar shots in a row.
4. **Always show progress.** A countdown, height or distance that keeps climbing.
5. **Hold back the best part.** Hint at it early, show it in the last third.
6. **Go quiet before the biggest moment**, then hit hard.
7. **End where it began.** The last frame and sound flow into the first, so the replay feels seamless.
8. **One line worth sending to a friend.** True, surprising and easy to repeat.

Never promise something the reel does not show, and never use rapid full-screen flashing (more than three flashes a second can trigger seizures).
