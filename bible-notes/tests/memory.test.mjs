import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { normalizeReviews } from '../js/store.js';

test('memory reflections are normalized and capped safely', () => {
  const raw = {
    '21|Dept|1st Year UG': {
      experience: 'These 25 days were a gift.',
      seen: true,
      updatedAt: 1796264000000
    },
    broken: null,
    long: { experience: 'x'.repeat(6000), seen: 1 }
  };
  const reviews = normalizeReviews(raw);
  assert.equal(reviews['21|Dept|1st Year UG'].experience, 'These 25 days were a gift.');
  assert.equal(reviews['21|Dept|1st Year UG'].seen, true);
  assert.equal(reviews['21|Dept|1st Year UG'].updatedAt, 1796264000000);
  assert.equal(reviews.broken, undefined);
  assert.equal(reviews.long.experience.length, 5000);
  assert.equal(reviews.long.seen, true);
});

test('the 25-day memory book markup and hooks exist', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const app = await readFile(new URL('../js/app.js', import.meta.url), 'utf8');
  const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');

  for (const id of [
    'memoryDialog', 'memoryExperience', 'memoryShareBtn', 'memoryDownloadBtn',
    'openMemoryBtn', 'journeyMemoryBtn', 'memoryStage', 'memoryBackBtn',
    'memoryNextBtn', 'memoryDots', 'memoryChapterPrev', 'memoryChapterNext'
  ]) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  for (let scene = 0; scene < 5; scene += 1) {
    assert.match(html, new RegExp(`data-memory-scene="${scene}"`));
  }
  assert.match(html, /<textarea id="memoryExperience"/);
  assert.match(app, /function openMemoryRecap\(/);
  assert.match(app, /function maybeAutoOpenMemory\(/);
  assert.match(app, /function memoryTestMode\(/);
  assert.match(app, /function setMemoryScene\(/);
  assert.match(app, /function applyMemoryChapter\(/);
  assert.match(app, /function changeMemoryChapter\(/);
  assert.match(app, /store\.saveReview\(memoryProfileKey\(\), \{ experience:/);
  assert.match(app, /canvas\.toBlob/);
  assert.match(css, /\.memory-sheet:not\(\[open\]\)\s*\{\s*display:\s*none;/);
  assert.match(css, /\.memory-sheet\[open\] \.memory-scene\.is-active/);
  assert.match(css, /height:\s*100dvh;/);
});

test('admin has buttons to test the memory book today', async () => {
  const html = await readFile(new URL('../admin.html', import.meta.url), 'utf8');
  const admin = await readFile(new URL('../js/admin.js', import.meta.url), 'utf8');
  const app = await readFile(new URL('../js/app.js', import.meta.url), 'utf8');

  assert.match(html, /id="testMemoryBtn"/);
  assert.match(html, /id="testReaderMemoryBtn"/);
  assert.match(admin, /function openLocalMemoryTest\(/);
  assert.match(admin, /function openReaderMemoryTest\(/);
  assert.match(admin, /index\.html\?memory=test/);
  assert.match(admin, /index\.html\?memory=preview/);
  assert.match(app, /mode === 'test' \|\| mode === 'preview'/);
});
