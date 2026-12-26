// node worker.test.mjs
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('./worker.js', import.meta.url), 'utf8');
const worker = (await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'))).default;
let writes = 0;
globalThis.fetch = async (u, o = {}) => {
  if (o.method === 'PUT') writes++;
  return new Response(JSON.stringify({ sha: 'a', commit: { sha: 'c' }, content: { sha: 'd' } }), { status: 200 });
};
const env = { GITHUB_TOKEN: 't', EDIT_KEY: 'right-key' };
const post = async (path, body, e = env) => (await worker.fetch(new Request('https://w' + path, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }), e)).status;
let bad = 0;
const is = (name, got, want) => { if (got !== want) bad++; console.log(got === want ? 'PASS' : 'FAIL', name, got); };
is('publish, no key', await post('/publish', { content: 'x' }), 401);
is('publish, wrong key', await post('/publish', { content: 'x', key: 'admin' }), 401);
is('upload, no key', await post('/upload', { path: 'projects/a.png', content: 'x' }), 401);
is('non-string key', await post('/publish', { content: 'x', key: { a: 1 } }), 401);
is('broken body', await post('/publish', '{'), 401);
is('no password set on server', await post('/publish', { content: 'x', key: 'right-key' }, { GITHUB_TOKEN: 't' }), 503);
is('nothing written so far', writes, 0);
is('auth, right key', await post('/auth', { key: 'right-key' }), 200);
is('publish, right key', await post('/publish', { content: 'x', key: 'right-key' }), 200);
is('upload, right key', await post('/upload', { path: 'projects/a.png', content: 'x', key: 'right-key' }), 200);
is('upload outside folders', await post('/upload', { path: 'js/main.js', content: 'x', key: 'right-key' }), 403);
is('both writes made', writes, 2);
process.exit(bad ? 1 : 0);
