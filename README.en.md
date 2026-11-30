# Saltwater Days

[中文 README](README.md)

You wake on the south beach of First Isle with a washed-up letter. Signal a ferry, stock up at Whitewall Harbor, and follow the chart past salt pans, shipwrecks, and a lighthouse that has gone dark.

**Saltwater Days is a first-person island survival and base-building game for the browser, built on Daniel Greenheck's [Tidewater](https://github.com/dgreenheck/tidewater).** It extends Tidewater's WebGPU/WGSL renderer and ocean simulation with a Chinese-language story, a new archipelago, gathering, crafting, camp building, and coastal surveys. The game is currently a playtest build.

![In-game footage of Whitewall Harbor, First Isle, a shallow reef, and the coast at dusk](docs/media/tidecliff-gameplay.gif)

## What you can do

- **Sail and dive.** Pilot a small boat through offshore reefs, read navigation marks and soundings, and explore wrecks and shallow coral gardens.
- **Gather, craft, and build.** Collect timber and flint, make tools, repair your boat, and prepare water and food before leaving camp.
- **Investigate the islands.** Trace a broken shipping route from First Isle to Whitewall Harbor, the salt pans, and the outer islands. Repair coastal equipment and choose how the story ends.
- **Watch the coast change.** Daylight and tides move with play time. Sea fog, passing showers, and storms change visibility and sea conditions.

## Screenshots

| Whitewall Harbor | First Isle |
| --- | --- |
| ![Whitewall Harbor's long pier and distant hills](docs/media/whitewall-harbor.jpg) | ![A beach hut, shoreline rocks, and forest on First Isle](docs/media/first-isle.jpg) |
| **Shallow reef** | **Coast at dusk** |
| ![Sunlight filtering down to a shallow coral reef](docs/media/shallow-reef.jpg) | ![The bay and treeline at dusk](docs/media/dusk-coast.jpg) |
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

Open [127.0.0.1:5193](http://127.0.0.1:5193/) and pick the tutorial (**新手开局**) or story (**剧情开局**). The first load compiles shaders. Open **Esc → 设置** to change graphics settings or volume. Saves are stored per browser and local address.

| Action | Controls |
| --- | --- |
| Move, look, sprint | WASD, mouse, Shift |
| Interact or board | Tap E |
| Gather, chop, or mine | Hold E |
| Jump or surface, dive | Space, C |
| Chart, journal, inventory | M, J, B |
| Fishing rod, settings | R, Esc |

See the [playtest guide in Chinese](试玩说明.md) for more controls. Use `npm run build` to produce the static build.

## Upstream and licensing

Saltwater Days is based on this [Tidewater source snapshot](https://github.com/dgreenheck/tidewater/tree/4811ba48d795197de5621985f404e765c0b7c0ef) and retains the upstream [MIT licence and copyright notice](LICENSE). Third-party models, textures, fonts, and recordings retain their respective licences. See the [credits](CREDITS.md) and [browser model source manifest](public/models/tidecliff/SOURCES.json).
