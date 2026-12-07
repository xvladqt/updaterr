const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { backupOriginal } = require('../src/merge');

test('repeated backup is safe; a replaced library file cannot overwrite the previous hardlink backup', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'updaterr-backup-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const torrent = path.join(root, 'torrent.mkv');
  const media = path.join(root, 'film.mkv');
  const backup = path.join(root, 'backup');
  fs.writeFileSync(torrent, 'original');
  fs.linkSync(torrent, media);
  const original = fs.statSync(torrent);
  assert.equal(backupOriginal(media, backup), 'hardlink');
  assert.equal(backupOriginal(media, backup), 'hardlink');
  const replacement = path.join(root, 'new.mkv');
  fs.writeFileSync(replacement, 'new');
  fs.renameSync(replacement, media);
  assert.throws(() => backupOriginal(media, backup), { code: 'EEXIST' });
  assert.equal(fs.readFileSync(media, 'utf8'), 'new');
  for (const name of [torrent, path.join(backup, 'film.mkv')]) {
    assert.equal(fs.readFileSync(name, 'utf8'), 'original');
    assert.equal(fs.statSync(name).ino, original.ino);
  }
});
