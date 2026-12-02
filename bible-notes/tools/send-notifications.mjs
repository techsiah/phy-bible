/* Free FCM HTTP v1 + Firestore REST push notification dispatcher.
   Runs in GitHub Actions (hourly cron or manual trigger) with zero paid services.

   Required environment variable:
     FIREBASE_SERVICE_ACCOUNT  JSON contents of a Firebase service account key.
*/
import crypto from 'node:crypto';
import { EVENT } from '../js/config.js';
import { dayKey, eventPhase, todayIndex } from '../js/streak.js';
import { buildNotificationMessage } from '../js/notifications.js';

function base64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function istHourNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: EVENT.timezone,
    hour: '2-digit',
    hour12: false
  }).formatToParts(now);
  const hour = Number(parts.find((p) => p.type === 'hour')?.value || 0);
  return hour % 24;
}

async function getAccessToken(serviceAccount) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64Url(JSON.stringify({
    iss: serviceAccount.client_email,
    scope: [
      'https://www.googleapis.com/auth/datastore',
      'https://www.googleapis.com/auth/firebase.messaging'
    ].join(' '),
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600
  }));

  const unsigned = `${header}.${claim}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsigned);
  const signature = base64Url(signer.sign(serviceAccount.private_key));
  const jwt = `${unsigned}.${signature}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt
    })
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(`OAuth token exchange failed: ${JSON.stringify(data)}`);
  }
  return data.access_token;
}

function decodeValue(val) {
  if (!val || typeof val !== 'object') return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) return (val.arrayValue.values || []).map(decodeValue);
  if ('mapValue' in val) return decodeFields(val.mapValue.fields || {});
  return undefined;
}

function decodeFields(fields = {}) {
  const out = {};
  for (const [key, val] of Object.entries(fields)) {
    out[key] = decodeValue(val);
  }
  return out;
}

function encodeValue(val) {
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number' && Number.isInteger(val)) return { integerValue: String(val) };
  if (typeof val === 'number') return { doubleValue: val };
  if (val === null || val === undefined) return { nullValue: null };
  return { stringValue: String(val) };
}

async function listCollection(projectId, token, collection) {
  const docs = [];
  let pageToken = '';
  do {
    const url = new URL(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collection}`);
    url.searchParams.set('pageSize', '200');
    if (pageToken) url.searchParams.set('pageToken', pageToken);
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      throw new Error(`Failed reading ${collection}: ${res.status} ${await res.text()}`);
    }
    const data = await res.json();
    for (const doc of data.documents || []) {
      const id = doc.name.split('/').pop();
      docs.push({ id, ...decodeFields(doc.fields) });
    }
    pageToken = data.nextPageToken || '';
  } while (pageToken);
  return docs;
}

async function patchDocument(projectId, token, collection, docId, updates) {
  const url = new URL(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collection}/${encodeURIComponent(docId)}`);
  const fields = {};
  for (const [key, val] of Object.entries(updates)) {
    url.searchParams.append('updateMask.fieldPaths', key);
    fields[key] = encodeValue(val);
  }
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ fields })
  });
  if (!res.ok) {
    console.warn(`Failed patching ${collection}/${docId}:`, res.status, await res.text());
  }
}

async function sendFcmMessage(projectId, accessToken, registrationToken, message) {
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      message: {
        token: registrationToken,
        data: {
          title: String(message.title || ''),
          body: String(message.body || ''),
          tag: String(message.tag || 'xmas2026-reminder'),
          url: String(message.url || './?view=today')
        },
        webpush: {
          headers: { Urgency: 'high' },
          fcm_options: { link: String(message.url || './?view=today') }
        }
      }
    })
  });
  if (res.ok) return { ok: true };
  const text = await res.text();
  const unregistered = res.status === 404 || text.includes('UNREGISTERED');
  return { ok: false, unregistered, status: res.status, error: text };
}

