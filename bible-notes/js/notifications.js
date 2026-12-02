/* Bilingual notification helpers, FCM Web Push registration, open-tab reminders,
   and a 100%-free native Calendar (.ics) alarm fallback. */
import { EVENT } from './config.js';
import { PLAN } from './plan.js';
import { PLAN_ML } from './plan-ml.js';

export const NOTIFY_STORAGE_KEY = 'xmas2026.notify.v1';

export const DEFAULT_NOTIFY_PREFS = Object.freeze({
  enabled: false,
  reminderHour: 7,
  streakSaver: true,
  taskNudge: true,
  announcements: true,
  token: '',
  promptDismissed: false,
  lastLocalDaily: '',
  lastLocalStreak: '',
  lastLocalTask: '',
  lastSeenAnnouncementId: ''
});

export function loadNotifyPrefs() {
  try {
    const raw = localStorage.getItem(NOTIFY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_NOTIFY_PREFS };
    const parsed = JSON.parse(raw);
    const hour = Number(parsed.reminderHour);
    return {
      ...DEFAULT_NOTIFY_PREFS,
      enabled: Boolean(parsed.enabled),
      reminderHour: Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : 7,
      streakSaver: parsed.streakSaver !== false,
      taskNudge: parsed.taskNudge !== false,
      announcements: parsed.announcements !== false,
      token: String(parsed.token || ''),
      promptDismissed: Boolean(parsed.promptDismissed),
      lastLocalDaily: String(parsed.lastLocalDaily || ''),
      lastLocalStreak: String(parsed.lastLocalStreak || ''),
      lastLocalTask: String(parsed.lastLocalTask || ''),
      lastSeenAnnouncementId: String(parsed.lastSeenAnnouncementId || '')
    };
  } catch (err) {
    return { ...DEFAULT_NOTIFY_PREFS };
  }
}

export function saveNotifyPrefs(prefs) {
  const clean = {
    ...DEFAULT_NOTIFY_PREFS,
    ...(prefs || {})
  };
  try {
    localStorage.setItem(NOTIFY_STORAGE_KEY, JSON.stringify(clean));
  } catch (err) {
    /* ignore storage failures */
  }
  return clean;
}

export function getNotificationSupport() {
  const win = typeof window !== 'undefined' ? window : null;
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  const ua = (nav && nav.userAgent) || '';
  const isIos = Boolean(
    nav && (/iphone|ipad|ipod/i.test(ua) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1))
  );
  const isStandalone = Boolean(
    win && (
      ['standalone', 'minimal-ui', 'fullscreen'].some(
        (mode) => win.matchMedia && win.matchMedia(`(display-mode: ${mode})`).matches
      ) || nav.standalone === true
    )
  );
  const hasNotificationApi = Boolean(win && 'Notification' in win);
  const hasServiceWorker = Boolean(nav && 'serviceWorker' in nav);
  const hasPushManager = Boolean(win && 'PushManager' in win);
  const permission = hasNotificationApi ? win.Notification.permission : 'unsupported';
  const vapidKey = String((win && win.FIREBASE_VAPID_KEY) || '').trim();

  return {
    isIos,
    isStandalone,
    hasNotificationApi,
    hasServiceWorker,
    hasPushManager,
    permission,
    hasVapidKey: Boolean(vapidKey),
    vapidKey,
    needsIosInstall: isIos && !isStandalone,
    supported: hasNotificationApi && !(isIos && !isStandalone)
  };
}

