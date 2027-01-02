# What If, the new style

Approved by Jarne on 29 Dec 2026: every What If Short is made this way from now on. Old episodes are not re-rendered.
Read this once, then open `ep56_gravity_v2.py` next to it: it is the pattern to copy.

## The files
| File | What it is |
|---|---|
| `episode.py` | everything every episode shares: voice timing, number read-out, camera, ending, stills, render, sound, captions, checks |
| `kit2.py` | drawing: light, depth, solid letters, the Explorer, small things (elephant, car, fish) |
| `worlds.py` | places: Moon, Earth, stars, city, street, sky, sea, people, objects |
| `worlds_frames.py` | the first key frames of three worlds, all used by now |
| `ep43`, `ep54`, `ep56`, `ep66`, `ep70`, `ep71`, `ep72`, `ep73` (`_v2.py`) | the pattern (all use `episode.py`) |
| `ep59_moon_v2.py`, `ep11_trench_v2.py` | older, carry their own machinery; look at them for space and deep-sea shots |

## Make an episode
`R=/home/user/ai-workflow/productions/whatif/run.sh` and work in `$WN` (default `/tmp/claude-0/wn`).

1. **Facts first.** `physics_<name>.py`: every number computed two independent ways, sources in the header, an `assert` that both agree. Episodes import the numbers from there; never type a number by hand in a drawing.
2. **Copy** `ep56_gravity_v2.py` to `ep<NN>_<name>_v2.py`. Set `NAME`, `LINES` (key, spoken text, extra pause after it), `N` (the number strings).
3. `$R ep.py say` (one line again: `say s2a`), then `$R ep.py plan`: aim for 42-55 s, never above 60.
4. One function per shot, `(c, t, T)`: canvas, seconds since the shot began, length of the shot. `shots()` gives the order. A new picture every 2-3.5 s.
5. `$R ep.py stills 0.1,1,2.5 out.jpg` for every shot (begin, middle, end), look at them, fix. This is where most of the time goes.
6. `$R ep.py render out.mp4` (about 11-20 min for 50 s, depending on the load; run it in the background). Only the sound again: `sound out.mp4`.
7. `$R ep.py check out.mp4` and the list below. Then `$R ep.py clean` removes the work files.

One render at a time on the machine, always `nice 15` (`run.sh` does it). Frames go straight to ffmpeg: never write loose PNGs. Need 1 GB free.

## "It never stops": the full 3D version (proof of 2 Jan 2027, waits for Jarne's yes)
One ordinary thing that no longer stops, in a real 3D world. Pattern: `ep75_snowball.py` + `physics_snowball.py` + `never3d/` (`scene.js` = the world and one builder per shot in metres, `render.cjs` = frames).
1. `$R ep75_snowball.py say`, then `times` (writes `times.json`, the length of every shot).
2. `node never3d/render.cjs $WN/snowball/times.json $WN/snowball/s stills hook:0.1,sea:2` and look; then three at once into `$WN/snowball/f`: `part 0/3`, `1/3`, `2/3` (about 5 minutes together, 0.6 s a frame each).
3. `stills`, `render`, `check`, `strip` as always: the episode only lays the letters over the frames.
Needs `npm ci` in `productions/games/snow-rally` (three.js) and `NODE_PATH=/opt/node-tools/node_modules` (Playwright).
Learned: a strong noise bump needs the normal matrix divided by its own length (else small balls look like gravel); very large ground planes hide near things in the log depth buffer, so draw them first without depth; put the Explorer in every size shot; keep the horizon at 75-80% of the height, the number in the sky.

## Setup (a fresh machine)
`pip install skia-python numpy soundfile kokoro-onnx`, `apt-get install -y libegl1 ffmpeg fonts-inter`.
Voice: `kokoro-v1.0.onnx` and `voices-v1.0.bin` (kokoro-onnx, release model-files-v1.0) in `/tmp/claude-0/tts/models/`.
Earth picture: `roadgem/frontend/node_modules/three-globe/example/img` (`npm ci` in roadgem/frontend).
Music: one royalty-free Mixkit track as `$WN/music.mp3` (see `music()` in `ep59_moon_stops.py`). Checks: `npm ci` in ai-workflow.

## The picture: always the same
- Solid Inter letters, one big number per picture on top (`num`, y 300-480) and one short line under it. Never two numbers at once.
- "WHAT IF ?" top left (automatic). Keep big text at y 300 or lower.
- The Explorer: coral suit, glass helmet, lamp. Always the same person, always reacting to what happens (look, hands, brows).
- Ending: `ending(c, t)` over the last picture of that world: "Which what if next?" and the red subscribe button. Spoken: "Which what if next? Subscribe for tomorrow's what if."
- Voice `am_michael`, speed 1.15. Sounds only "wind" and "hit" (`FX`): a hit under every reveal, wind under every big move. Nothing that beeps. Music under the voice. -14 LUFS, all done by `mix.py`.

