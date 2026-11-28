import { http, browserFetch, log } from 'anilili:provider/host@1.0.0';

const provider = createprovider(settings, { http, browserFetch, log });

export function info() { return provider.info(); }
export function servers(query) { return provider.servers(query); }
