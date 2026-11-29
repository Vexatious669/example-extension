# AniLife Providers

A collection of AniLife WASM provider extensions for multiple anime streaming sites, built with JavaScript ComponentizeJS (`@bytecodealliance/componentize-js@0.23.0`) and the `anilili:provider@1.0.0` WIT contract.

Each provider lives on its own branch and compiles to a `.wasm` component via the GitHub Action workflow (`.github/workflows/build-all.yml`). `.github/providers.json` selects one canonical JS/WASM build for each provider; `main`, legacy build-helper branches, and alternate Rust builds are not duplicate downloads.

## Downloads

Open the latest successful [Build All Provider WASMs run](https://github.com/pecta675-ctrl/example-extension/actions/workflows/build-all.yml) for **individual `.wasm` downloads** or **`all-providers.zip`**, containing all providers as flat `.wasm` files with no nested ZIPs. The workflow run's summary also links to the combined ZIP.

Pushes to `main` and manual runs on `main` build the canonical providers. Rust remains a validation-only build; only the canonical JS component is published. Provider branch pushes do not start redundant all-provider builds; run the workflow on `main` after merging a provider change.

The workflow uses `actions/upload-artifact@v7` with `archive: false` for each `.wasm` and the combined ZIP, so downloads are not wrapped in extra archives. `actions/download-artifact@v8` collects the raw components for bundling after the builds and Rust checks pass. Downloads are retained for seven days. Historical workflow runs keep their previous artifact layout.

Each provider appears exactly once: `animesalt.wasm` comes from `add-animesalt-provider` only, and `main` no longer produces a duplicate provider build. Individual artifacts are stored and served uncompressed, so the Actions UI and the REST API return the raw `.wasm` bytes.

`gh run download` still assumes every artifact is a ZIP, so it fails on the individual `.wasm` artifacts. Use the Actions UI, download the combined `all-providers.zip` (which `gh run download` handles), or fetch one file directly:

```bash
gh api repos/pecta675-ctrl/example-extension/actions/artifacts/<artifact-id>/zip > provider.wasm
```

## Providers

| Anime Site | GitHub Branch | Live Site |
|---|---|---|
| `animesalt.cx` | [add-animesalt-provider](https://github.com/pecta675-ctrl/example-extension/tree/add-animesalt-provider) | [animesalt.cx](https://animesalt.cx/) |
| `verani.me` | [verani-me](https://github.com/pecta675-ctrl/example-extension/tree/verani-me) | [verani.me](https://verani.me/) |
| `latanime.org` | [add-latanime-provider](https://github.com/pecta675-ctrl/example-extension/tree/add-latanime-provider) | [latanime.org](https://latanime.org/) |
| `animeonline.ninja` | [add-animeonline-provider](https://github.com/pecta675-ctrl/example-extension/tree/add-animeonline-provider) | [animeonline.ninja](https://ver2.animeonline.ninja/) |
| `aniwaves.tv` | [add-animewaves-provider](https://github.com/pecta675-ctrl/example-extension/tree/add-animewaves-provider) | [aniwaves.tv](https://aniwaves.tv/) |
| `watchanimeworld.one` | [add-watchanimeworld-provider](https://github.com/pecta675-ctrl/example-extension/tree/add-watchanimeworld-provider) | [watchanimeworld.one](https://watchanimeworld.one/) |
| `jkanime.net` | [add-jkanime-provider](https://github.com/pecta675-ctrl/example-extension/tree/add-jkanime-provider) | [jkanime.net](https://jkanime.net/) |
| `hanime.tv` | [feat/provider-hanime](https://github.com/pecta675-ctrl/example-extension/tree/feat/provider-hanime) | [hanime.tv](https://hanime.tv/) |
| `lampac` | [feat/provider-lampac](https://github.com/pecta675-ctrl/example-extension/tree/feat/provider-lampac) | [lampac.top](https://lampac.top/) |
| `juro.tv` | [feat/provider-juro](https://github.com/pecta675-ctrl/example-extension/tree/feat/provider-juro) | [juro.tv](https://juro.tv/) |
| `hentaihand.com` | [feat/provider-hentaihand](https://github.com/pecta675-ctrl/example-extension/tree/feat/provider-hentaihand) | [hentaihand.com](https://hentaihand.com/) |
| `rokuhentai.com` | [feat/provider-rokuhentai](https://github.com/pecta675-ctrl/example-extension/tree/feat/provider-rokuhentai) | [rokuhentai.com](https://rokuhentai.com/) |
| `e-hentai.org` | [feat/provider-ehentai](https://github.com/pecta675-ctrl/example-extension/tree/feat/provider-ehentai) | [e-hentai.org](https://e-hentai.org/) |
| `hentaiv.net` | [feat/provider-hentaiv](https://github.com/pecta675-ctrl/example-extension/tree/feat/provider-hentaiv) | [hentaiv.net](https://hentaiv.net/) |
| `animeidhentai.com` | [feat/provider-animeidhentai](https://github.com/pecta675-ctrl/example-extension/tree/feat/provider-animeidhentai) | [animeidhentai.com](https://animeidhentai.com/) |
| `hentaihaven.xxx` | [feat/provider-hentaihaven](https://github.com/pecta675-ctrl/example-extension/tree/feat/provider-hentaihaven) | [hentaihaven.xxx](https://hentaihaven.xxx/) |

Inline reference:

* `animesalt.cx` -> [add-animesalt-provider](https://github.com/pecta675-ctrl/example-extension/tree/add-animesalt-provider) [animesalt.cx](https://animesalt.cx/)
* `verani.me` -> [verani-me](https://github.com/pecta675-ctrl/example-extension/tree/verani-me) [verani.me](https://verani.me/)
* `latanime.org` -> [add-latanime-provider](https://github.com/pecta675-ctrl/example-extension/tree/add-latanime-provider) [latanime.org](https://latanime.org/)
* `animeonline.ninja` -> [add-animeonline-provider](https://github.com/pecta675-ctrl/example-extension/tree/add-animeonline-provider) [animeonline.ninja](https://ver2.animeonline.ninja/)
* `aniwaves.tv` -> [add-animewaves-provider](https://github.com/pecta675-ctrl/example-extension/tree/add-animewaves-provider) [aniwaves.tv](https://aniwaves.tv/)
* `watchanimeworld.one` -> [add-watchanimeworld-provider](https://github.com/pecta675-ctrl/example-extension/tree/add-watchanimeworld-provider) [watchanimeworld.one](https://watchanimeworld.one/)
* `jkanime.net` -> [add-jkanime-provider](https://github.com/pecta675-ctrl/example-extension/tree/add-jkanime-provider) [jkanime.net](https://jkanime.net/)
* `hanime.tv` -> [feat/provider-hanime](https://github.com/pecta675-ctrl/example-extension/tree/feat/provider-hanime) [hanime.tv](https://hanime.tv/)
* `lampac` -> [feat/provider-lampac](https://github.com/pecta675-ctrl/example-extension/tree/feat/provider-lampac) [lampac.top](https://lampac.top/)
* `juro.tv` -> [feat/provider-juro](https://github.com/pecta675-ctrl/example-extension/tree/feat/provider-juro) [juro.tv](https://juro.tv/)
* `hentaihand.com` -> [feat/provider-hentaihand](https://github.com/pecta675-ctrl/example-extension/tree/feat/provider-hentaihand) [hentaihand.com](https://hentaihand.com/)
* `rokuhentai.com` -> [feat/provider-rokuhentai](https://github.com/pecta675-ctrl/example-extension/tree/feat/provider-rokuhentai) [rokuhentai.com](https://rokuhentai.com/)
* `e-hentai.org` -> [feat/provider-ehentai](https://github.com/pecta675-ctrl/example-extension/tree/feat/provider-ehentai) [e-hentai.org](https://e-hentai.org/)
* `hentaiv.net` -> [feat/provider-hentaiv](https://github.com/pecta675-ctrl/example-extension/tree/feat/provider-hentaiv) [hentaiv.net](https://hentaiv.net/)
* `animeidhentai.com` -> [feat/provider-animeidhentai](https://github.com/pecta675-ctrl/example-extension/tree/feat/provider-animeidhentai) [animeidhentai.com](https://animeidhentai.com/)
* `hentaihaven.xxx` -> [feat/provider-hentaihaven](https://github.com/pecta675-ctrl/example-extension/tree/feat/provider-hentaihaven) [hentaihaven.xxx](https://hentaihaven.xxx/)

## Build

### Browser-backed providers

| provider | branch | extraction |
|---|---|---|
| hentaiastra.com | `feat/provider-hentaiastra` | `?watch=1`, `data-watch` player URLs |
| hentaihaven.xxx | `feat/provider-hentaihaven` | `/search/?q=`, `/watch/{series}/episode-{n}/`, VideoObject content URL |
| hentai-moon.com | `feat/provider-hentaimoon` | `/search/{query}/`, KVS `video_url` and alternative quality URLs |
| hentaiworld.tv | `feat/provider-hentaiworld` | `/search?q=`, `/series/` episode navigation, `hlsUrl` and `mp4Url` |
| hentaigasm.com | `feat/provider-hentaigasm` | `/?s=`, JWPlayer setup `file` and `sources` |
| watchhentai.net | `feat/provider-watchhentai` | `/?s=`, lazy primary/alternate player URLs, JSON-LD and JWPlayer sources |

These branches use the existing `browser-fetch(origin, request)` host import before an HTTP fallback. The ABI does not expose JavaScript evaluation, waits, or DOM access; rendering and clearance depend on the host implementation. Challenges, missing episodes, and transport errors are logged and return an empty server list. No clearance cookies or credentials are embedded.

`scraper/src/provider.json` selects the provider, while `scraper/src/engine.js` handles title/episode matching and bounded extraction. Run `npm test`, `npm run build`, and `npm run verify` inside `scraper`. The last command instantiates the compiled component with fixture host imports and checks the ABI and source extraction. Direct media uses `hls` or `mp4`; unresolved player iframes use `embed`, which requires host support and is not a claim of direct playback.

`src/lib.rs` exports the same WIT interface using a native Rust fallback scraper in `src/scraper.rs`, sharing the provider configuration. Rust does not execute JavaScript: the two build paths are alternatives, not an invented JS host import. Run `cargo test --lib` and `cargo build --release --target wasm32-wasip2` to verify the Rust component. CI artifacts continue to use the established JS component build.

Each provider branch contains `scraper/build.mjs` (and `build.sh`/`build.bat` helpers). To build a provider manually:

```bash
cd scraper
npm install @bytecodealliance/componentize-js@0.23.0 @bytecodealliance/jco-transpile@0.23.0 --save-dev
node build.mjs
```

The output is `<provider>.wasm` (verified wasm magic bytes `00 61 73 6d 0d 00 01 00`). Import that `.wasm` file into AniLife.

## ABI

All providers use the WIT package `anilili:provider@1.0.0` with host interface `anilili:provider/host@1.0.0`. World `provider` exports `info` and `servers`.

Note: `jkanime.net` is protected by Cloudflare over plain HTTP, so its provider relies on the host `browser-fetch` function rather than `http`.
