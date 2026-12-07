const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../src/lang');
const languages = require('../src/languages');

test('Ukrainian metadata aliases and canonical output', () => {
  for (const tag of ['uk', 'UKR', 'uk-UA', 'uk-Cyrl-UA', 'Ukrainian', 'Українська', 'Українською', 'Укр']) {
    assert.equal(languages.fromTag(tag), 'uk', tag);
  }
  assert.equal(languages.fromTag('UA'), 'other');
  assert.equal(languages.tagOf('uk'), 'ukr');
});

test('Ukrainian release language is distinct from voice-over type, subtitles and bare region', () => {
  for (const label of ['Українська', 'Українською', 'Укр', 'UKR', 'Ukrainian', '[UA]', '[UA+ENG]', 'Укр MVO', 'Укр Двоголосий']) {
    assert.equal(L.releaseHasLang(`Фільм.2024.1080p ${label}`, 'uk'), 'sure', label);
  }
  for (const label of ['Дубляж', 'Озвучення', 'Багатоголосий', 'Двоголосий', 'MVO', 'DVO', 'MULTI', 'UA', 'TRAUKR', '[UA Team]', 'Українські субтитри', 'Українська субтитрами', 'Субтитри Укр', 'UKR Subs']) {
    assert.equal(L.releaseHasLang(`Фільм.2024.1080p ${label}`, 'uk'), null, label);
  }
  assert.equal(L.releaseHasLang('Фільм MULTI [Укр/ENG]', 'en'), 'sure');
});
