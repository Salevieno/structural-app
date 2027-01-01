# Agent guidelines

Instructions for AI coding agents working in this repository. See [README.md](README.md) for setup and the full command list.

## Project

Single desktop application for FEM structural analysis: a Svelte interface and a Rust backend in the same Tauri 2 process, communicating over IPC. There is no database, server or remote service.

**Current state:** modelling, meshing, file import/export and results display work. The solver does not exist. `run_analysis` in `backend/src/lib.rs` validates the request's nodes and returns `frontend/docs/structural-results-example.json` with its node data replaced. These values are mock data; never describe them as a real analysis.

## Layout

| Path | Content |
| --- | --- |
| `frontend/src/App.svelte` | Layout, model state and UI flows |
| `frontend/src/lib/domain/` | Model types, meshing, degrees of freedom, readiness, result display; no UI code |
| `frontend/src/lib/services/` | Analysis, import and export; the only place that calls Tauri |
| `frontend/src/lib/viewport/` | Three.js scene; receives data and emits events |
| `frontend/src/lib/logging/` | Central logger |
| `backend/src/lib.rs` | Tauri commands, mock result and Rust tests |
| `backend/src/{structure,elements,assembly,solver,analysis}*` | Intentionally empty skeleton of the planned FEM modules, not declared in `lib.rs`. Keep it as a reference; do not delete it as dead code |
| `*/docs/` | `ROADMAP`, `DECISIONS`, `ARCHITECTURE` and specifications, in Portuguese |

Read the docs relevant to the task before changing code. `backend/docs/` mostly describes the **planned** design; check the code to see what exists.

## Commands

Frontend (from `frontend/`, Node 22.18+): `npm ci`, `npm test`, `npm run check`, `npm run build`, `npm run tauri dev`.

Backend (from `backend/`, stable Rust 1.90+): `cargo fmt --check`, `cargo clippy --all-targets`, `cargo test`.

Run the checks for every side you touched. Passing builds do not prove mathematical correctness.

## Conventions

- User-facing text, logs and docs are in Portuguese; identifiers are in English. The README and this file are in English.
- TypeScript is strict. Avoid `any`; use `unknown` and validate explicitly.
- Use relative imports with the `.ts` extension in modules that tests load at runtime: Node runs them without a bundler. Type-only imports may omit it.
- Frontend tests sit next to the code as `*.test.mjs` and are discovered automatically. Rust tests are in `lib.rs`.
- Log through `lib/logging`, not `console.*`, with stable event names (see `frontend/docs/LOGGING.md`). Never log whole models or matrices, or log on every rendered frame.
- Keep controls labelled, keyboard-accessible and with visible focus.
- External JSON is `camelCase`; Rust may use `snake_case` through Serde.
- In Rust, return contextual errors. Do not use `unwrap()` or `expect()` on user input, and reject non-finite numbers.

## Adding a feature

1. Find the matching roadmap stage and implement only what was requested. Do not start later stages or add more empty placeholder files. When a stage needs a skeleton module, fill in the existing file and declare it in `lib.rs`.
2. Put domain rules in `lib/domain/` and IPC or file access in `lib/services/`, with tests. Keep `App.svelte` for wiring; extract components instead of growing it.
3. Update the affected docs in the same change.

## Cross-cutting changes

- **Analysis contract:** in use, it is defined by `services/analysis/contracts.ts`, `services/resultsImport/index.ts` and `backend/src/lib.rs`. Change them together, along with `backend/input.json`, the samples in `frontend/docs/` and the tests. `backend/docs/DATA_CONTRACTS.md` describes a planned version.
- **Sample files are code dependencies:** `lib.rs` embeds `structural-results-example.json` and its tests embed `backend/input.json`. Do not move or rename them without updating it.
- **Saved models:** `modelExport` and `modelImport` must stay able to round-trip, and existing files must still load.

## Engineering constraints

- Never invent units, signs, local axes, element formulations or material data. If a decision is missing, stop and ask. Open items are listed as `P-00x` in `backend/docs/DECISIONS.md`.
- Do not assume six degrees of freedom per node, and do not add artificial stiffness to hide a mechanism or singular matrix.
- No structural analysis in the frontend. The backend is the authority on engineering validation.
- FEM code must be usable and testable without Tauri or the UI. The planned root module is `structure.rs`, not `model.rs`.
- Element formulations need analytical or independent benchmark tests.
- Implement one solver, following `DECISIONS.md`; do not add several for comparison.
- Use stable Rust, and justify any new dependency (need, compatibility and license).

## When finishing

Report the files changed, the commands run with their results, and any limitations or open decisions.
