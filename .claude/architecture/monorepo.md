# Monorepo Mechanics

## Workspaces

```json
"workspaces": ["packages/*", "apps/*"]
```

Everything under `packages/` and `apps/` is a workspace member, including the
Tauri scaffold at `apps/grab-url-native-wrapper` (package name
`native-app-wrapper`). Root `npm install` installs it; its Rust/Tauri toolchain
is only required for `tauri` builds — Vitest coverage for its JS helpers runs
without Rust. `pnpm-workspace.yaml` lists the same globs.

## Package manager

**npm.** `packageManager` pins `npm@11.19.1`, the committed lockfile is
`package-lock.json`, and CI runs `npm install` (tests) and `npm ci` (Pages).
`.gitignore` ignores `*lock.json` and then re-includes `package-lock.json` — do
not drop that negation. Without it the file is untracked, `npm ci` has nothing
to install from, and `actions/setup-node`'s `cache: npm` fails the Pages job
before it starts with *"Dependencies lock file is not found"*.

Both workflows that install run `corepack enable npm` first: Node 22's bundled
npm 10 cannot resolve this workspace tree at all (`Cannot read properties of
null (reading 'edgesOut')`).
There is no `.npmrc`: its one key, `package-manager-strict=false`, is a pnpm
setting that npm 11 warns about on every install, so it now lives in
`pnpm-workspace.yaml` as `packageManagerStrict: false`.

A `pnpm-workspace.yaml` exists but there is **no pnpm lockfile**, so pnpm is
tolerated rather than supported. Do not switch, and do not commit a second
lockfile — the lockfile is what CI installs from.

This is the one repo in this family that is not on Bun. `bun x standard-version`
appears in the `ship` script, and `npm-publish.yml` sets up Bun, but installs
and tests are npm.

## Two kinds of package

| Kind | Directories | What "publishing" means |
| --- | --- | --- |
| **Internal** | `grab-api`, `grab-url-cli`, `log-json` (`@grab-url/*`, all `"private": true`) | Never published. Compiled into `grab-url`'s `dist/` by the root build. |
| **Published** | `api2client`, `archiver-web`, `loading-animations`, `quantum-sphere-loading-animation` | Published on their own **and** bundled into a `grab-url` entry |
| **Apps** | `grab-help-docs`, `grab-url-native-wrapper`, `api2ai-mcp-generator` | Private apps under `apps/`; not published as the library |

Consequence: editing `packages/grab-api/src` changes the `grab-url` package.
There is no separate `@grab-url/grab-api` for a consumer to install, so its
"public API" is really `grab-url`'s.

## Turbo

`turbo.json` defines exactly one task:

```json
"build": { "dependsOn": ["^build"], "outputs": ["dist/**", ".next/**"] }
```

Turbo is used for one thing here — building `grab-help-docs`
(`npm run make:docs` → `turbo run build --filter=grab-help-docs`). Everything
else runs through root npm scripts and the single Vite build. Don't reach for
turbo filters expecting the other repos' task graph; it isn't there.

## Tests

Package tests live in **`packages/grab-url/test/`** and run under Vitest through
the same `vite.config.ts` as the library build — so they see the same aliases
and externals the shipped bundle does. There are no per-package test folders
under `packages/*/test` for the shared suite. A new test for
`packages/whatever/src/thing.ts` goes in `packages/grab-url/test/thing.test.ts`.

Coverage (v8) for that suite includes `packages/**/src/**` and excludes `dist`,
`.d.ts`, Svelte sources, `svg/` and `demo/` directories. The Vitest project is
rooted at the **monorepo**, not at `packages/grab-url` — Vitest only
instruments files inside the project root, so rooting it at the package
reported nothing for `grab-api`, `log-json`, `api2client` or `archiver-web`.
That is also why every test imports a sibling package as
`../../<package>/src/...`: the paths are relative to the test file.

The packages report is written to the repository-root `coverage/`, with paths
relative to the repository so Codecov can map them.

Apps that have their own suites keep Vitest + coverage under the app directory
and upload separately in `.github/workflows/test-coverage.yml`:

| App | Suite | Codecov |
| --- | --- | --- |
| `apps/grab-help-docs` | `test/*.test.ts(x)` over code-graph | flag `grab-help-docs` |
| `apps/grab-url-native-wrapper` | `test/*.test.mjs` over `bin/` + `scripts/` | flag `native-app-wrapper` |
| `apps/api2ai-mcp-generator` | none | ignored in `codecov.yml` |

```bash
npm run test
npm run test:coverage    # what CI runs (turbo over workspaces with the script)
npm run test:ui
```

`packages/grab-url-cli`'s `npm run test:cli` hits the network and downloads a
large file. It is a smoke test, not part of the suite — don't wire it into CI.

## `postinstall` downloads yt-dlp — in `grab-url-cli`, not the library

`packages/grab-url-cli/scripts/install-yt-dlp.mjs --postinstall` runs when
`grab-url-cli` is installed. Installing the `grab-url` library downloads
nothing. If a CLI install appears to hang or fails behind a proxy, that is where
to look:

```bash
cd packages/grab-url-cli
npm run ytdlp            # force a re-download
npm run ytdlp:sidecar    # fetch the sidecar binary for a packaged app
```
