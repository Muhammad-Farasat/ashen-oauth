# Ashen Oath

Open **Ashen-Oath.html** directly in desktop Chrome for the standalone edition. It embeds all game resources. Keep the file in one location so Chrome can find its local checkpoint. The standalone edition and localhost have separate saves.

## Development

A single-player, third-person combat prototype for desktop Chrome with WebGL 2. Run `npm start` from this directory and open [the game](http://127.0.0.1:4174/). The installed dependencies and all artwork are local. On another machine, run `npm install` first. Node 24 was used for testing.

## Deploy to Vercel

Import this repository with its root directory left at the repository root. The included `vercel.json` selects the Other framework preset, runs `npm run build`, and publishes `dist`. No environment variables are needed. Push these files and redeploy to apply the configuration; do not use `npm start` as the build command.

The build copies the game and artwork into `dist` and publishes its browser dependencies under `vendor`, including fonts and licence files. To preview the deployment locally, run `npm run build`, then run `node ../server.js 4175` from inside `dist` and open http://127.0.0.1:4175/.

## Journey

Follow the paved road through the Gravewood. Cross the hamlet and the Court of Cinders to reach the cathedral. Look behind houses on the left for an extra flask, and east of the court for a blade blessing. Golden crosses mark oathfires. Resting restores health and supplies, resets enemies ahead and records a checkpoint in the browser. Starting a new game replaces that save. Victory clears it.

| Action | Input |
| --- | --- |
| Move, sprint, walk | WASD, hold Shift, hold Alt |
| Look, lock on or release | Mouse or left/right arrows, Q |
| Light slash, heavy strike | Left click or J, K |
| Guard, timed parry | Hold right click or L, tap R |
| Evade, heal, interact | Space, F, E |
| Pause | P or Escape |

Click the canvas to recapture the pointer. Chain attacks during recovery, parry just before contact and strike during the counter window. A guard costs stamina. Roll through the violet shockwave. Reduce Detail in Settings on slower hardware.

## Implementation

Three.js renders instanced scenery, depth fog, mist sprites, environment lighting, point lights and a tracking shadow map. Ground movement uses circles against expanded rectangles with short simulation substeps. Combat resolves a directional arc against character radii. The blade follows the right hand and the active window maps to the crossing frames of the animation. The architecture separates input and menus (main.js), simulation (combat.js), skeletal animation (knight.js), world construction (world.js), rendering (view.js) and Web Audio (audio.js).

The guards can finish committed swings through light hits. A parry catches contact 50–265 ms after the action begins. A successful parry opens a 1.1-second counter window. Blocking gives a shorter, weaker counter. A broken guard leaves the player staggered for 830 ms. Incoming damage gives a red directional arc and camera recoil. A landed strike produces an inward camera movement and an ivory contact mark.

Run `node journey.js --portable` for the full keyboard playthrough in Chrome, or `node journey.js` against the development server. The test uses keyboard events, retries through the resurrection menu, and requires all eight opponents, both phases, a missed parry and damage taken. The pilot reads the current action type, spacing, health and stamina. It estimates timing by attack family without reading time-to-contact. Its simulated reaction floor varies from 205 to 360 ms, with an additional early or late timing error on roughly one in five attempts. These are test assumptions. Movement steering is sampled more frequently. See qa/journey.json and the screenshots in qa.

Run `node balance.js` for 300 seeded boss trials without the blade blessing. Run `node poses.js` with the development server active to inspect 20 poses. The cape uses a moving collision field over the shoulders, torso and legs. Fast transitions can still produce small intersections. No automated test can establish the subjective difficulty for every player.

Run `node bundle.js` after editing the source to rebuild the standalone edition. Run `node combat.test.js` for deterministic combat scenarios. Run `node test.js --portable` to check standalone rendering. With the server running, `npm test` tests the development build in installed Google Chrome through Playwright. It writes screenshots in qa and uses the ?qa debug handle to stage encounters. This is a shortened route with staged boss and death conditions. The separate simulation fights the boss from full health.

## Art and licences

The rigging build `node source/rig.mjs` fits [Medieval Knight Armor](https://mint.gg/free-3d-models/medieval-knight-armor) and helmet meshes cut from [Armored Fantasy Knight](https://mint.gg/free-3d-models/armored-fantasy-knight), [Armored Skeleton Knight](https://mint.gg/free-3d-models/armored-skeleton-knight) and [Black Armored Knight](https://mint.gg/free-3d-models/black-armored-knight) to a shared skeleton. Mint publishes these models under CC0. The resulting GLB is assets/order.glb.

The skeleton and clips are from the [Quaternius Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) under CC0, via the [optimized Standard GLB](https://github.com/Seyamalam/blood-league-kickoff/tree/main/public/assets/vendor/quaternius). The sword clip has distinct timing for heavy holds, descending cuts and rising returns. Capes, grip alignment, shoulder articulation, guard overlays and the weapon trail use additional code.

Poly Haven publishes the following materials under [CC0](https://polyhaven.com/license). The assets folder contains their 1K JPG colour and OpenGL normal maps.

- [Castle Brick 01](https://polyhaven.com/a/castle_brick_01)
- [Cobblestone Floor 01](https://polyhaven.com/a/cobblestone_floor_01)
- [Bark Brown 01](https://polyhaven.com/a/bark_brown_01)
- [Rock Face 03](https://polyhaven.com/a/rock_face_03)
- [Rusty Metal 02](https://polyhaven.com/a/rusty_metal_02)

The title backdrop was generated for this game. Crest artwork, effects and score are generated in code. Cinzel and EB Garamond are distributed through Fontsource under the SIL Open Font License. See the LICENSE files in their package directories. Three.js is MIT licensed. Playwright is a development dependency under Apache 2.0.

Design references include [Bandai Namco's combat guide](https://en.bandainamcoent.eu/elden-ring/news/elden-ring-starter-guide-tips-know-playing-the-game), [atmosphere and architectural references](https://en.bandainamcoent.eu/dark-souls/news/new-screenshots-dark-souls-iii) and [Three.js instancing documentation](https://threejs.org/docs/pages/InstancedMesh.html).

## Scope

This is a compact vertical slice. The architecture follows one main route with side paths. Reflections use a sky texture. Fog uses depth and layered sprites. Cape, armour and equipment can clip in close quarters. The game targets desktop keyboard and mouse.

