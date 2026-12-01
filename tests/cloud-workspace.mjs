import assert from 'node:assert/strict';

const userId = 'c1b01929-57c4-4e71-9523-1ad2435cd4b1';
const recoveryKey = 'horizon-cloud-pending:' + userId;
const local = new Map();
const messages = [];
let row = null;
let beforeWrite;
const clone = value => JSON.parse(JSON.stringify(value));
globalThis.window = { addEventListener() {} };
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: key => local.get(key) ?? null,
    setItem: (key, value) => local.set(key, value),
    removeItem: key => local.delete(key),
  },
});
globalThis.fetch = async (input, options) => {
  const url = new URL(input);
  assert.match(url.pathname, /\/rest\/v1\/project_workspaces$/);
  let result = row;
  if (options.method !== 'GET') {
    await beforeWrite?.();
    const expected = url.searchParams.get('revision');
    if ((row ? 'eq.' + row.revision : null) === expected) row = result = JSON.parse(options.body);
    else result = null;
  }
  return Response.json(result ? [clone(result)] : []);
};
const {openWorkspace} = await import('../src/supabase.js');
const open = () => openWorkspace(userId, message => messages.push(message));
const makeState = id => ({draft: {idea:id}, projects:[{id}]});
async function until(condition) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (condition()) return;
    await new Promise(resolve => setImmediate(resolve));
  }
  assert.fail('Timed out waiting for workspace synchronization');
}

const first = await open();
assert.equal(first.state, null);
let release;
beforeWrite = () => new Promise(resolve => { beforeWrite = null; release = resolve; });
first.save(makeState('A'));
await until(() => release);
first.save(makeState('B'));
release();
await until(() => !first.pending);
assert.deepEqual(row.state, makeState('B'));
assert.equal(row.revision, 2);
assert.equal(local.has(recoveryKey), false);

const stale = await open();
assert.deepEqual(stale.state, makeState('B'));
first.save(makeState('C'));
await until(() => !first.pending);
stale.save(makeState('D'));
await until(() => messages.some(message => message.includes('Une autre page')));
assert.deepEqual(row.state, makeState('C'));
assert.deepEqual(JSON.parse(local.get(recoveryKey)).state, makeState('D'));

const recuperated = await open();
assert.deepEqual(recuperated.state, makeState('D'));
assert.equal(recuperated.pending, true);
console.log('PASS: remote hydration, queued writes and concurrent update recovery.');
