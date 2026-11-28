import { componentize } from '@bytecodealliance/componentize-js';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('./', import.meta.url);
const settings = JSON.parse(await readFile(new URL('src/provider.json', root), 'utf8'));
const engine = (await readFile(new URL('src/engine.js', root), 'utf8')).replace('export function createprovider', 'function createprovider');
const entry = await readFile(new URL('src/index.js', root), 'utf8');
const source = 'const settings = ' + JSON.stringify(settings) + ';\n' + engine + '\n' + entry;
const wit = await readFile(new URL('wit/provider.wit', root), 'utf8');
const { component } = await componentize(source, wit, { witPath: fileURLToPath(new URL('wit/', root)) });
if (Buffer.from(component).subarray(0, 8).toString('hex') !== '0061736d0d000100') throw new Error('invalid component header');
await writeFile(new URL(settings.id + '.wasm', root), component);
console.log('built ' + settings.id + ': ' + component.length + ' bytes');