## The world: always different
Never the same world twice in a row; look at the last upload and the queue. An episode may cut between two worlds.

| World | Colours | Camera | Pace |
|---|---|---|---|
| Space | near black, glowing orange, blue rim of the Earth | turns and pushes in; the body is bigger than the screen | cut every 2-3 s |
| Street | dusk red, storm green or clear morning, warm windows | low, looks up, shakes | fast, 1.5-2.5 s |
| Inside the body | red, pink, cream | flies forward through a tube | flowing, 3 s |
| Earth cut open | brown and pink layers, glowing yellow | sinks straight down | slow, to a blow |
| The deep | black blue, one lamp | goes down, light shrinks | slow, threatening |

Two street episodes close together get another time of day, another weather and another place.

### Ready to reuse in `worlds.py`
| Need | Use |
|---|---|
| City and street | `Street` (in perspective, `M` = 235 units is one metre, `Cam`), `facade`, `car_front`, `palm`, `skyline`, `esb`, `wtc`, `hard_shadow` |
| Sky, water, weather | `sky(gone)`, `sun(gone)`, `cloud_img` + `cloud`, `Sea(boil)`, `water`, `breaker`, `rain`, `puff_img`, `ashfall` |
| Land | `sand`, `parasol`, `balloon`, `bucket`, `crab`, `Camp` (lake, mountains, tent), `pine`, `tent`, `geyser`, `bison`, `mountain_tex` |
| Under the ground, volcano | `Under` (layers and magma, from molten to mostly solid), `Plume`, `bombs` |
| Inside the body | `Vessel` (flying through a tube), `cell`, `white_img`, `heart` |
| Space | `Saturn` (rings before and behind), `moon_tex`, `earth_tex`, `Stars` |
| People and things | `person` with `PEOPLE`, `dog`, `fishing_boat` |
| Still inside an episode file (copy or move) | `ep74`: `jup_tex`, `side` / `pit` (falling through clouds, four depths), `shock`, `probe`; `ep37`: `hanging` (a sea over the street), `water_cube`, `street(lvl)` (true water depth), `duck`; `ep43`: `sunball` (living Sun), `arch`, `tail`, `beach` with a growing Sun; `ep66`: `ant` (side) and `front` (head-on), `bridge` (Golden Gate, true scale), `Deck` (on the bridge, in perspective), `pour` (little ones build a shape) |

## The story
1. **Second 1 = the event at its worst**, already happening. No title, no calm start, no Explorer waving. The question is spoken over it.
2. Every 5-8 s it gets worse, or stranger. One idea per sentence, at most about 14 words.
3. End on one calculated surprise ("the twist"), then the ending.
4. Show it, do not chart it. No diagram shots: no small Moon above a small Earth, no arrows between two balls, no axis. Put the viewer next to it: size against a person, a tower, a car.
5. Assumptions: one line on screen of at least 46 px in the shot where it matters, and in the description. Not read out.

## Facts
- Two methods in the physics file, official sources (NASA, NIST, NOAA, USGS, IAU...), named in the note.
- The picture may not claim more than the number. If people rise 42 cm, nobody hangs above the roofs, unless that is calculated as well. What is only a drawing goes in the note as "drawing, not calculation".
- Say "about" when it is about. Round on screen the way the voice says it.

## Checks (all of them, on the finished mp4)
- [ ] Every number on screen and in the voice equals the output of the physics file
- [ ] First frame: the event is there and clear at 360 px wide
- [ ] Contact sheet, one frame per second: every picture different, no empty half, nothing cut off
- [ ] `strip out.mp4 <second> x.png` = 8 frames in a row, at every hit, landing, fast arm and cut (at least 8 places): no jumps, no loose parts, feet on the ground
- [ ] `check`: no freeze of 0.4 s; 1080x1920, at most 60 s; -14 LUFS (+-0.5), peak at most -1 dBTP, longest tone under 0.6 s
- [ ] Text: small lines at least 46 px, no reading matter below y 1536 or right of x 960 between y 900 and 1500, text never over the brand mark or a face
- [ ] Captions (`.srt`) equal the voice
- [ ] Somebody listens once: names, numbers, tone. If nobody could, say so in the note
- [ ] Description: exactly 3 hashtags, no link to RoamGem; no brand names or real people

Hand over per film: mp4, srt and a note (calculation, sources, assumptions, what is a drawing, the hook).

## Traps we fell into
- A picture stands still once the number has landed. Every shot keeps a slow drift: `cam2(c, t, amp, roll, 1.0 + .08 * t / T)`.
- `cam2` saves the canvas: end with `c.restore()`, draw text after it, or the text shakes too.
- Pale strip under a skyline: fill the ground dark from the foot of the layer to below the screen.
- Text over the Moon, a white cloud or foam disappears: move the number or put a darker sky behind it.
- A number that springs in is a moment wider than its end size: keep `fit` at 880 or less.
- A glow with a hard edge: it was clipped. Use a radial gradient scaled to the shape, not a clip.
- `skia.Point` cannot be indexed: use `xy()`.
- Voice: write numbers as words, read the odd ones aloud on paper first; `SPOKEN = {key: text}` in the episode gives the voice another spelling than the captions.
- "render" is finished when the log shows `file ... length`; `pic.mp4` alone has no sound.
- Textures (`moon_tex`, `earth_tex`, `skyline`) are slow: make them once in `ASSETS()`, never in a shot.
- Blur is the slowest thing there is: blurred big shapes per frame double the render time. Put them in a `picture()` in `ASSETS()`.

