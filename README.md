# Tech reels

Instagram reels that explain everyday tech, made entirely by code: pictures, voice, sound and captions. 1080 x 1920, 30 fps.

## Set up once

You need [Node.js 20+](https://nodejs.org), Google Chrome and ffmpeg (`brew install ffmpeg`, `winget install ffmpeg` or `sudo apt install ffmpeg`).

```
npm install
npm run setup
```

Setup downloads the narrator's voice (about 320 MB). After that everything runs offline and costs nothing per video.

## Make a reel

```
npm run new sun-goes-out       # start from the template
npm run voice sun-goes-out     # record the voice and sound after editing story.json or sound.js
npm run preview sun-goes-out   # watch it in the browser with a scrub bar
npm run stills sun-goes-out    # save one picture per line
npm run clip sun-goes-out 4 7  # render only seconds 4 to 7, to check motion
npm run render sun-goes-out    # write build/sun-goes-out/sun-goes-out.mp4
```

Each reel is a folder in `reels/`:

| File | What it holds |
|---|---|
| `story.json` | The script: what is said, the mood of each line and the pause after it |
| `scene.js` | What is on screen during each line |
| `sound.js` | Booms, risers, drones, waves and heartbeats |

Pictures and sound take their timing from the recorded voice, so changing the script moves everything with it.

## What you reuse, and what changes each time

| Already built, shared by every reel | New for each reel |
|---|---|
| Voice, moods and captions | The script in `story.json` |
| Sound effects and mixing | Which sounds play, and when |
| 3D city, cars, people, lamps, dust and sea | Camera moves and what happens in the scene |
| Preview, rendering and export | Any object the city does not have yet |

Two ways to draw a scene, and one reel can use both:

- **3D scene:** export `world()` and give a shot a `frame`. Start from `reels/gravity-off`. The city is in `src/stage/city3d.js`.
- **Flat or space scene:** give a shot a `shader`. Start from `reels/moon-vanished`.
- **Bright studio:** start from `reels/torn-qr`. The set, phone and glass vault are in `src/stage/studio3d.js`. A reel can export `theme` to change caption and accent colours.
- `reels/video-types` has short examples of six different styles.

## Direct the voice

Give every line a `mood`: `neutral`, `hush`, `shock`, `dread`, `tense`, `sad`, `alarm` or `awe`.

- `*word*` turns a caption word orange.
- `...` slows the narrator down. `!` makes her push the line.
- `"after": 0.8` holds the silence after a line.
- Adjust one line with `"voice": { "pitch": 2, "speed": 1.1, "whisper": 0.3 }`.

The moods are defined at the top of `src/voice.js`.

## The house look

Every 3D reel gets these five things from `src/stage/cinema.js`. They are on by default.

| Standard | How it works here |
|---|---|
| Procedural noise | Asphalt, brick, paving, cloth, paint, clouds, haze and waves are all made from noise |
| Normal + roughness | Every material has both maps. Use `std()` for simple objects and `surface()` for a custom one |
| HDR sky + shadows | One generated HDR sky fills the background and lights the scene. The Moon casts real shadows |
| Volumetric light + particles | Lamps, headlights and moonlight are marched through drifting haze, with 1,500 dust motes |
| Filmic grade + motion blur | ACES tone curve, teal and amber split, grain, and several instants averaged into every frame |

Reels drawn only with a `shader` get noise, grain and motion blur, but not real materials, shadows or volumetric light. Use the 3D scene for anything new.

## Render faster

Full quality is heavy. A laptop with a graphics card is much faster than one without.

- `BLUR=3` halves the work for a draft. The default is 6.
- `WORKERS=4 npm run render moon-vanished` draws several parts at once. The default is half your processor cores, up to 4.

## Credits

- Voice: [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), run with [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx)
- Earth maps: NASA Blue Marble and night lights, as packaged by [three-globe](https://github.com/vasturiano/three-globe)
- Moon map: the planet textures in [three.js](https://github.com/mrdoob/three.js)
- Font: Archivo (SIL Open Font License, see `assets/archivo-LICENSE.txt`)

## Sources for moon-vanished

- Darkness and tides: [AIP Inside Science](https://www.aip.org/inside-science/what-would-happen-if-there-were-no-moon)
- Earth's tilt: [Space.com on the 2011 simulations](https://www.space.com/12574-moonless-earth-life-habitable-alien-planets.html). The often-repeated 85 degree swing is disputed, so the reel shows a change of about 10 degrees.

## Science notes for gravity-off

The reel assumes gravity lets go of everything on the surface while the planet itself holds together. If the whole Earth lost gravity, the ground would swell outwards and keep pushing people up, so at first they would barely notice ([Fox Weather, quoting a planetary physicist](https://www.foxweather.com/earth-space/world-zero-without-gravity-disappear-apocalypse)).

Our own estimates, for 10 seconds:

- Standing still at the equator, the Earth's spin carries you away at 0.034 m/s2, so you rise 0.5 x 0.034 x 10^2 = 1.7 m. It is a little less in India.
- Jumping at 2.4 m/s, you keep that speed: 24 m, plus the 1.7 m above, is about 26 m, or eight floors of 3.2 m.
- A car squashes its springs by roughly 15 cm. They let go and throw it up at about 1 m/s.

## Sources for torn-qr

- Error correction restores dirty or damaged codes: [DENSO WAVE](https://www.qrcode.com/en/about/error_correction.html), which invented the QR code. It says the 15% level is chosen most often.
- Four strength levels, 7, 15, 25 and 30%: [Keyence](https://www.keyence.com/ss/products/auto_id/barcode_lecture/basic_2d/qr/). The 30% counts the code's data, not the visible area.
- The three big squares only help a reader find the code, and losing one can stop it working: [Make Tech Easier](https://maketecheasier.com/how-qr-codes-survive-damage/).
- A shop QR holds the payee's address: [UPI linking specification](https://www.labnol.org/files/linking.pdf). The PIN is encrypted on the phone: [UPI Common Library](https://razorpay.com/docs/build/browser/assets/images/upi-common-library-spec-android-17.pdf). Debit first, then credit: [Setu](https://blog.setu.co/upi-102-the-transaction-cycle).

`reels/torn-qr/qr.json` is a real code (strongest level) for a made-up address. Its `words` table says which piece of data each square belongs to; pieces 60 and up are the spare ones, which light up in the reel. The torn and punched shapes lose 12, 19 and 30% of the data, and each was read back correctly with the jsQR decoder as a flat picture.

## Sources for cab-match

- Uber built its hexagon map, H3, for pricing and dispatch: [Uber on H3](https://www.uber.com/us/en/blog/h3/). Hexagons alone can't cover a globe, so the map has exactly 12 pentagons, centred in the ocean: [H3 documentation](https://h3geo.org/docs/core-library/overview).
- "Closest doesn't always mean quickest": [Uber on matching](https://www.uber.com/gb/en/marketplace/matching/).
- Made up for the picture: 2,000 cars, six near you, the minutes, the city and the app. The matching steps are simplified, because Uber does not publish them all.

`reels/cab-match/cells.json` is the real H3 grid at resolution 1 (842 cells, 12 of them pentagons), exported with the `h3-js` package. The pentagons' centres are in the ocean, but at this size some tiles reach over a coast.

## Voiceless loops

Give `story.json` a `"loop"` length in seconds instead of spoken lines, as in `reels/two-dials`. Each line has the words to `show`, when they come (`at`) and when they go (`until`). `*stars*` mark key words and `/` starts a new row. In a loop, haze and dust drift out and back, sound that runs past the end wraps round to the start, and loudness uses one fixed gain, so the join can't be seen or heard. Motion has to meet itself: write it as a function of time that repeats, as `reels/two-dials/motion.js` does.

## Sources for two-dials

- Codes come from a shared secret and the time, usually in 30-second steps: [RFC 6238](https://www.rfc-editor.org/rfc/rfc6238). The codes shown, 081804 and 050471, are the last six digits of two neighbouring test values printed there.
- Simplified: the pegs run down faster than real seconds, and "never talk" is about making the codes. The secret is shared once, at setup.

`reels/silent-toys` holds storyboard pictures for other toys, not a finished reel.