async function run() {
  const rawCreds = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!rawCreds) {
    console.log('FIREBASE_SERVICE_ACCOUNT is not set. Skipping push dispatch.');
    return;
  }

  const serviceAccount = JSON.parse(rawCreds);
  const projectId = serviceAccount.project_id;
  const accessToken = await getAccessToken(serviceAccount);

  const now = new Date();
  const today = dayKey(now, EVENT.timezone);
  const istHour = istHourNow(now);
  const phase = eventPhase(today, EVENT.start, EVENT.end);
  const dayNum = phase === 'during' ? todayIndex(today, EVENT.start, EVENT.end) : 1;

  const [subs, announcements] = await Promise.all([
    listCollection(projectId, accessToken, 'pushSubscriptions'),
    listCollection(projectId, accessToken, 'announcements')
  ]);

  const activeSubs = subs.filter((s) => s.enabled === true && typeof s.token === 'string' && s.token.length > 10);
  console.log(`Loaded ${activeSubs.length} active push devices · IST ${today} ${istHour}:00 · phase=${phase}`);

  let totalSent = 0;

  /* 1. Organizer Announcements */
  const pendingAnnouncements = announcements.filter((a) => a.sentPush !== true);
  for (const ann of pendingAnnouncements) {
    let sentCount = 0;
    for (const sub of activeSubs) {
      if (sub.announcements === false) continue;
      if (ann.audience === 'incomplete-today' && sub.lastDayDone === today) continue;
      const msg = buildNotificationMessage('announcement', {
        id: ann.id,
        lang: sub.lang,
        title: ann.title,
        body: ann.body,
        titleMl: ann.titleMl,
        bodyMl: ann.bodyMl
      });
      const result = await sendFcmMessage(projectId, accessToken, sub.token, msg);
      if (result.ok) {
        sentCount += 1;
        totalSent += 1;
      } else if (result.unregistered) {
        sub.token = '';
        await patchDocument(projectId, accessToken, 'pushSubscriptions', sub.id, { token: '', updatedAt: Date.now() });
      }
    }
    await patchDocument(projectId, accessToken, 'announcements', ann.id, {
      sentPush: true,
      sentCount,
      sentAt: Date.now()
    });
    console.log(`Announcement ${ann.id}: sent to ${sentCount} devices.`);
  }

  /* 2. Scheduled Daily, Task-Nudge & Streak-Saver reminders during Dec 1–25 */
  if (phase !== 'during') {
    console.log(`Phase is '${phase}'; skipping daily reading reminders.`);
    return;
  }

  for (const sub of activeSubs) {
    if (!sub.token) continue;
    const lang = sub.lang === 'ml' ? 'ml' : 'en';
    const doneReading = sub.lastDayDone === today;
    const doneCounter = sub.lastCounterDone === today;

    if (!doneReading && Number(sub.reminderHour) === istHour && sub.lastSentDaily !== today) {
      const msg = buildNotificationMessage('daily', { day: dayNum, lang });
      const res = await sendFcmMessage(projectId, accessToken, sub.token, msg);
      if (res.ok) {
        totalSent += 1;
        await patchDocument(projectId, accessToken, 'pushSubscriptions', sub.id, { lastSentDaily: today });
      } else if (res.unregistered) {
        await patchDocument(projectId, accessToken, 'pushSubscriptions', sub.id, { token: '', updatedAt: Date.now() });
      }
      continue;
    }

    if (sub.taskNudge !== false && doneReading && !doneCounter && istHour === 20 && sub.lastSentTask !== today) {
      const msg = buildNotificationMessage('task', { day: dayNum, lang });
      const res = await sendFcmMessage(projectId, accessToken, sub.token, msg);
      if (res.ok) {
        totalSent += 1;
        await patchDocument(projectId, accessToken, 'pushSubscriptions', sub.id, { lastSentTask: today });
      } else if (res.unregistered) {
        await patchDocument(projectId, accessToken, 'pushSubscriptions', sub.id, { token: '', updatedAt: Date.now() });
      }
      continue;
    }

    if (sub.streakSaver !== false && !doneReading && istHour === 21 && Number(sub.reminderHour) !== 21 && sub.lastSentStreak !== today) {
      const msg = buildNotificationMessage('streak', { day: dayNum, lang });
      const res = await sendFcmMessage(projectId, accessToken, sub.token, msg);
      if (res.ok) {
        totalSent += 1;
        await patchDocument(projectId, accessToken, 'pushSubscriptions', sub.id, { lastSentStreak: today });
      } else if (res.unregistered) {
        await patchDocument(projectId, accessToken, 'pushSubscriptions', sub.id, { token: '', updatedAt: Date.now() });
      }
    }
  }

  console.log(`Push dispatch complete. Sent ${totalSent} notification(s).`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
