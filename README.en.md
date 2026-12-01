# Saltwater Days

[中文 README](README.md)

You wake on the south beach of First Isle with a washed-up letter. Signal a ferry, stock up at Whitewall Harbor, and follow the chart past salt pans, shipwrecks, and a lighthouse that has gone dark.

**Saltwater Days is a first-person island survival and base-building game for the browser.** Gather supplies, set up camp, and sail between islands to reopen a lost shipping route. The game uses WebGPU and is available as a playtest.

![In-game footage of Whitewall Harbor, First Isle, a shallow reef, and the coast at dusk](docs/media/tidecliff-gameplay.gif)

## What you can do

- **Sail and dive.** Pilot a small boat through offshore reefs and read navigation marks and soundings. Dive into First Isle's coral canyon, then look for tropical fish around the cliffs, sandbars and ring reefs of the outer islands.
- **Gather, craft, and build.** Collect timber and flint, make tools, repair your boat, and prepare water and food before leaving camp.
- **Investigate the islands.** Trace a broken shipping route from First Isle to Whitewall Harbor, the salt pans, and the outer islands. Repair coastal equipment and choose how the story ends.
- **Watch the coast change.** Daylight and tides move with play time. Sea fog, passing showers, and storms change visibility and sea conditions.

## Screenshots

| Whitewall Harbor | First Isle |
| --- | --- |
| ![Whitewall Harbor's long pier and distant hills](docs/media/whitewall-harbor.jpg) | ![A beach hut, shoreline rocks, and forest on First Isle](docs/media/first-isle.jpg) |
| **First Isle coral canyon** | **Coast at dusk** |
| ![Coral terraces, sea fans and tropical fish in First Isle's underwater canyon](docs/media/coral-canyon.jpg) | ![The bay and treeline at dusk](docs/media/dusk-coast.jpg) |
| **South Reef wreck** | **Pine Ridge bridge** |
| ![A wreck on the shoreline of South Reef](docs/media/south-reef-wreck.jpg) | ![Suspension bridge through the forest on Pine Ridge](docs/media/pine-ridge-bridge.jpg) |

## Play locally

Download the [playtest ZIP from GitHub Releases](https://github.com/beProactive01/tidecliff/releases/latest) and extract it. Double-click `Play-Windows.cmd` on Windows or `启动海岛上的日子.command` on macOS. The launcher opens your default browser. The game requires hardware-accelerated WebGPU.

### Run from source

Use Node.js 22.12+ (20.19.x also works) and a browser with hardware-accelerated WebGPU, such as a recent Chrome or Edge. These commands start the development server on Windows or macOS.

```bash
npm ci
npm run dev -- --port 5193 --strictPort
```

Pick the tutorial (**新手开局**) or story (**剧情开局**) to begin. The first load compiles shaders. Choose Low, Balanced or Native Display under **Esc → 设置 → 画质**. Saves are stored per browser and local address. [Open 127.0.0.1:5193](http://127.0.0.1:5193/)

| Action | Controls |
| --- | --- |
| Move, look, sprint | WASD, mouse, Shift |
| Interact or board | Tap E |
| Gather, chop, or mine | Hold E |
| Jump or surface, dive | Space, C |
| Chart, journal, inventory | M, J, B |
| Fishing rod, settings | R, Esc |

See the [playtest guide in Chinese](试玩说明.md) for more controls. Use `npm run build` to produce the static build.

## References and credits

- Ocean simulation and WebGPU rendering. [Tidewater](https://github.com/dgreenheck/tidewater)
- Underwater lighting, coral and seabed meshing. [Abyssal Garden](https://github.com/Noniv/Abyssal-Garden)
- Indirect lighting and ground bounce for land scenes. [Solstice](https://github.com/SamG-Coder/solstice)

The code is released under the MIT license. Third-party models, textures, fonts and recordings retain their respective licenses and notices. [MIT license](LICENSE) · [Full credits](CREDITS.md) · [Model source manifest](public/models/tidecliff/SOURCES.json)
