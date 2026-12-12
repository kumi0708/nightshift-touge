# NIGHTSHIFT 宵峠

[日本語](README.md) · **English**　|　[Play in your browser](https://kumi0708.github.io/nightshift-touge/)

A single-player Three.js drifting game inspired by *Initial D*. Pick one of **50 car and driver setups** and chase a personal drift score on **21 mountain roads**. Each road can be driven in either direction. The sky changes from midnight to sunrise as you cover distance.

![A rear view of a car drifting through a left turn in NIGHTSHIFT](gameplay.png)

## Your first run

1. In **車両選択** (garage), search for **AE86**, select the car and try the rear, three-quarter and side views. The game interface is in Japanese.
2. Select **秋名湖** (Lake Akina) and **下り** (downhill). Its flat road gives you room to practice. Check the route preview, distance and bend count.
3. Choose **コースへ** (enter course) or press Enter. At the starting line, click **スタート** (start) or press Enter again. You can hold the accelerator during the three beeps. The timer starts at **GO!** even if you stay still.
4. Watch the lower-left turn indicator. For a left bend, build speed above 30 km/h, steer left and briefly hold Space. Ease off Space as the road straightens. Try to keep the **DRIFT ×** indicator visible through the bend.
5. Cross the finish line to save your best score. Try the same course in **上り** (uphill) for the reverse layout and a separate record.

## Controls

| Action | Keyboard |
| --- | --- |
| Browse cars / confirm selection / start countdown | Arrow keys / Enter / Enter |
| Accelerate / brake | ↑ / ↓ or W / S |
| Steer left / right | ← / → or A / D |
| Drift while steering | Hold Space |
| Return to the starting line | R |
| Return to the garage and discard the run | C or Esc |
| Mute / unmute | M |

On touchscreens, use the bottom buttons. Hold **加速** to accelerate and combine a direction with **DRIFT**. **減速** brakes, **↻** resets the run and **車両選択** opens the garage.

## Reading the road and scoring

- **Top center** shows elapsed time, progress and kilometers remaining. **Bottom left** shows the next turn and distance. **NOW** means you are in the turn. Speed and gear are at bottom right.
- **Top right** shows drift points. Score while sliding into the bend above 8 m/s (28.8 km/h) with an absolute slide value above 0.24 and no active collision penalty. Straight-line slides can leave tire marks without scoring.
- The multiplier starts at 1× and increases by 0.5× per uninterrupted second, reaching **4× after six seconds**. At equal speed and slide, a 4× drift earns points four times as fast. Losing any scoring condition resets the chain. Hitting a guardrail also cuts speed.
- **FINISH BEST** is the highest completed drift score for that course and direction. Cars share the record. Your browser stores scores, the last car, route, direction and audio settings locally. Clearing site data removes them.

## Garage and courses

Search by driver, make, model, chassis code or drivetrain. Try **FD3S** for Keisuke's RX-7 or **GC8** for Bunta's Impreza. The 50 entries include different drivers and versions of the same model. Acceleration, turning and drift ratings are relative game values. Body profiles, dimensions and wheelbases are approximations.

For high-speed practice try Hakone Turnpike. Compare regular and snowy Akina to feel how grip changes on the same corners. The table follows the menu order and shows in-game measurements.

| Course and Japanese menu name | km | Bends | Width (m) | Road character |
| --- | ---: | ---: | ---: | --- |
| Mount Akina · 秋名山 | 3.23 | 24 | 10.5 | Consecutive hairpins |
| Mount Akagi · 赤城山 | 3.41 | 21 | 10.0 | Hard braking after fast sections |
| Mount Myogi · 妙義山 | 3.25 | 18 | 10.8 | Fast sweeping bends |
| Usui Pass · 碓氷峠 | 2.74 | 31 | 8.1 | Rapid direction changes |
| Shomaru Pass · 正丸峠 | 2.05 | 24 | 6.5 | Narrow road with no center line |
| Irohazaka · いろは坂 | 3.07 | 23 | 9.2 | Steep switchbacks |
| Momiji Line · もみじライン | 3.70 | 20 | 10.0 | Gentle high-speed bends |
| Enna · 塩那 | 2.75 | 22 | 8.6 | Medium-speed reversals |
| Happogahara · 八方ヶ原 | 2.60 | 31 | 7.4 | Blind and compound turns |
| Sadamine Pass · 定峰峠 | 2.60 | 21 | 8.8 | Mid-speed mountainside curves |
| Maze Pass · 間瀬峠 | 2.12 | 24 | 7.5 | Short straights and slow turns |
| Tsuchisaka Pass · 土坂峠 | 3.08 | 23 | 9.8 | Ridge road with a tunnel |
| Mount Tsukuba – Fruit Line · 筑波山・フルーツライン | 3.67 | 23 | 10.0 | Rolling high-speed S-bends |
| Yabitsu Pass · ヤビツ峠 | 2.41 | 26 | 7.8 | Slow switchbacks |
| Nagao Pass · 長尾峠 | 2.57 | 25 | 8.2 | Technical ridge section |
| Nanamagari · 七曲り | 2.48 | 21 | 8.5 | Seven sharp turns |
| Hakone Turnpike · 箱根ターンパイク | 4.99 | 19 | 11.6 | Long straights and fast corners |
| Tsubaki Line · 椿ライン | 3.66 | 32 | 9.1 | Fast approach to a hairpin sequence |
| Mount Akina – Snow · 秋名山・雪 | 3.23 | 24 | 10.5 | Snow and reduced grip |
| Lake Akina · 秋名湖 | 2.68 | 14 | 10.0 | Flat lakeside road |
| Yoi Pass · 宵峠 | 2.40 | 18 | 11.2 | Original stage |

## Light, tire marks and sound

The sky, fog, streetlights and reflections change with route progress. Waiting at the start will not bring sunrise closer. Two tread marks follow the rear wheels and darken with slide intensity. They remain until you retry or return to the garage.

**SOUND** has separate controls for music, engine and tires/effects. Web Audio changes the engine note with revs, throttle and shifts. Wind builds with speed, tire sounds follow the slide and the Tsuchisaka tunnel adds an echo.

The original track **SLIPSTREAM** (155 BPM, about 2:29) starts at GO! Speed and drift chains bring in cymbals and toms. At 80% distance the music switches to the final refrain on the next two-bar boundary and loops through the finish.

## Run locally

Use Node.js 24 and npm. From the repository root, run the commands below and open the local URL printed by Vite.

~~~sh
npm ci
npm run dev
~~~

### Tests and deployment

In a second terminal, run the following commands.

~~~sh
node test-routes.mjs
npm run build
npx vite preview
~~~

- The test checks dimensions for all 50 setups, route coordinates and bend intervals for all 42 layouts, and opposite curvature on the reverse route. Check visuals and sound separately in a browser.
- The build goes to `dist/`. Open the preview URL, start a run, drift and retry. Check that the timer begins at GO! and the tire marks clear on retry.
- In this repository, [Publish game](.github/workflows/pages.yml) runs on pushes to main or manual dispatch. It installs dependencies, builds the game and publishes to GitHub Pages. Run the route test separately before publishing.

### Source guide

| File | Responsibility |
| --- | --- |
| [main.js](main.js) | Driving physics, input, camera, scoring and HUD |
| [garage.js](garage.js) | Car roster, search and selection |
| [profiles.js](profiles.js) / [vehicle.js](vehicle.js) | Dimensions, body profiles and 3D model assembly |
| [courses.js](courses.js) | Course definitions and route generation in both directions |
| [dawn.js](dawn.js) / [skidmarks.js](skidmarks.js) | Sky, lighting and rear tire marks |
| [sound.js](sound.js) | Music, driving sounds and mixer settings |

### Regenerate the music (optional)

The game and build use the bundled MP3 files. To render the music again, run these commands in a Python virtual environment. The first run downloads samples from FreePats.

~~~sh
python3 -m pip install numpy scipy soundfile pedalboard lameenc
python3 tools/compose.py
~~~

## Assets and references

This is an unofficial fan project. References include a [driver and car list](https://newikis.com/ja/頭文字Dの登場人物), a [guide to locations](https://www.piroriro.com/entry/initiald-touge-location) and a [regional overview](https://initiald.fan/ja/regions/). Terrain, bend layouts, distances, driving directions, paint and vehicle details are adapted for gameplay. Courses share a background panorama.

Road and slope textures use Poly Haven’s [Asphalt 02](https://polyhaven.com/a/asphalt_02) and [Rock Wall 08](https://polyhaven.com/a/rock_wall_08). The background, cedar trees and car textures use generated imagery.

### SLIPSTREAM — Credits

Drum samples provided by DrumGizmo.org. [MuldjordKit](https://freepats.zenvoid.org/Percussion/acoustic-drum-kit.html) recorded by Lars Muldjord, FreePats stereo version by Roberto, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The drum samples were sequenced, layered, equalized and compressed. Guitar parts use [FreePats Electric Guitar FSBS dist1](https://freepats.zenvoid.org/ElectricGuitar/distorted-electric-guitar.html) ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)), pitched, edited and mixed with original synthesizer parts.
