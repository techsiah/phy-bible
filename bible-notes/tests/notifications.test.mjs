import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  buildNotificationMessage,
  buildCalendarIcs,
  formatReminderHour,
  getNotificationSupport
} from '../js/notifications.js';

test('bilingual notification messages generate English and Malayalam copy for every trigger', () => {
  for (const type of ['daily', 'streak', 'task', 'test']) {
    const en = buildNotificationMessage(type, { day: 2, lang: 'en', streak: 4 });
    const ml = buildNotificationMessage(type, { day: 2, lang: 'ml', streak: 4 });
    assert.ok(en.title.length > 0, `EN ${type} title missing`);
    assert.ok(en.body.length > 0, `EN ${type} body missing`);
    assert.ok(ml.title.length > 0, `ML ${type} title missing`);
    assert.ok(ml.body.length > 0, `ML ${type} body missing`);
    assert.notEqual(en.title, ml.title, `${type} ML title should differ from EN`);
  }
});

test('announcement notification uses Malayalam override when available and falls back to English', () => {
  const fallback = buildNotificationMessage('announcement', {
    id: 'a1',
    lang: 'ml',
    title: 'Fellowship at 6 PM',
    body: 'Meet in the chapel.'
  });
  assert.equal(fallback.title, 'Fellowship at 6 PM');
  assert.equal(fallback.body, 'Meet in the chapel.');

  const translated = buildNotificationMessage('announcement', {
    id: 'a2',
    lang: 'ml',
    title: 'Fellowship at 6 PM',
    body: 'Meet in the chapel.',
    titleMl: 'വൈകിട്ട് 6-ന് പ്രാർത്ഥന',
    bodyMl: 'ചാപ്പലിൽ ഒത്തുചേരാം.'
  });
  assert.equal(translated.title, 'വൈകിട്ട് 6-ന് പ്രാർത്ഥന');
  assert.equal(translated.body, 'ചാപ്പലിൽ ഒത്തുചേരാം.');
});

test('calendar (.ics) export covers all 25 days in Asia/Kolkata with an alarm', () => {
  const ics = buildCalendarIcs(7, 'en');
  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /DTSTART;TZID=Asia\/Kolkata:20261201T070000/);
  assert.match(ics, /RRULE:FREQ=DAILY;COUNT=25/);
  assert.match(ics, /BEGIN:VALARM/);
  assert.match(ics, /END:VCALENDAR/);
  assert.equal(formatReminderHour(7), '7:00 AM');
  assert.equal(formatReminderHour(21), '9:00 PM');
});

test('service worker handles push and notificationclick events and caches notifications.js', async () => {
  const sw = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /'js\/notifications\.js'/);
  assert.match(sw, /'vendor\/firebase\/firebase-messaging-compat\.js'/);
  assert.match(sw, /addEventListener\('push'/);
  assert.match(sw, /addEventListener\('notificationclick'/);
});

test('getNotificationSupport returns safe defaults outside a browser', () => {
  const support = getNotificationSupport();
  assert.equal(support.hasNotificationApi, false);
  assert.equal(support.supported, false);
});
