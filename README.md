# AIsysTwin V2.0

[![English](docs/images/en.svg)](https://github.com/DanielYongZhang/AIsysTwin-V2.0#readme) [![简体中文](docs/images/zh-CN.svg)](README.zh-CN.md) [![繁體中文](docs/images/zh-TW.svg)](README.zh-TW.md)

**Build city and industrial digital twins on macOS.** Import Hong Kong streets and buildings from GeoJSON, align them with BIM, and connect equipment data to a 3D dashboard. Start with a drawing or describe a scene to the AI assistant.

[Download for Mac (Apple Silicon)](https://github.com/DanielYongZhang/AIsysTwin-V2.0/releases/download/v2.0/AIsysTwin-2.0-arm64.dmg) · [Release notes and source code](https://github.com/DanielYongZhang/AIsysTwin-V2.0/releases/tag/v2.0)

## Kowloon Bay Digital Twin · V2.0 launch

[▶ Download the launch video (MP4, 01:54)](https://github.com/DanielYongZhang/AIsysTwin-V2.0/releases/download/v2.0/AIsysTwin-2.0-Kowloon-Bay.mp4) · Dr. Daniel · Synthetic Mandarin narration, Chinese and English subtitles.

[![Kowloon Bay: 3D view, building search and sensor readings](docs/images/kowloon-bay.png)](https://github.com/DanielYongZhang/AIsysTwin-V2.0/releases/download/v2.0/AIsysTwin-2.0-Kowloon-Bay.mp4)

The video uses 941 road segments and 615 building footprints from [© OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright). Some heights are estimated. Traffic and sensors are simulated. The built-in city example is a separate conceptual model of Victoria Harbour.

## Get started

Requires macOS 14 or later on Apple Silicon. Node.js and the GitHub Copilot CLI are included.

1. Open the DMG and drag AIsysTwin to Applications. The app is not notarized by Apple. If macOS blocks it, use **System Settings → Privacy & Security → Open Anyway** only if you trust the source, or build it yourself.
2. Choose English, Simplified Chinese or Traditional Chinese at the top right. The app remembers your choice.
3. Sign in with a GitHub Copilot account to use the AI assistant. You can open, edit and publish models without signing in.
4. Drag the [sample plan](examples/site-plan.pdf) into the assistant and ask it to build a plant model from the drawing.

## Features

- **City preview:** Open City to try Victoria Harbour, jump to landmarks and switch between day and night. Import local WGS84 or HK80 GeoJSON using a shared anchor and rotation.
- **Blender:** Export an editable object as a static GLB and import the refined mesh back into place. Basic colors are supported, not textures or animations.

- Search components and properties in locally processed NWD and IFC models without modifying the original files.
- Turn plans, PDFs, renderings or text into editable concept models.
- Connect 16 device types to simulated data, HTTP polling or WebSocket feeds.
- Generate dashboards with linked menus, equipment lists and 3D views. Edit the layout, labels, devices and geometry, or undo changes.
- Preview project documents and media. Select files yourself or let the assistant find them with your permission.
- Export HTML, IFC or GLB, or publish a website with sign-in. Final conversion to NWD or RVT requires Autodesk software.

## Build from source

Use an Apple Silicon Mac with Xcode Command Line Tools and Node.js 20 or later installed via nodejs.org or nvm. Homebrew Node depends on local libraries and cannot be bundled.

```sh
git clone https://github.com/DanielYongZhang/AIsysTwin-V2.0.git
cd AIsysTwin-V2.0
npm install
npm test
npm run build
node desktop/install.mjs
```

The build produces a DMG in `desktop/release/`. The install script installs the app in `~/Applications`.

| Location | Purpose |
| --- | --- |
| `desktop/*.swift` | Windows, file access and publishing |
| `desktop/*.cpp`, `*.hpp` | NWD reader |
| `desktop/viewer.mjs`, `overlay.mjs`, `elements.mjs` | 3D scene, devices and editable objects |
| `desktop/tools.mjs`, `runner.mjs`, `agent.mjs` | AI tools, execution and chat |
| `desktop/studio.mjs`, `page-edit.mjs` | App sandbox and page editing |
| `desktop/ifc-*.mjs`, `export.mjs`, `handoff.mjs` | IFC support and export |
| `desktop/portable/` | Experimental Windows build with limited features |

## Privacy and limitations

Models are parsed locally. With your consent, the assistant sends prompts, attachments, matching component names and properties, screenshots and app code to GitHub Copilot. It asks before reading individual project files. Anyone who can access a published page can obtain the embedded geometry.

Generated models are conceptual, not for construction, measurement or clash detection. Hidden details are inferred. NWD support is limited to tested Navisworks 448 files; large models use simplified views. NWD and RVT conversion scripts have not been verified in Navisworks or Revit. Live data is read-only. This app cannot replace a DCS or SIS.

## Contributing and licensing

Issues and pull requests are welcome. Include your software version and error message, never confidential drawings or models. Run `npm test` before submitting code. See the [detailed guide in Simplified Chinese](desktop/README.md).

[MIT license](LICENSE) · [Third-party notices](THIRD-PARTY-NOTICES.md). GitHub Copilot CLI has separate licensing and account requirements. This independent project is not affiliated with or endorsed by Autodesk, GitHub or Microsoft. Navisworks, Revit and AutoCAD are Autodesk trademarks; GitHub Copilot is a GitHub trademark.
