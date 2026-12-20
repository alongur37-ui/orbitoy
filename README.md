# Orbitoy

A 2D space sandbox with real N-body gravity. Build planets, moons, stars, black holes and wormholes, then watch them orbit, collide, shatter and evolve. Every object is drawn as a soft, inflated toy lit by the nearest star.

![The editor, looking at a ringed giant and its moons](docs/editor.jpg)

## Run it

No build step and no dependencies. Serve the folder with any static file server and open it in a browser:

```
python -m http.server 8000
```

Then go to `http://localhost:8000`. Opening `index.html` directly from disk also works in most browsers.

## What you can do

- **Create**: drop any of 25 object types into the universe. Auto-orbit places new bodies on a circular orbit around whatever dominates the spot; drag to throw them instead.
- **Shape**: grab and fling bodies, spray asteroid belts, pull with a gravity well, push with a repulsor, detonate, erase.
- **Watch physics happen**:
  - Bodies merge, crater or shatter depending on impact speed.
  - Moons that stray too close to a planet are torn into rings.
  - Black holes spaghettify anything that gets near.
- **Evolution**: feed an asteroid and it grows into a moon, a planet, a gas giant, a brown dwarf and finally a star. Overfeed a blue giant for a supernova that leaves a neutron star or a black hole. Planets warm, freeze, melt or dry out depending on their distance from the stars, and habitable zones are shown on the map.
- **Inspect**: click any body to see its orbit, period, eccentricity and surface temperature. You can also change its mass and tint, add a moon or rings, or stabilize its orbit.
- **Fly**: create a spaceship to enter flight mode.
  - The camera dives into a cockpit view with flight instruments, a radar, a heading ring and your predicted trajectory.
  - Land on planets, shoot asteroids, and press × to blow the ship up and return to the editor.
- **Scenarios**: ten ready-made universes, including a solar system, binary stars, a three-body figure-eight, a black hole feast, a galaxy collision, a ring factory, a planet nursery, a pulsar with wormholes, a rogue star flyby, and *Defend the planet*, a six-wave mini-game.
- **Keep your work**: four save slots plus autosave, shareable world codes, 25 steps of undo, and 16 discoveries to unlock.

![Flight mode](docs/flight.jpg)

## Controls

| Key | Action |
| --- | --- |
| Space | Pause / play |
| `[` `]` | Slower / faster |
| V B S A R X E H | Select, create, spray, gravity well, repulsor, detonate, erase, pan |
| T G Z L K Y C | Trails, spacetime grid, habitable zones, labels, velocity vectors, orbit preview, cinematic camera |
| Shift + click | Orbit the other way |
| F / Home | Follow selected / fit everything |
| Ctrl+Z / Ctrl+Y | Undo / redo |
| U / M | Hide interface / sound |
| W A S D, Space | Fly and fire (Shift boosts) |
| Esc | Leave the ship |

On touch screens, an on-screen pad appears while flying.

## Project layout

| File | Contents |
| --- | --- |
| `index.html` | Page markup and styles |
| `js/util.js` | Math, colour and noise helpers, synthesized sound, storage |
| `js/types.js` | Object types, palettes, procedural textures |
| `js/sim.js` | Gravity, collisions, evolution, tides, temperature, save format |
| `js/draw.js` | Rendering of bodies, effects, background and grid |
| `js/ui.js` | Interface, tools, scenarios, flight mode, camera, main loop |
