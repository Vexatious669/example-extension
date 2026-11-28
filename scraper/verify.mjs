import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { transpile } from '@bytecodealliance/jco-transpile';
import { fileURLToPath } from 'node:url';

const settings = JSON.parse(await readFile(new URL('src/provider.json', import.meta.url), 'utf8'));
const root = new URL('./.verify/' + settings.id + '/', import.meta.url);
await mkdir(root, { recursive: true });
const { files } = await transpile(fileURLToPath(new URL(settings.id + '.wasm', import.meta.url)), { name: 'provider', map: { 'anilili:provider/host@1.0.0': './host.js' } });
await Promise.all(Object.entries(files).map(async ([name, bytes]) => { const path = new URL(name, root); await mkdir(new URL('./', path), { recursive: true }); await writeFile(path, bytes); }));
const fixture = `export let count=0; export function log() {} export function cacheGet() {} export function cacheSet() {} export function http() { throw new Error('unexpected fallback'); } export function browserFetch(origin, request) { count++; const title=request.url.includes('s=')||request.url.includes('/search'); const html=title?'<a href="${settings.base + settings.fixture}">sample title episode 2</a>':'<script>var player={file:"https://cdn.example/master.m3u8?token=signed"};</script>'; return {status:200,headers:[],body:[...new TextEncoder().encode(html)]}; }`;
await writeFile(new URL('host.js', root), fixture);
const provider = await import(new URL('provider.js', root));
assert.equal(provider.info().name, settings.name);
const servers = provider.servers({ titles: ['sample title'], episode: 2, dub: false, anilistId: 1, malId: undefined });
assert.equal(servers[0]?.streams[0]?.url, 'https://cdn.example/master.m3u8?token=signed');
assert.equal(servers[0]?.streams[0]?.format, 'hls');
assert.deepEqual(provider.servers({ titles: [], episode: 2, dub: false, anilistId: 1, malId: undefined }), []);
console.log('component runtime verified: ' + settings.id);