- The coral Explorer disappears against red or coral: give the background another tint or a rim of light.
- Things the Explorer holds are in the Explorer's own units, not in street units.
- A title of nine letters or more: size 150 or less, or its spring goes over the edge.
- Labels on a mountain or tower that will be flooded: draw them before the water.
- Keep moving bodies between x 40 and 1040; the camera drift eats the rest.
- Two things compared on screen are drawn at their true ratio, or the note says they are not.
- A syntax error during `say` leaves lines without a voice: run `say` again after fixing it.
- A record or model has a small print (a run-up on a slope, an even layer, "on paper"): say it in the film, not only in the note.
- Two weights on one see-saw say something about the same place: 70 kg and a bottle on Miranda would not balance. Show two scales, each in its own world.

## What to make next
Take the open one with the highest score whose world differs from the last upload; change its status here when the film is done.
Points (1-5 each: works in one second / would you tell a friend / danger or wonder / can be computed) are a judgement, not a measurement.
Every number still has to be computed.

### Remakes of old episodes that wait in the queue
The new film replaces the old one: the old one must come out of the queue. Facts: the old `physics_*.py`.

| Score | What if... | World | Status |
|---|---|---|---|
| 20 | the Moon stopped moving and fell to Earth? (ep59) | space + street | made 29 Dec |
| 20 | gravity switched off for five seconds? (ep56) | street, morning | made 29 Dec |
| 20 | all the air on Earth disappeared? (ep54) | beach + street, black sky at noon | made 29 Dec |
| 20 | Earth suddenly stopped moving around the Sun? (ep43) | space + beach | gemaakt 31 dec |
| 18 | all the water in the sky fell at once? (ep37) | street, storm | gemaakt 2 jan |
| 18 | you jumped off the tallest cliff in the Solar System? (ep45) | ice moon, Uranus in the sky | gemaakt 1 jan |
| 17 | you went skydiving on Mars? | another planet, red | open |
| 17 | you dropped a coin from the top of the Burj Khalifa? | street, height | open |
| 17 | all the water on Earth were gathered into one ball? | space | open |
| 17 | the oceans vanished and left only their salt? (ep64) | white salt plain by day | gemaakt 1 jan |
| 17 | every ant on Earth merged into one giant ant? (ep66) | bay with the red bridge, evening | gemaakt 31 dec |
| 17 | all the empty space in your body disappeared? | inside the body | open |

### New questions
| Score | What if... | World | Official source to start from | Status |
|---|---|---|---|---|
| 20 | Saturn took the Moon's place? (ep71) | mountain lake at night + space | NASA fact sheets | made 29 Dec |
| 19 | the dinosaur asteroid hit New York today? | street + space | NASA/JPL, Lunar and Planetary Institute | open |
| 19 | the highest wave ever measured hit New York? (ep72) | bay, storm city, harbour | USGS, NASA | made 29 Dec |
| 19 | you were shrunk and surfed your own blood? (ep70) | inside the body | NIH StatPearls, OpenStax | made 29 Dec |
| 19 | you fell into Jupiter? (ep74) | inside the clouds, cream to black | NASA, Galileo probe | gemaakt 2 jan |
| 19 | Yellowstone erupted like its biggest time? (ep73) | ground cut open, ash-grey street | USGS, NPS | made 29 Dec |
| 19 | you fell into a black hole feet first? | space | NASA | open |
| 19 | gravity doubled overnight? | street | NIST, NASA | open |
| 18 | a pinhead as hot as the Sun's core sat on your table? | room | NASA | open |
| 18 | the plane door opened at 35,000 feet? | sky | FAA | open |
| 18 | the Sun turned into a red giant tomorrow? | space | NASA | open |
| 18 | lightning went through your body? | body | NOAA/NWS, CDC | open |
| 18 | a coin-sized black hole sat on your desk? | room | NASA, NIST constants | open |
| 18 | Earth had rings like Saturn? | street, night | NASA fact sheet | open |
| 18 | Jupiter flew past Earth? | space | NASA fact sheet | open |
| 17 | Betelgeuse exploded tonight? | street, night | NASA, ESA | open |
| 17 | you fell through the ground into the mantle? | cut open | USGS | open |
| 17 | you stood on Venus without a suit? | another planet | NASA | open |
| 16 | the Sun's biggest known storm hit tonight? | street, night | NOAA SWPC | open |
| 16 | you swallowed a drop of the Sun's surface? | body | NASA | open |
