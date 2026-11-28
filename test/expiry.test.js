import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createApp } from '../src/app.js';
import { open } from '../src/db.js';

async function startApp(t) {
  const db = open(':memory:');
  const migrations = new URL('../migrations/', import.meta.url);
  for (const file of readdirSync(migrations).filter((file) => file.endsWith('.up.sql')).sort()) {
    db.exec(readFileSync(new URL(file, migrations), 'utf8'));
  }
  const server = createApp(db, {
    version: 'test',
    env: 'test',
    baseUrl: 'https://short.test',
    adminToken: 'test-token',
  });
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  return { db, request: (path, options) => fetch(base + path, options) };
}

function jsonRequest(method, body, headers) {
  return {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  };
}

test('expiry starts off and ignores explicit null', async (t) => {
  const { request } = await startApp(t);
  const version = await (await request('/version')).json();
  assert.equal(version.flags?.expiry, false);

  const created = await request('/links', jsonRequest('POST', {
    url: 'https://example.com/flag-off',
    expiresInSeconds: null,
  }));
  assert.equal(created.status, 201);
  assert.equal((await created.json()).expiresAt, null);
});

const setExpiry = (request, enabled, token = 'test-token') =>
  request('/admin/flags/expiry', jsonRequest('PUT', { enabled }, { 'x-admin-token': token }));

test('only an authorized request can toggle expiry', async (t) => {
  const { request } = await startApp(t);
  const path = '/admin/flags/expiry';
  assert.equal((await request(path, jsonRequest('PUT', { enabled: true }))).status, 401);
  assert.equal((await setExpiry(request, true, 'wrong-token')).status, 401);
  assert.equal((await request(path, jsonRequest('PUT', { enabled: 'true' }, {
    'x-admin-token': 'test-token',
  }))).status, 400);
  assert.deepEqual((await (await request('/version')).json()).flags, { expiry: false });

  const changed = await setExpiry(request, true);
  assert.equal(changed.status, 200);
  assert.deepEqual(await changed.json(), { enabled: true });
  assert.deepEqual((await (await request('/version')).json()).flags, { expiry: true });
});

test('flag on accepts an absent lifetime and rejects invalid lifetimes', async (t) => {
  const { request } = await startApp(t);
  await setExpiry(request, true);
  const url = 'https://example.com/lifetime';
  const post = (body) => request('/links', jsonRequest('POST', { url, ...body }));

  for (const expiresInSeconds of [null, '60', 0, 1.5, Number.MAX_SAFE_INTEGER]) {
    const response = await post({ expiresInSeconds });
    assert.equal(response.status, 400, `lifetime ${JSON.stringify(expiresInSeconds)}`);
  }
  const permanent = await post({});
  assert.equal(permanent.status, 201);
  assert.equal((await permanent.json()).expiresAt, null);

  const created = await post({ expiresInSeconds: 3600 });
  assert.equal(created.status, 201);
  const { code, expiresAt } = await created.json();
  assert.ok(Date.parse(expiresAt) > Date.now());
  assert.equal((await (await request(`/links/${code}`)).json()).expiresAt, expiresAt);
  const list = await (await request('/links')).json();
  assert.equal(list.find((link) => link.code === code).expiresAt, expiresAt);
});

test('an expired redirect skips the hit until expiry is disabled', async (t) => {
  const { db, request } = await startApp(t);
  await setExpiry(request, true);
  const url = 'https://example.com/expired';
  const created = await request('/links', jsonRequest('POST', { url, expiresInSeconds: 3600 }));
  const { code } = await created.json();
  const expiredAt = '2000-01-01T00:00:00.000Z';
  db.prepare('UPDATE links SET expires_at = ? WHERE code = ?').run(expiredAt, code);
  const follow = () => request(`/r/${code}`, { redirect: 'manual' });
  const read = async () => (await request(`/links/${code}`)).json();

  const expired = await follow();
  assert.equal(expired.status, 410);
  assert.deepEqual(await expired.json(), { error: 'expired' });
  const stored = await read();
  assert.equal(stored.hits, 0);
  assert.equal(stored.expiresAt, expiredAt);

  await setExpiry(request, false);
  const redirected = await follow();
  assert.equal(redirected.status, 302);
  assert.equal(redirected.headers.get('location'), url);
  const visible = await read();
  assert.equal(visible.hits, 1);
  assert.equal(visible.expiresAt, null);

  await setExpiry(request, true);
  assert.equal((await follow()).status, 410);
  assert.equal((await read()).hits, 1);
});