export function buildNotificationMessage(type, options = {}) {
  const lang = options.lang === 'ml' ? 'ml' : 'en';
  const day = Math.max(1, Math.min(25, Number(options.day) || 1));
  const streak = Math.max(0, Number(options.streak) || 0);
  const planEn = PLAN[day - 1] || PLAN[0];
  const planMl = PLAN_ML[day - 1] || PLAN_ML[0] || planEn;

  if (type === 'announcement') {
    const title = (lang === 'ml' && options.titleMl) ? options.titleMl : (options.title || 'Advent 26 Update');
    const body = (lang === 'ml' && options.bodyMl) ? options.bodyMl : (options.body || '');
    return {
      title,
      body,
      tag: `xmas2026-announcement-${options.id || 'latest'}`,
      url: './?view=today'
    };
  }

  if (type === 'streak') {
    if (lang === 'ml') {
      return {
        title: streak > 0 ? `${streak}-ദിവസത്തെ സ്ട്രീക്ക് നഷ്ടപ്പെടുത്തരുത്!` : 'ഇന്നത്തെ വായന മറക്കല്ലേ!',
        body: `അർദ്ധരാത്രിക്ക് മുൻപ് ദിവസം ${day} (${planMl.ref}) വായിച്ച് ഇന്നത്തെ വാതിൽ പൂർത്തിയാക്കൂ.`,
        tag: `xmas2026-streak-${day}`,
        url: './?view=today'
      };
    }
    return {
      title: streak > 0 ? `Keep your ${streak}-day streak alive!` : 'Don’t miss today’s door!',
      body: `Midnight is approaching — read Day ${day} (${planEn.ref}) and take the quiz before 12:00 AM.`,
      tag: `xmas2026-streak-${day}`,
      url: './?view=today'
    };
  }

  if (type === 'task') {
    if (lang === 'ml') {
      return {
        title: `ദിവസം ${day}: ഒരു ചെറിയ പടി കൂടി`,
        body: 'വായനയും ക്വിസും കഴിഞ്ഞു — 100% തികയ്ക്കാൻ ഇന്നത്തെ കൗണ്ടർ പ്രവർത്തനം പൂർത്തിയാക്കൂ!',
        tag: `xmas2026-task-${day}`,
        url: './?view=today'
      };
    }
    return {
      title: `One small step left for Day ${day}`,
      body: 'You finished the reading & quiz — complete today’s counter activity to reach 100%!',
      tag: `xmas2026-task-${day}`,
      url: './?view=today'
    };
  }

  if (type === 'test') {
    if (lang === 'ml') {
      return {
        title: 'Advent 26 ഓർമ്മപ്പെടുത്തൽ സജ്ജമാണ്',
        body: `ദിവസം ${day} · നിങ്ങളുടെ തിരഞ്ഞെടുത്ത സമയത്ത് ദിനംപ്രതി വായനാ ഓർമ്മപ്പെടുത്തൽ ലഭിക്കും.`,
        tag: 'xmas2026-test',
        url: './?view=today'
      };
    }
    return {
      title: 'Advent 26 reminders are ready',
      body: `Day ${day} · You’ll get daily reading reminders, streak savers, and organizer updates.`,
      tag: 'xmas2026-test',
      url: './?view=today'
    };
  }

  /* Default: daily reading reminder */
  if (lang === 'ml') {
    return {
      title: `ദിവസം ${day}: ${planMl.title}`,
      body: `${planMl.ref} · ഇന്നത്തെ വായനയും ക്വിസും പൂർത്തിയാക്കി പോയിന്റുകൾ നേടൂ.`,
      tag: `xmas2026-daily-${day}`,
      url: './?view=today'
    };
  }
  return {
    title: `Day ${day}: ${planEn.title}`,
    body: `${planEn.ref} · Open today’s door, take the quiz, and keep your journey moving.`,
    tag: `xmas2026-daily-${day}`,
    url: './?view=today'
  };
}

function loadClassicScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === '1') resolve();
      else existing.addEventListener('load', () => resolve(), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.dataset.src = src;
    script.onload = () => {
      script.dataset.loaded = '1';
      resolve();
    };
    script.onerror = () => reject(new Error(`Could not load ${src}`));
    document.head.append(script);
  });
}

let messagingInstance = null;

async function ensureMessaging() {
  if (messagingInstance) return messagingInstance;
  const support = getNotificationSupport();
  if (!support.hasVapidKey || !support.hasServiceWorker) return null;
  if (!window.firebase || !window.firebase.apps || !window.firebase.apps.length) return null;

  await loadClassicScript('vendor/firebase/firebase-messaging-compat.js');
  if (typeof window.firebase.messaging !== 'function') return null;
  if (typeof window.firebase.messaging.isSupported === 'function') {
    const ok = await window.firebase.messaging.isSupported();
    if (!ok) return null;
  }
  messagingInstance = window.firebase.messaging();
  return messagingInstance;
}

