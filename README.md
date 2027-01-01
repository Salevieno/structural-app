# Structural App

A desktop application for building and inspecting structural engineering models, designed to run Finite Element Method (FEM) analyses. You draw nodes, bars and plate meshes in a 3D viewport, assign materials, loads and supports, and view results on the deformed shape.

> 🚧 **Work in progress.** The modelling interface and the frontend–backend integration work, but **the FEM solver is not implemented yet**. Running an analysis returns fixed sample values mapped onto your model. Do not use them for engineering decisions.

The user interface and the design documents are in Brazilian Portuguese.

## ✨ Features

- **3D viewport:** orbit, pan and zoom, preset views, configurable grid, snap-to-grid and XY/XZ/YZ work planes.
- **Modelling:** nodes, 1D elements, materials, sections (area or thickness), nodal loads, prescribed displacements and supports.
- **2D meshing:** 4-node quadrilateral mesh generated inside a convex contour.
- **Readiness checks:** lists everything that is missing before an analysis can start.
- **JSON files:** save and load models, and load result files.
- **Results view:** deformed shape over the original geometry, with a displacement color scale.
- **Log panel:** structured application logs with level filters.

## 🛠️ Technologies

| Layer | Stack |
| --- | --- |
| Interface | Svelte 5, TypeScript, Vite 6, Three.js |
| Desktop shell and IPC | Tauri 2 |
| Backend | Rust (2021 edition), Serde |

## 📋 Requirements

The project is developed and tested on **Windows**. Other platforms have not been tested, and only a Windows icon is bundled.

- [Node.js](https://nodejs.org/) 22.18 or later (the tests import TypeScript files directly)
- [Rust](https://rustup.rs/) 1.90 or later, stable, with the MSVC toolchain
- [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) with the "Desktop development with C++" workload
- [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/), already included in Windows 11

See the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for details.

## 🚀 Getting started

```bash
git clone https://github.com/Salevieno/structural-app.git
cd structural-app/frontend
npm ci
npm run tauri dev
```

The last command starts the Vite server, compiles the backend and opens the application window. The first build takes longer because it compiles all Rust dependencies. No database or external service is needed.

### Try the sample model

1. Click **Carregar arquivo** (load file) and choose [`frontend/docs/structural-model-example.json`](frontend/docs/structural-model-example.json).
2. Set the grid spacing to `10`, the cell size of the sample mesh.
3. Click **Iniciar análise** (start analysis) to see the sample results.

### Other commands

Run these from `frontend/`:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Interface only, at <http://localhost:5173>. Analysis is unavailable in the browser. |
| `npm run tauri -- build --no-bundle` | Release executable at `backend/target/release/backend.exe` |
| `npm test` | Frontend unit tests |
| `npm run check` | Svelte and TypeScript checks |

Run these from `backend/`:

| Command | Purpose |
| --- | --- |
| `cargo test` | Backend tests |
| `cargo fmt --check` | Formatting check |
| `cargo clippy --all-targets` | Lints |

## 🗂️ Project structure

```text
structural-app/
├── frontend/
│   ├── src/App.svelte       # layout, model state and UI flows
│   ├── src/lib/domain/      # model types, meshing, degrees of freedom, readiness
│   ├── src/lib/services/    # analysis, import and export
│   ├── src/lib/viewport/    # Three.js scene
│   └── docs/                # specification, decisions, roadmap, sample files
├── backend/
│   ├── src/lib.rs           # Tauri commands and sample results
│   ├── src/*/               # empty skeleton of the planned FEM modules
│   ├── tauri.conf.json      # desktop configuration
│   └── docs/                # specification, decisions, roadmap, data contract
└── AGENTS.md                # guidelines for AI coding agents
```

## 📍 Project status

Under active development (version 0.1.0). The next major milestone is the analysis core: a 1D truss element first, then a 4-node rectangular plate. See the [backend roadmap](backend/docs/ROADMAP.md) and the [frontend roadmap](frontend/docs/ROADMAP.md).

## 🤝 Contributing

1. Fork the repository or create a branch from `main`, for example `feat/my-change`.
2. Make a focused change. Check the roadmaps and the decision records ([backend](backend/docs/DECISIONS.md), [frontend](frontend/docs/DECISIONS.md)) first.
3. Run the tests and checks listed above.
4. Open a pull request describing what changed and how you verified it.

Please open an issue before proposing element formulations, units or sign conventions, as these need to be agreed on first.

## 📄 License

Released under the [MIT License](LICENSE).
