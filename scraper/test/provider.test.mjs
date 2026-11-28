import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { createprovider } from '../src/engine.js';

const settings = JSON.parse(readFileSync(new URL('../src/provider.json', import.meta.url), 'utf8'));
const config = { id: 'fixture', name: 'fixture', base: 'https://fixture.example', hosts: ['fixture.example'], search: ['/?s={query}'], pages: ['/watch/', '/series/'] };
const query = { titles: ['Sample Title'], episode: 2, dub: false, anilistId: 1 };
const search = 'https://fixture.example/?s=Sample%20Title';
const page = 'https://fixture.example/watch/sample-title-episode-2/';
const result = '<a href="/watch/sample-title-episode-2/">Sample Title Episode 2</a>';
const playlist = 'https://cdn.example/master.m3u8?token=secret&expires=99';

function response(html, status = 200) { return { status, body: [...new TextEncoder().encode(html)], headers: [] }; }
function setup(pages, options = {}, conf = config) { const calls = [], logs = []; const transport = (browser, request) => { calls.push({ browser, request }); if (options.failure) throw new Error('offline'); if (browser && options.browserblocked) return response('denied', 403); return response(pages[request.url] ?? 'missing', request.url in pages ? 200 : 404); }; return { calls, logs, provider: createprovider(conf, { browserFetch: (origin, request) => transport(true, request), http: request => transport(false, request), log: message => logs.push(message) }) }; }
function run(html, extra = {}, options = {}) { const fixture = setup({ [search]: result, [page]: html, ...extra }, options); return { ...fixture, servers: fixture.provider.servers(query) }; }

test('configuration has a stable identity and distinct search endpoints', () => { assert.ok(settings.id && settings.name); assert.ok(settings.hosts.includes(new URL(settings.base).hostname)); assert.ok(settings.search.every(path => path.includes('{query}'))); });
test('browser transport runs before http and sends browser headers', () => { const fixture = run('<video src="' + playlist + '"></video>'); assert.equal(fixture.calls[0].browser, true); assert.equal(fixture.servers[0].streams[0].format, 'hls'); assert.ok(fixture.calls[0].request.headers.some(([name]) => name === 'Sec-CH-UA')); });
test('http fallback remains available after browser errors', () => { const fixture = run('<source src="' + playlist + '">', {}, { browserblocked: true }); assert.equal(fixture.servers.length, 1); assert.equal(fixture.calls[1].browser, false); });
test('signed source queries survive entity decoding', () => { assert.equal(run('<source src="https://cdn.example/master.m3u8?token=secret&amp;expires=99">').servers[0].streams[0].url, playlist); });
test('jwplayer file preserves spaces by percent encoding', () => { assert.equal(run('<script>jwplayer("x").setup({file:"https://cdn.example/Sample Title.mp4"})</script>').servers[0].streams[0].url, 'https://cdn.example/Sample%20Title.mp4'); });
test('json-ld accepts only video objects', () => { const html = '<script type="application/ld+json">' + JSON.stringify({ '@type': 'VideoObject', contentUrl: playlist }) + '</script>'; assert.equal(run(html).servers[0].streams[0].url, playlist); assert.deepEqual(run('<script type="application/ld+json">{"@type":"ImageObject","contentUrl":"https://cdn.example/a.jpg"}</script>').servers, []); });
test('moon flashvars preserve all distinct quality URLs', () => { assert.equal(run("<script>var flashvars={video_url:'https://cdn.example/a.mp4',video_alt_url:'https://cdn.example/b.mp4'};</script>").servers[0].streams.length, 2); });
test('world previews and analytics frames are excluded', () => { const html = '<iframe src="https://www.googletagmanager.com/ns.html"></iframe><script>var x={previewUrl:"https://cdn.example/preview.mp4",hlsUrl:"' + playlist + '"}</script>'; assert.equal(run(html).servers[0].streams.length, 1); });
test('relative iframe is returned explicitly as embed', () => { const item = run('<iframe src="/embed/12"></iframe>').servers[0].streams[0]; assert.equal(item.url, 'https://fixture.example/embed/12'); assert.equal(item.format, 'embed'); });
test('lazy watch player is fetched with its parent referer', () => { const fixture = run('<iframe data-primary-player-url="/player/12/"></iframe>', { 'https://fixture.example/player/12/': '<script>file:"' + playlist + '"</script>' }); assert.equal(fixture.servers[0].streams[0].url, playlist); assert.ok(fixture.calls.find(call => call.request.url.endsWith('/player/12/')).request.headers.some(([name, value]) => name === 'Referer' && value === page)); });
test('astra watch page uses data-watch instead of script template iframes', () => { const conf = { ...config, watch: true }, fixture = setup({ [search]: result, [page + '?watch=1']: '<li data-watch="https://embed.example/e/12">server</li>' }, {}, conf); assert.equal(fixture.provider.servers(query)[0].streams[0].url, 'https://embed.example/e/12'); });
test('episode one does not match episode twelve', () => { const fixture = setup({ [search]: '<a href="/watch/sample-title-episode-12/">Sample Title Episode 12</a>' }); assert.deepEqual(fixture.provider.servers({ ...query, episode: 1 }), []); });
test('series pages select the requested episode, not the first result', () => { const fixture = setup({ [search]: '<a href="/series/sample-title/">Sample Title</a>', 'https://fixture.example/series/sample-title/': '<a href="/watch/sample-title-episode-1/">Episode 1</a>' + result, [page]: '<source src="' + playlist + '">' }); assert.equal(fixture.provider.servers(query)[0].streams[0].url, playlist); });
test('unrelated results and unavailable dubs return nothing', () => { assert.deepEqual(setup({ [search]: '<a href="/watch/another-show-episode-2/">Another Show</a>' }).provider.servers(query), []); assert.deepEqual(setup({ [search]: result }).provider.servers({ ...query, dub: true }), []); });
test('network exceptions and challenge pages never escape', () => { const failed = setup({}, { failure: true }); assert.deepEqual(failed.provider.servers(query), []); assert.ok(failed.logs.length); const blocked = setup({ [search]: '<title>Just a moment...</title>' + result }); assert.deepEqual(blocked.provider.servers(query), []); });
test('malformed input and malformed player data return empty results', () => { assert.deepEqual(setup({}).provider.servers(null), []); assert.deepEqual(run('<script type="application/ld+json">{bad json}</script>').servers, []); assert.deepEqual(run('<iframe src="javascript:alert(1)"></iframe>').servers, []); });
test('duplicate sources are removed', () => { assert.equal(run('<video src="' + playlist + '"><source src="' + playlist + '"></video>').servers[0].streams.length, 1); });
test('moon advertising video is not an episode stream', () => { assert.deepEqual(run('<video class="ad-video" src="https://cloudnet.hentai-moon.com/candyai/hm_nat_3.mp4"></video>').servers, []); });
