# kerala-surfer-game

**Ottam (ഓട്ടം, "run")** is a 3D endless runner set in Kerala. You forgot to pay for your tea, and Vasu chettan wants his money.

The road runs through twelve real places, south to north: Kovalam, Thiruvananthapuram, Varkala, Alappuzha, Fort Kochi, Munnar, Athirappilly, Thrissur, Palakkad, Kozhikode, Wayanad and Bekal. Each has its own landmarks, houses, shops, weather, light and sounds. The landmarks are simplified models and the shop names are made up.

Vasu chettan chases hard at the start, then drops out of sight. Clip something and he comes charging back. Trip again while he is on your heels and you are caught.

## [▶ Play in your browser](https://senpadox.github.io/kerala-surfer-game/)

Works on phones and computers. The first load is about 13 MB. The game measures your device while loading and picks the right graphics for it. If a run is not smooth it steps down a ladder of small savings, sharpness first, and remembers the step that worked. Tap the gear to choose **Fast**, **High** or **Ultra** yourself, which also measures again. The pause screen shows frames a second, the setting and the graphics chip.

## Run it on your own computer

Serve the folder:

```
python3 -m http.server
```

then go to http://localhost:8000. It needs the internet for the Three.js library and the font.

## Controls

| Move | Phone | Computer |
|---|---|---|
| Change lane | Swipe left or right | ← → |
| Jump | Swipe up | ↑ |
| Slide | Swipe down | ↓ |
| Boat board | Double-tap | Space |

## The tea shop

Spend the coins you collect on fourteen runners, three of them with a power of their own, boards with their own tricks, longer power-ups, permanent skills and one-off extras. There is no real money in the game. Pickups glow by rarity: green for common, blue for rare, purple for epic and gold for legendary.

## The leaderboard

Players choose a nickname before their first run. Every new best score goes up by itself, and **Ranks** shows everyone's best and your own place. Without a connection you can still play, and the score goes up later. Scores live in a free Firebase database. [leaderboard/README.md](leaderboard/README.md) explains how it is set up, how to remove an entry, and how to connect your own if you copy this game.

## What is where

| File | What it holds |
|---|---|
| `index.html`, `ui.css` | Page, menus and icons; how the buttons and panels look |
| `game.js` | Rules, controls, the chase, camera and menus |
| `places.js` | The twelve places: position on the map, sky, weather, sounds, what lines the road, and the ground |
| `buildings.js` | Houses, shops and landmarks |
| `weather.js` | Rain, birds and temple fireworks |
| `shop.js` | The tea shop: runners, boards, power-up levels, skills and extras, their prices and what they do, and the glow round pickups |
| `board.js`, `leaderboard/` | The online leaderboard, its security rules and how to connect it |
| `models.js` | Trees, vehicles, street furniture and characters' names and prices |
| `gfx.js` | Materials, water, shadows, mist and glow, the three graphics settings, and lighter copies of models for the distance |
| `humans.js`, `moves.js`, `people/` | Characters and their parkour moves |
| `figures.js`, `vehicles.js`, `photos.js`, `facades.js` | Roadside people and animals, buses and autos, photo textures, and painted doors, windows, signs and shop interiors |
| `audio.js` | Music and sounds, all synthesised |
| `art/` | Pictures for the loading screen, drawn with the game's own characters by `node tools/poster.js` |

`moves.js`, `figures.js`, `vehicles.js`, `photos.js`, `facades.js` and `people/` are generated. Don't edit them by hand: change the scripts in `tools/` and rebuild.

## Rebuild the characters and textures

You only need this to change how people, vehicles, trees or surfaces look. It needs Python 3.

```
cd tools
pip install numpy numba scipy pillow scikit-image pymeshlab mapbox_earcut
python3 fetch.py            # downloads the free source libraries
python3 anim.py             # moves.js
python3 wardrobe.py unni    # people/unni.js (or several names: unni,ammu)
python3 crowd_main.py       # figures.js
python3 vehicles.py         # vehicles.js: bus shape in vehicle_bus.py, auto in vehicle_auto.py
python3 tex_main.py && python3 leaf.py && python3 pack.py   # photos.js
python3 facades.py          # facades.js
```

## Tests

These need Node and Playwright. `node tests/bot.js` plays by itself and checks that the chaser follows your path. `node tests/chase.js` checks when he appears and drops back, and `node tests/tour.js 1:84,6:146` takes pictures of a place (number from 0, metres in). `node tests/perf.js 1 0,4,7` measures the cost of a frame (setting, places), `node tests/live-run.js 2 4 30` plays in real time on a slowed-down processor and lists every stutter, and `node tests/screens.js menu` or `play` takes pictures of every screen. `node tests/shop.js` checks that everything on sale does what its card says. `tests/board.js` tests the leaderboard and its rules against Google's Firebase emulator; the first lines say how to run it.

## Credits

See [CREDITS.md](CREDITS.md).
