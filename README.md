# Dreadfall: The Shattered Crown

A free, single-player fantasy action RPG built for touch screens and desktop browsers. Explore a continuous **72 × 72-tile realm** with Crownvale, the Sunward Market, the Adventurers' Guild, Mireborn Docks, Whisperwood, and three dungeons. Set a waypoint from the atlas and travel there on foot; dungeon gates are reached in the world.

The hero is a plain, faceless stick figure carrying a sword. Creatures use monster stick-figure silhouettes with distinct horns, glowing eyes, and shapes. Dungeons are expanded **28 × 22-tile** halls with distinct crypt, flooded-cave, and keep details.

## Play

Serve this folder over HTTP, then open the local address in a browser. For example:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. Move screen-up with W, screen-left with A, screen-down with S, and screen-right with D. Arrow keys and the on-screen joystick use the same screen directions. Strike with Space, cast with K, use E (or tap the nearby prompt) to talk/open/enter, press M for the atlas, and I for your pack.

## Install as an app

Deploy the folder to an HTTPS host (GitHub Pages works) or run it on `localhost`. Open it in a supported browser and choose **Install app** when prompted, or use the browser menu's **Install app / Add to Home Screen** option. The service worker caches the game so it can be launched offline after the first visit. On iPhone/iPad, use Safari's **Share → Add to Home Screen**.

The project has no runtime package dependencies or build step.