export async function requestNotificationSetup() {
  const support = getNotificationSupport();
  if (support.needsIosInstall) {
    return {
      ok: false,
      reason: 'ios-install-required',
      message: 'On iPhone or iPad, add Advent 26 to your Home Screen first, then open it from there to enable push notifications.'
    };
  }
  if (!support.hasNotificationApi) {
    return {
      ok: false,
      reason: 'unsupported',
      message: 'This browser does not support notifications. Use the Calendar (.ics) reminder option below instead.'
    };
  }

  let permission = window.Notification.permission;
  if (permission === 'default') {
    permission = await window.Notification.requestPermission();
  }
  if (permission !== 'granted') {
    return {
      ok: false,
      reason: 'denied',
      message: 'Notifications are blocked in your browser settings. Allow notifications for this site to turn them on.'
    };
  }

  let token = '';
  let pushActive = false;
  if (support.hasVapidKey && support.hasServiceWorker && support.hasPushManager) {
    try {
      const reg = await navigator.serviceWorker.ready;
      const messaging = await ensureMessaging();
      if (messaging && reg) {
        token = await messaging.getToken({
          vapidKey: support.vapidKey,
          serviceWorkerRegistration: reg
        }) || '';
        pushActive = Boolean(token);
      }
    } catch (err) {
      console.warn('FCM token registration deferred:', err);
    }
  }

  return {
    ok: true,
    permission,
    token,
    pushActive
  };
}

export async function listenForegroundPush(onPayload) {
  try {
    const messaging = await ensureMessaging();
    if (!messaging || typeof messaging.onMessage !== 'function') return () => {};
    return messaging.onMessage((payload) => {
      if (typeof onPayload === 'function') onPayload(payload);
    });
  } catch (err) {
    return () => {};
  }
}

export async function showLocalNotification({ title, body, tag, url = './?view=today' }) {
  const support = getNotificationSupport();
  if (!support.hasNotificationApi || window.Notification.permission !== 'granted') return false;

  const options = {
    body: body || '',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: tag || 'xmas2026-reminder',
    renotify: false,
    data: { url }
  };

  try {
    if (support.hasServiceWorker) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return true;
      }
    }
    new window.Notification(title, options);
    return true;
  } catch (err) {
    return false;
  }
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function escapeIcsText(text) {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildCalendarIcs(hour = 7, lang = 'en') {
  const safeHour = Math.max(0, Math.min(23, Math.round(Number(hour) || 7)));
  const startDigits = EVENT.start.replace(/-/g, '');
  const endHour = (safeHour + 1) % 24;
  const summary = lang === 'ml'
    ? 'Advent 26 · ഇന്നത്തെ ബൈബിൾ വായന'
    : 'Advent 26 · Daily Bible Reading';
  const desc = lang === 'ml'
    ? 'ഇന്നത്തെ ബൈബിൾ ഭാഗം വായിച്ച് ക്വിസും കൗണ്ടർ പ്രവർത്തനവും പൂർത്തിയാക്കൂ.'
    : 'Open Advent 26 to read today’s Scripture, complete the quiz, and keep your streak alive.';

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Jesus Youth PRC//Advent 26//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:advent26-daily-${safeHour}@jyprc.local`,
    `DTSTAMP:20261201T000000Z`,
    `DTSTART;TZID=${EVENT.timezone}:${startDigits}T${pad2(safeHour)}0000`,
    `DTEND;TZID=${EVENT.timezone}:${startDigits}T${pad2(endHour === 0 ? 23 : endHour)}${endHour === 0 ? '59' : '00'}00`,
    'RRULE:FREQ=DAILY;COUNT=25',
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(desc)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(summary)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    ''
  ].join('\r\n');
}

export function downloadCalendarReminder(hour = 7, lang = 'en') {
  const ics = buildCalendarIcs(hour, lang);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'advent-26-daily-reminder.ics';
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatReminderHour(hour) {
  const h = Math.max(0, Math.min(23, Math.round(Number(hour) || 0)));
  if (h === 0) return '12:00 AM';
  if (h < 12) return `${h}:00 AM`;
  if (h === 12) return '12:00 PM';
  return `${h - 12}:00 PM`;
}
