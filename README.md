# kerala-surfer-game

**Ottam (ഓട്ടം, "run")** is a 3D endless runner set in Kerala. You forgot to pay for your tea, and Vasu chettan is right behind you.

## [▶ Play in your browser](https://sabuchristiano-web.github.io/kerala-surfer-game/)

Works on phones and computers. The first load is about 10 MB. If it feels slow, tap **Graphics** and choose **Fast**.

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

## What is where

| File | What it holds |
|---|---|
| `index.html` | Page, menus and styles |
| `game.js` | Rules, controls, the chase, camera and menus |
| `models.js` | Places, vehicles, buildings, trees and characters' names and prices |
| `gfx.js` | Materials, water, shadows, mist and glow |
| `humans.js`, `moves.js`, `people/` | Characters and their parkour moves |
| `figures.js`, `vehicles.js`, `photos.js` | Roadside people and animals, buses and autos, photo textures |
| `audio.js` | Music and sounds, all synthesised |

`moves.js`, `figures.js`, `vehicles.js`, `photos.js` and `people/` are generated. Don't edit them by hand: change the scripts in `tools/` and rebuild.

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
```

## Tests

These need Node and Playwright. `node tests/bot.js` plays by itself and checks that the chaser stays behind you.

## Credits

See [CREDITS.md](CREDITS.md).
