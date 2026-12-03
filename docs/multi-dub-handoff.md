# Handoff: multi-dub support in AniLife

Audience: the agent working on the Kotlin `AniLife` app and the `anilili:provider` ABI.

## Problem

Today `server.dub` is `bool`:

```wit
record server {
    name: string,
    dub: bool,
    headers: list<tuple<string, string>>,
    streams: list<media-stream>,
}
```

That encodes a two-way choice: original audio vs one "dub". Real providers now expose several audio tracks per episode. WatchAnimeWorld, for example, ships seven:

```json
"ready": { "hin": "...", "tam": "...", "tel": "...", "ben": "...", "mal": "...", "eng": "...", "jpn": "..." },
"lang":  { "hin": {"name": "Hindi", "short": "HI"}, "tam": {"name": "Tamil", "short": "TA"} }
```

Hindi, Tamil, Telugu, Bengali, Malayalam, English, Japanese. A `bool` cannot express that, so users cannot pick Tamil vs Hindi, and providers cannot say "this server is Tamil".

## What providers do today (workaround)

`feat/provider-watchanimeworld` emits one `server` per audio track and puts the language in the name:

```
WatchAnimeWorld [Hindi]    dub=true
WatchAnimeWorld [Tamil]    dub=true
WatchAnimeWorld [Telugu]   dub=true
WatchAnimeWorld [English]  dub=false
WatchAnimeWorld [Japanese] dub=false
```

This works with the current host: each entry is a selectable server. It is lossy — the language is unstructured text, so the UI cannot filter, sort, or remember a preference, and `dub` lies for `eng`/`jpn` because both are "original".

## Recommended ABI change

Implemented on `feat/provider-kototv` as an **additive** export, so existing hosts keep working unchanged:

```wit
record subtitle {
    url: string,
    lang: string,
    label: option<string>,
    default: bool,
}

record media-stream-v2 {
    url: string,
    quality: option<string>,
    format: string,
    language: option<string>,
    subtitles: list<subtitle>,
}

record server-v2 {
    name: string,
    dub: bool,
    headers: list<tuple<string, string>>,
    streams: list<media-stream-v2>,
}

world provider {
    export info: func() -> provider-info;
    export servers: func(query: query) -> result<list<server>, string>;
    export servers-v2: func(query: query) -> result<list<server-v2>, string>;
}
```

`servers` is unchanged and still returns the v1 shape, so a host that has not adopted v2 keeps working. A host opts in by calling `servers-v2` and reading `language` / `subtitles`.

KotoTV returns, for the same episode:

```
KotoTV [Sub]  language="ja"  subtitles=[{url:"…/eng-2.vtt", lang:"en", default:true}]
KotoTV [Dub]  language="en"  subtitles=[{url:"…/eng-2.vtt", lang:"en", default:true}]
```

Subtitle URLs are plain `.vtt` files served from the same CDN as the playlist, so the host can hand them straight to its player.

Rules:

1. `language` is a BCP-47 primary subtag (`hi`, `ta`, `te`, `bn`, `ml`, `en`, `ja`). Providers must lowercase it.
2. `dub` stays `true` only for non-original audio. `eng`/`jpn` on an anime are `original`, so `dub=false`.
3. Unknown language: omit `language` rather than guessing. The host must treat missing as "unspecified", not as error.
4. `name` becomes display-only and must never be parsed for language.

Because WIT records are structural, adding fields is a breaking change for existing components. Two migration options:

- **Preferred:** add a new export `servers-v2` returning `list<server-v2>` and keep `servers` as a thin wrapper. Old components keep working.
- **Alternative:** bump the package to `anilili:provider@2.0.0` and cut over once all providers are rebuilt.

## Query side

Selection also needs a language, not a bool:

```wit
record query {
    anilist-id: u32,
    mal-id: option<u32>,
    titles: list<string>,
    episode: f64,
    dub: bool,
    language: option<string>,        // preferred audio track
    fallback-language: option<string>, // e.g. "en"
}
```

Provider contract:

1. If `language` is set, return servers for that track first. Do not filter out other tracks; the host may still offer them.
2. If `language` is unset, behave exactly as today (`dub` decides original vs dubbed).
3. If the requested language is unavailable, fall back to `fallback-language`, then to original, and log which happened.

## Host behaviour

1. **Selection:** match `server.language` exactly, then by primary subtag (`ta-IN` matches `ta`), then fall back.
2. **UI:** show a language chip from `language`, not from `name`. Group servers by `audio-kind`.
3. **Preference:** persist per profile (`anime.language`), default from device locale, and apply on every episode.
4. **Continuity:** when auto-advancing, keep the same language. If the next episode lacks it, show a one-line notice and continue with the fallback rather than silently switching.
5. **Do not** treat `dub=true` as "English". Dubbed can be any language.
6. **Dedup:** multiple servers may map to the same language (Hindi on two hosts). Keep both; disambiguate by `name`.

## Provider checklist

When a site exposes multiple audio tracks (watchanimeworld's `/dub-player/t/{id}/` `CONFIG.ready` is one example):

1. Emit one `server` per track, in a stable order (original first, then alphabetical by language).
2. Set `language` from the site's own code map, mapping to BCP-47 (`hin`→`hi`, `tam`→`ta`, `tel`→`te`, `ben`→`bn`, `mal`→`ml`, `eng`→`en`, `jpn`→`ja`).
3. Set `audio-kind` to `original` for the show's native audio, `dub` otherwise.
4. Keep `dub` consistent with `audio-kind` for older hosts.
5. Put the human label in `name`, e.g. `WatchAnimeWorld [Tamil]`, using the site's display name.
6. Log when a track exists but the player URL is missing, instead of dropping it silently.

## Reference implementation

`feat/provider-watchanimeworld` (`src/scraper.rs`) parses the audio menu and builds one server per track:

```text
GET  /?s={title}                       -> /series/{slug}/
GET  /series/{slug}/                   -> /episode/{slug}-{season}x{episode}/
GET  /episode/{slug}-{season}x{ep}/    -> /dub-player/t/{id}/
GET  /dub-player/t/{id}/               -> CONFIG.ready + CONFIG.lang
     stream = CONFIG.prefix + ready[code]
```

Fallback when the audio menu is absent: `play.zephyrix.org/video/{id}` → POST `player/index.php?data={id}&do=getVideo` → `securedLink`.

## Acceptance tests

1. Query `{language:"ta", dub:false}` against watchanimeworld: first server has `language="ta"`.
2. Same query with an unavailable language: falls back to original and logs it.
3. Old host (no `language` field) still sees selectable servers and can play each.
4. Auto-advance keeps the chosen language for episode N+1.
5. `dub=true` never implies English anywhere in UI or analytics.