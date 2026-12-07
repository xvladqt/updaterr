const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const net = require('node:net');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { setTimeout: sleep } = require('node:timers/promises');

test('read-only settings cannot prune an existing media backup', { timeout: 15_000 }, async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'updaterr-preview-'));
  const staging = path.join(root, 'staging');
  const backup = path.join(staging, 'backup', 'fixture');
  fs.mkdirSync(backup, { recursive: true });
  const file = path.join(backup, 'media.mkv');
  fs.writeFileSync(file, 'original');
  fs.writeFileSync(path.join(root, 'state.json'), JSON.stringify({
    merges: { fixture: { id: 'fixture', state: 'done', backupCheck: { status: 'ok' }, finishedAt: Date.now() - 2 * 86400e3 } },
  }));
  const reservation = net.createServer().listen(0, '127.0.0.1');
  await once(reservation, 'listening');
  const port = reservation.address().port;
  await new Promise((resolve) => reservation.close(resolve));
  const child = spawn(process.execPath, [path.join(__dirname, '../src/server.js')], {
    env: { READ_ONLY: '1', DATA_DIR: root, STAGING_DIR: staging, HOST: '127.0.0.1', PORT: String(port), UPDATE_CHECK: '0', AUTH_PASSWORD: 'fixture' },
    stdio: 'ignore',
  });
  const exit = once(child, 'exit');
  t.after(async () => {
    child.kill();
    await exit;
    fs.rmSync(root, { recursive: true, force: true });
  });
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; ; i++) {
    try { if ((await fetch(`${url}/api/health`)).ok) break; } catch {}
    assert.ok(i < 100 && child.exitCode === null, 'preview did not start');
    await sleep(50);
  }
  const auth = { Authorization: `Basic ${Buffer.from('preview:fixture').toString('base64')}` };
  assert.equal((await fetch(`${url}/api/settings`)).status, 401);
  const deleteResult = await fetch(`${url}/api/backups/fixture/delete`, { method: 'POST', headers: auth });
  assert.equal(deleteResult.status, 403);
  const result = await fetch(`${url}/api/settings`, {
    method: 'PUT', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ keepBackupDays: 1 }),
  });
  assert.equal(result.status, 200);
  assert.equal((await result.json()).settings.keepBackupDays, 1);
  assert.equal(fs.readFileSync(file, 'utf8'), 'original');
});
