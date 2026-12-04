# AniLife Providers

A collection of AniLife WASM provider extensions for multiple anime streaming sites, written in Rust with `wit-bindgen` and the `anilili:provider@1.0.0` WIT contract.

## Architecture

Every provider is a native Rust component built for `wasm32-unknown-unknown` and wrapped with `wasm-tools component new`. No JavaScript engine is embedded, so components are **~110 KB** instead of ~12 MB.

```toml
[profile.release]
opt-level = "s"
lto = true
codegen-units = 1
strip = true
panic = "abort"
```

The only imports are the AniLife host functions. `wasi:http`, `wasi:sockets`, and the rest of `wasi:cli`/`wasi:io` are absent because the target is not a WASI triple; the previous JS runtime imported `wasi:http`, which triggered the host allocator crash.

```
world root {
  import anilili:provider/types@1.0.0;
  import anilili:provider/host@1.0.0;
  export info: func() -> provider-info;
  export servers: func(query: query) -> result<list<server>, string>;
}
```

No crate beyond `wit-bindgen` is linked. Regex and `serde_json` were removed: matching uses `str` methods and a ~90-line reader for the provider configuration.

## Providers

Each provider lives on its own branch. The configuration in `scraper/src/provider.json` is compiled in with `include_str!`; some sites also need provider-specific extraction logic in `src/scraper.rs`.

This experimental AnimePahe branch targets `animepahe.ch` and uses the site's series and episode pages. It supports the observed Blogger, FlixCloud, and MegaPlay embeds; host playback compatibility must be verified separately. Update the base and host configuration if the site changes domains. This branch is not yet registered in the main build matrix.

On 2026-12-04, a live native-scraper check found three embeds for one episode, 12 unit tests passed, and the 119,133-byte WASM validated. The component and embeds still need playback testing in AniLife; live extraction is not proof of playback.

```bash
cargo test --lib
node scripts/build-wasm.mjs   # needs cargo + wasm-tools on PATH
```

`scripts/build-wasm.mjs` builds the core module, embeds `wit/provider.wit`, produces the component, validates it, rejects `wasi:http`/`wasi:sockets`, and enforces the 500 KB budget.

| Provider | Branch |
|---|---|
| `animesalt.cx` | `add-animesalt-provider` |
| `verani.me` | `verani-me` |
| `latanime.org` | `add-latanime-provider` |
| `animeonline.ninja` | `add-animeonline-provider` |
| `aniwaves.tv` | `add-animewaves-provider` |
| `watchanimeworld.one` | `add-watchanimeworld-provider` |
| `jkanime.net` | `add-jkanime-provider` |
| `gotaku.to` | `feat/provider-gotaku` |
| `animekhor.org` | `feat/provider-animekhor` |
| `animexin.dev` | `feat/provider-animexin` |
| `watchanimeworld.one` | `feat/provider-watchanimeworld` |
| `anihosts.xyz` | `feat/provider-anihost` |
| `kototv.to` | `feat/provider-kototv` |
| `aniwatch.co.at` | `feat/provider-aniwatch` |
| `anime.uniquestream.net` | `feat/provider-uniquestream` |
| `hanime.tv` | `feat/provider-hanime` |
| `lampac` | `feat/provider-lampac` |
| `juro.tv` | `feat/provider-juro` |
| `hentaihand.com` | `feat/provider-hentaihand` |
| `rokuhentai.com` | `feat/provider-rokuhentai` |
| `e-hentai.org` | `feat/provider-ehentai` |
| `hentaiv.net` | `feat/provider-hentaiv` |
| `animeidhentai.com` | `feat/provider-animeidhentai` |
| `hentaihaven.xxx` | `feat/provider-hentaihaven` |
| `hentaiastra.com` | `feat/provider-hentaiastra` |
| `hentai-moon.com` | `feat/provider-hentaimoon` |
| `hentaiworld.tv` | `feat/provider-hentaiworld` |
| `hentaigasm.com` | `feat/provider-hentaigasm` |
| `watchhentai.net` | `feat/provider-watchhentai` |

## Downloads

Open the latest successful [Build All Provider WASMs run](https://github.com/pecta675-ctrl/example-extension/actions/workflows/build-all.yml) for **individual `.wasm` downloads** or **`all-providers.zip`**, containing all providers as flat `.wasm` files with no nested ZIPs.

`.github/providers.json` selects one canonical build per provider, so `main`, `add-build-scripts`, and `add-animesalt-rust-source` never produce duplicate files.

The workflow uses `actions/upload-artifact@v7` with `archive: false`, so the Actions UI and REST API return the raw `.wasm` bytes. `gh run download` still assumes every artifact is a ZIP and fails on the individual files; use the UI, the combined ZIP, or:

```bash
gh api repos/pecta675-ctrl/example-extension/actions/artifacts/<artifact-id>/zip > provider.wasm
```

## ABI

All providers use WIT package `anilili:provider@1.0.0` with host interface `anilili:provider/host@1.0.0`. World `provider` exports `info` and `servers`.

Network access goes through the host `http` and `browser-fetch` functions. `browser-fetch` is tried first for clearance-gated sites; challenges, missing episodes, and transport errors are logged and return an empty server list. Direct media uses `hls` or `mp4`; unresolved player iframes use `embed`.