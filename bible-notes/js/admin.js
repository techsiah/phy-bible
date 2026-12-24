/* ============================================================
   Christmas 2026 · Jesus Youth · Pazhassi Raja College
   Admin & Organizer Portal Controller
   ============================================================ */

import { EVENT, DEPARTMENTS, YEARS, PROGRAMS, GENDERS, COUNTER_ACTIVITIES, roleLabel } from './config.js';
import { initBackend } from './backend.js';
import { PLAN } from './plan.js';
import { QUIZ_REWARDS } from './quiz.js';
import { dayKey, dateForDay, daysBetween, dayPoints, computeStats, formatLongDate } from './streak.js';

// Firebase Google Auth is used here — no passcodes in source code.
// Primary organizer UID is allowed directly; additional organizers can be
// added via admins/{uid} docs in Firestore Console.
const PRIMARY_ADMIN_UID = '8BxvFDLch0PAmHMdH0FpIO1zKU83';
let _firebaseAdminAuth = null; // set in initAdminFirebase()
const LIVE_WINDOW_MS = Number(EVENT.presence && EVENT.presence.liveWindowMs) || 3 * 60 * 1000;

// Professional SVG Icon Library
const ICONS = {
  flame: '<svg class="table-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>',
  star: '<svg class="table-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>'
};

// Global Admin State
const adminState = {
  backend: null,
  warning: null,
  authenticated: false,
  readers: [],
  activeTab: 'overview',
  filters: {
    search: '',
    dept: 'all',
    year: 'all',
    status: 'all',
    sort: 'points_desc'
  },
  selectedReader: null,
  // Real-time listener cleanup functions
  _unsubReaders: null,
  _unsubPresence: null,
  _unsubAnnouncements: null,
  _unsubPushStats: null,
  // reader doc id -> lastSeen (ms), organizer-only presence collection
  presence: {},
  announcements: [],
  pushSubs: []
};

// DOM Helper
const $ = (id) => document.getElementById(id);

// HTML-escape for use in attribute values and text nodes
function esc(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function genderLabel(value) {
  const found = GENDERS.find((gender) => gender.value === value);
  return found ? found.label : '';
}

/* Show only the last four digits of a registered phone. Organizers can use
   this to check a restore attempt without exposing the full credential. */
function maskPhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (!digits) return '—';
  if (digits.length <= 4) return digits;
  return `••••••${digits.slice(-4)}`;
}

/* A reader is "live" when their app sent a presence heartbeat recently. */
function isReaderLive(reader) {
  if (!reader) return false;
  const id = reader.id || reader.roll;
  const seen = Number(
    (adminState.presence && adminState.presence[id]) || reader.lastSeen
  );
  return Number.isFinite(seen) && seen > 0 && Date.now() - seen < LIVE_WINDOW_MS;
}

/* ── Authentication ─────────────────────────────────────────
   Uses Firebase Google Sign-In.
   Primary organizer UID is allowed directly; additional organizers can
   be added by creating admins/{uid} docs in Firestore Console.
   ──────────────────────────────────────────────────────────── */

async function initAdminFirebase() {
  const cfg = window.FIREBASE_CONFIG;
  if (!cfg || !cfg.apiKey || String(cfg.apiKey).includes('YOUR_')) return null;
  if (!window.firebase) return null;
  if (!window.firebase.apps.length) window.firebase.initializeApp(cfg);
  _firebaseAdminAuth = window.firebase.auth();
  try {
    await _firebaseAdminAuth.setPersistence(
      window.firebase.auth.Auth.Persistence.LOCAL
    );
  } catch (err) { /* ignore */ }
  // Complete any pending redirect sign-in
  try {
    await _firebaseAdminAuth.getRedirectResult();
  } catch (err) {
    const errorEl = $('passcodeError');
    if (errorEl && err.code) {
      errorEl.textContent = err.message || 'Google sign-in failed.';
      errorEl.hidden = false;
    }
  }
  return _firebaseAdminAuth;
}

function checkAuth() {
  if (!_firebaseAdminAuth) {
    return;
  }
  _firebaseAdminAuth.onAuthStateChanged(async (user) => {
    if (!user || user.isAnonymous) {
      _showLockScreen();
      return;
    }
    if (user.uid !== PRIMARY_ADMIN_UID) {
      const db = window.firebase.firestore();
      try {
        const snap = await db.collection('admins').doc(user.uid).get();
        if (!snap.exists) {
          await _firebaseAdminAuth.signOut();
          _showLockScreen(`Account (${user.email || user.uid}) is not authorized as an organizer.`);
          return;
        }
      } catch (err) {
        _showLockScreen('Could not verify organizer status. Check your connection.');
        return;
      }
    }
    adminState.authenticated = true;
    $('lockScreen').hidden = true;
    $('adminShell').hidden = false;
    $('lockUserEmail').textContent = user.email || '';
    bootPortal();
  });
}

function _showLockScreen(errorMsg) {
  adminState.authenticated = false;
  $('lockScreen').hidden = false;
  $('adminShell').hidden = true;
  if (errorMsg) {
    const el = $('passcodeError');
    if (el) { el.textContent = errorMsg; el.hidden = false; }
  }
}

async function handleLogin(e) {
  if (e) e.preventDefault();
  const errorEl = $('passcodeError');
  const submitBtn = $('loginSubmitBtn');

  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Signing in…'; }
  if (errorEl) errorEl.hidden = true;

  try {
    if (!_firebaseAdminAuth) {
      _firebaseAdminAuth = await initAdminFirebase();
    }
    if (!_firebaseAdminAuth) throw new Error('Firebase not configured.');
    const provider = new window.firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await _firebaseAdminAuth.signInWithPopup(provider);
    } catch (popupErr) {
      if (popupErr.code === 'auth/popup-blocked' || popupErr.code === 'auth/operation-not-supported-in-this-environment') {
        await _firebaseAdminAuth.signInWithRedirect(provider);
        return;
      }
      throw popupErr;
    }
  } catch (err) {
    if (err.code !== 'auth/popup-closed-by-user' && err.code !== 'auth/cancelled-popup-request') {
      const msgs = {
        'auth/operation-not-allowed': 'Google Sign-In is not enabled in Firebase Console → Authentication → Sign-in method.',
        'auth/unauthorized-domain': 'This domain is not authorized for Google Sign-In in Firebase Console.',
        'auth/network-request-failed': 'Network error. Check your connection.'
      };
      const msg = msgs[err.code] || err.message || 'Google sign-in failed. Please try again.';
      if (errorEl) { errorEl.textContent = msg; errorEl.hidden = false; }
    }
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"/></svg><span>Sign in with Google</span>`;
    }
  }
}

async function handleLogout() {
  stopRealtimeSync();
  if (liveTicker) { clearInterval(liveTicker); liveTicker = null; }
  try {
    if (_firebaseAdminAuth) await _firebaseAdminAuth.signOut();
  } catch (err) { /* ignore */ }
  _showLockScreen();
}

/* ── Theme Handling ────────────────────────────────────────── */

function initTheme() {
  const current = localStorage.getItem('xmas2026.theme.v1') || 'day';
  document.documentElement.dataset.theme = current;
  updateThemeIcon(current);

  $('themeBtn')?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'candle' ? 'day' : 'candle';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('xmas2026.theme.v1', next);
    updateThemeIcon(next);
  });
}

function updateThemeIcon(theme) {
  const btn = $('themeBtn');
  if (!btn) return;
  const isCandle = theme === 'candle';
  const sun = btn.querySelector('.icon-sun');
  const moon = btn.querySelector('.icon-moon');
  if (sun && moon) {
    sun.style.display = isCandle ? 'block' : 'none';
    moon.style.display = isCandle ? 'none' : 'block';
  }
}

/* ── Boot Portal & Data Fetching ────────────────────────────── */

async function bootPortal() {
  showLoading(true);
  try {
    if (!adminState.backend) {
      adminState.backend = await initBackend();
    }
    adminState.warning = null;
    updateModeBadge();
    startRealtimeSync();
    startLiveTicker();
  } catch (err) {
    console.error('Portal boot failed:', err);
    adminState.warning = err.message || 'Failed to load portal data. Check connection.';
    updateModeBadge();
    showToast(adminState.warning);
  } finally {
    showLoading(false);
  }
}

function startRealtimeSync() {
  if (!adminState.backend) return;

  // Tear down any existing subscriptions first
  stopRealtimeSync();

  let firstReaders = true;

  adminState._unsubReaders = adminState.backend.subscribeReaders((readers) => {
    adminState.readers = Array.isArray(readers) ? readers : [];
    renderAll();
    if (!firstReaders) flashLiveBadge();
    firstReaders = false;
  });

  if (typeof adminState.backend.subscribePresence === 'function') {
    adminState._unsubPresence = adminState.backend.subscribePresence((presence) => {
      adminState.presence = presence || {};
      renderOverview();
      renderParticipants();
    });
  }

  if (typeof adminState.backend.subscribeAnnouncements === 'function') {
    adminState._unsubAnnouncements = adminState.backend.subscribeAnnouncements((list) => {
      adminState.announcements = Array.isArray(list) ? list : [];
      renderAnnouncementsPane();
    });
  }

  if (typeof adminState.backend.subscribePushStats === 'function') {
    adminState._unsubPushStats = adminState.backend.subscribePushStats((list) => {
      adminState.pushSubs = Array.isArray(list) ? list : [];
      renderAnnouncementsPane();
      renderFirebaseUsage();
    });
  }
}

function stopRealtimeSync() {
  if (adminState._unsubReaders) { adminState._unsubReaders(); adminState._unsubReaders = null; }
  if (adminState._unsubPresence) { adminState._unsubPresence(); adminState._unsubPresence = null; }
  if (adminState._unsubAnnouncements) { adminState._unsubAnnouncements(); adminState._unsubAnnouncements = null; }
  if (adminState._unsubPushStats) { adminState._unsubPushStats(); adminState._unsubPushStats = null; }
}

/* Presence is refreshed by student heartbeats, but a reader can also go quiet
   without any Firestore write. Re-render periodically so Live badges expire. */
let liveTicker = null;
function startLiveTicker() {
  if (liveTicker) return;
  liveTicker = setInterval(() => {
    if (document.hidden || !adminState.authenticated) return;
    renderOverview();
    renderParticipants();
  }, 30000);
}

/** Briefly pulse the live badge to signal a real-time update arrived. */
function flashLiveBadge() {
  const badge = $('syncBadge');
  if (!badge) return;
  badge.classList.add('live-pulse');
  setTimeout(() => badge.classList.remove('live-pulse'), 1200);
}

function updateModeBadge() {
  const badge = $('syncBadge');
  if (!badge) return;
  const connected = Boolean(adminState.backend);
  badge.innerHTML = connected
    ? '<span class="live-dot"></span>Live'
    : 'Not Connected';
  badge.dataset.mode = connected ? 'firebase' : 'offline';
  badge.title = connected ? 'Real-time Firestore — updates automatically' : (adminState.warning || 'Could not connect to Firebase');

  const note = $('connectNote');
  if (note) {
    note.hidden = connected;
    if (!connected) note.textContent = adminState.warning || 'Could not connect to Firebase.';
  }
}

/** Manual refresh: re-render from current state (subscriptions keep it live). */
async function refreshData() {
  renderAll();
  flashLiveBadge();
}

function renderAll() {
  renderOverview();
  renderParticipants();
  renderAnnouncementsPane();
  renderWildcard();
  renderConfigInfo();
  renderFirebaseUsage();
}

function renderAnnouncementsPane() {
  const subs = adminState.pushSubs || [];
  const enabledCount = subs.filter((s) => s && s.enabled).length;
  const tokenCount = subs.filter((s) => s && s.enabled && s.token).length;
  const list = adminState.announcements || [];

  if ($('metricPushEnabled')) $('metricPushEnabled').textContent = enabledCount;
  if ($('metricPushTokens')) $('metricPushTokens').textContent = tokenCount;
  if ($('metricAnnouncements')) $('metricAnnouncements').textContent = list.length;
  if ($('tabCountAnnouncements')) $('tabCountAnnouncements').textContent = list.length;

  const host = $('announcementsList');
  if (!host) return;
  if (!list.length) {
    host.innerHTML = '<p class="fb-note" style="margin-top:0;">No announcements published yet.</p>';
    return;
  }

  host.innerHTML = list.map((item) => {
    const when = item.createdAt ? new Date(item.createdAt).toLocaleString() : 'Just now';
    const audienceLabel = item.audience === 'incomplete-today' ? 'Incomplete today only' : 'All participants';
    const pushLabel = item.sentPush
      ? `Push sent (${Number(item.sentCount) || 0} devices)`
      : 'Live in app · queued for push';
    return `
      <article class="announce-admin-item" data-ann-id="${esc(item.id)}">
        <div class="announce-admin-head">
          <h3 class="announce-admin-title">${esc(item.title)}</h3>
          <button type="button" class="action-btn" data-delete-ann="${esc(item.id)}" title="Delete announcement">Delete</button>
        </div>
        <p class="announce-admin-body">${esc(item.body)}</p>
        ${item.titleMl || item.bodyMl ? `<p class="announce-admin-body" lang="ml" style="opacity:0.85;">${esc(item.titleMl || '')}${item.titleMl && item.bodyMl ? ' — ' : ''}${esc(item.bodyMl || '')}</p>` : ''}
        <div class="announce-admin-meta">
          <span>${esc(audienceLabel)}</span>
          <span>·</span>
          <span>${esc(pushLabel)}</span>
          <span>·</span>
          <span>${esc(when)}</span>
        </div>
      </article>
    `;
  }).join('');
}

/* ── Wild card join ────────────────────────────────────────── */

function wildcardJoinUrl() {
  const param = (EVENT.wildcard && EVENT.wildcard.param) || 'wild';
  const url = new URL('index.html', window.location.href);
  url.search = `?${param}=1`;
  return url.href;
}

function renderWildcard() {
  const linkInput = $('wildcardLink');
  if (!linkInput) return;
  const url = wildcardJoinUrl();
  if (linkInput.value !== url) linkInput.value = url;

  const qr = $('wildcardQr');
  if (qr && qr.dataset.url !== url) {
    qr.dataset.url = url;
    qr.src = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=10&data=${encodeURIComponent(url)}`;
  }
  const openLink = $('openWildcardLink');
  if (openLink) openLink.href = url;

  const days = Number(EVENT.wildcard && EVENT.wildcard.days) || 5;
  if ($('wildcardWindow')) $('wildcardWindow').textContent = `${days}-day access`;

  const now = Date.now();
  const readers = adminState.readers || [];
  const active = readers.filter((r) => Number(r.wildcardUntil) > now).length;
  const total = readers.filter((r) => Number(r.wildcardUntil) > 0).length;
  if ($('wildcardActiveCount')) $('wildcardActiveCount').textContent = active;
  if ($('wildcardTotalCount')) $('wildcardTotalCount').textContent = total;
  if ($('tabCountWildcard')) $('tabCountWildcard').textContent = active;
}

function initWildcardHandlers() {
  $('copyWildcardLinkBtn')?.addEventListener('click', async () => {
    const url = wildcardJoinUrl();
    try {
      await navigator.clipboard.writeText(url);
      showToast('Wild card link copied.');
    } catch (err) {
      const input = $('wildcardLink');
      if (input) { input.focus(); input.select(); }
      showToast('Press Ctrl/Cmd + C to copy the highlighted link.');
    }
  });

  $('wildcardQr')?.addEventListener('error', () => {
    const note = $('wildcardQrNote');
    if (note) {
      note.hidden = false;
      note.textContent = 'The QR image needs an internet connection. Share the link instead.';
    }
  });

  $('downloadWildcardQrBtn')?.addEventListener('click', async () => {
    const src = `https://api.qrserver.com/v1/create-qr-code/?size=640x640&margin=12&data=${encodeURIComponent(wildcardJoinUrl())}`;
    try {
      const res = await fetch(src);
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = 'wildcard-join-qr.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);
      showToast('QR image downloaded.');
    } catch (err) {
      showToast('Could not download the QR. Check your connection.');
    }
  });
}

function initAnnouncementsHandlers() {
  const form = $('announcementForm');
  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!adminState.backend || typeof adminState.backend.publishAnnouncement !== 'function') {
        showToast('Connect to Firebase before publishing.');
        return;
      }
      const title = ($('annTitle')?.value || '').trim();
      const body = ($('annBody')?.value || '').trim();
      if (!title || !body) return;
      const btn = $('publishAnnouncementBtn');
      if (btn) { btn.disabled = true; btn.textContent = 'Publishing…'; }
      try {
        await adminState.backend.publishAnnouncement({
          title,
          body,
          titleMl: ($('annTitleMl')?.value || '').trim(),
          bodyMl: ($('annBodyMl')?.value || '').trim(),
          audience: $('annAudience')?.value || 'all',
          createdBy: $('lockUserEmail')?.textContent || 'Organizer'
        });
        form.reset();
        showToast('Announcement published!');
      } catch (err) {
        showToast(err.message || 'Could not publish announcement.');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Publish Announcement'; }
      }
    });
  }

  const listEl = $('announcementsList');
  if (listEl) {
    listEl.addEventListener('click', async (event) => {
      const btn = event.target.closest('[data-delete-ann]');
      if (!btn || !adminState.backend || typeof adminState.backend.deleteAnnouncement !== 'function') return;
      const id = btn.dataset.deleteAnn;
      if (!window.confirm('Delete this announcement?')) return;
      try {
        await adminState.backend.deleteAnnouncement(id);
        showToast('Announcement deleted.');
      } catch (err) {
        showToast(err.message || 'Could not delete announcement.');
      }
    });
  }
}

/* ── Tab Switching ─────────────────────────────────────────── */

function initTabs() {
  document.querySelectorAll('.admin-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach((p) => (p.hidden = true));

      tab.classList.add('active');
      const targetId = tab.dataset.pane;
      const targetPane = $(targetId);
      if (targetPane) targetPane.hidden = false;
      adminState.activeTab = tab.dataset.tab;
    });
  });
}

/* ── Overview & Analytics ──────────────────────────────────── */

function renderOverview() {
  const readers = adminState.readers;

  // Key metrics
  const totalReaders = readers.length;
  const liveNow = readers.filter(isReaderLive).length;
  const activeStreaks = readers.filter((r) => Number(r.currentStreak) > 0).length;
  const totalPoints = readers.reduce((acc, r) => acc + (Number(r.points) || 0), 0);
  const maxStreak = readers.reduce((max, r) => Math.max(max, Number(r.currentStreak) || 0), 0);
  const maxPoints = readers.reduce((max, r) => Math.max(max, Number(r.points) || 0), 0);

  $('metricTotalReaders').textContent = totalReaders;
  if ($('metricLiveNow')) $('metricLiveNow').textContent = liveNow;
  $('metricActiveStreaks').textContent = activeStreaks;
  $('metricTotalPoints').textContent = totalPoints.toLocaleString();
  $('metricMaxStreak').textContent = `${maxStreak} days`;
  $('metricMaxPoints').textContent = `${maxPoints} pts`;

  // Update tab counts
  $('tabCountParticipants').textContent = totalReaders;

  // Department Breakdown
  renderDepartmentBars();

  // Milestone Progress
  const m3 = readers.filter((r) => Number(r.longestStreak) >= 3).length;
  const m7 = readers.filter((r) => Number(r.longestStreak) >= 7).length;
  const m14 = readers.filter((r) => Number(r.longestStreak) >= 14).length;
  const m25 = readers.filter((r) => Number(r.longestStreak) >= 25).length;

  $('mCount3').textContent = m3;
  $('mCount7').textContent = m7;
  $('mCount14').textContent = m14;
  $('mCount25').textContent = m25;

  // Year breakdown
  const yearCounts = { '1': 0, '2': 0, '3': 0, '4': 0, 'PG': 0 };
  readers.forEach((r) => {
    const yr = String(r.year || '1');
    if (yearCounts[yr] !== undefined) yearCounts[yr] += 1;
    else yearCounts['1'] += 1;
  });

  const yearContainer = $('yearPillsContainer');
  if (yearContainer) {
    yearContainer.innerHTML = Object.entries(yearCounts)
      .map(([yr, count]) => `
        <div class="milestone-box">
          <div class="milestone-box-head">
            <span class="milestone-badge">${yr === 'PG' ? 'PG' : yr + ' Year'}</span>
            <span class="milestone-count">${count}</span>
          </div>
          <span class="milestone-title">${totalReaders > 0 ? Math.round((count / totalReaders) * 100) : 0}% of readers</span>
        </div>
      `)
      .join('');
  }
}

function renderDepartmentBars() {
  const container = $('deptBarsList');
  if (!container) return;

  const readers = adminState.readers;
  const total = readers.length || 1;

  // Aggregate by department
  const counts = {};
  DEPARTMENTS.forEach((d) => { counts[d] = 0; });
  readers.forEach((r) => {
    if (r.dept && counts[r.dept] !== undefined) {
      counts[r.dept] += 1;
    } else if (r.dept) {
      counts[r.dept] = (counts[r.dept] || 0) + 1;
    }
  });

  const sortedDepts = Object.entries(counts).sort((a, b) => b[1] - a[1]);

  container.innerHTML = sortedDepts.map(([name, count]) => {
    const pct = Math.round((count / total) * 100);
    const shortName = name.replace(/^Department of\s+/i, '');
    return `
      <div class="dept-bar-item">
        <div class="dept-bar-labels">
          <span class="dept-bar-name" title="${name}">${shortName}</span>
          <span class="dept-bar-val">${count} (${pct}%)</span>
        </div>
        <div class="dept-bar-track">
          <div class="dept-bar-fill" style="width: ${pct}%"></div>
        </div>
      </div>
    `;
  }).join('');
}

/* ── Participants Directory ────────────────────────────────── */

function filterAndSortReaders() {
  const { search, dept, year, status, sort } = adminState.filters;
  const q = search.trim().toLowerCase();

  let list = adminState.readers.filter((r) => {
    // Search query
    if (q) {
      const matchName = (r.name || '').toLowerCase().includes(q);
      const matchRoll = (r.roll || '').toLowerCase().includes(q);
      const matchDept = (r.dept || '').toLowerCase().includes(q);
      if (!matchName && !matchRoll && !matchDept) return false;
    }

    // Department filter
    if (dept !== 'all' && r.dept !== dept) return false;

    // Year filter
    if (year !== 'all' && String(r.year) !== year) return false;

    // Status filter
    if (status === 'live' && !isReaderLive(r)) return false;
    if (status === 'active' && Number(r.currentStreak || 0) <= 0) return false;
    if (status === 'broken' && Number(r.currentStreak || 0) > 0) return false;

    return true;
  });

  // Sorting
  list.sort((a, b) => {
    if (sort === 'points_desc') {
      const pDiff = (Number(b.points) || 0) - (Number(a.points) || 0);
      if (pDiff !== 0) return pDiff;
      return (Number(b.currentStreak) || 0) - (Number(a.currentStreak) || 0);
    }
    if (sort === 'streak_desc') {
      const sDiff = (Number(b.currentStreak) || 0) - (Number(a.currentStreak) || 0);
      if (sDiff !== 0) return sDiff;
      return (Number(b.points) || 0) - (Number(a.points) || 0);
    }
    if (sort === 'longest_desc') {
      return (Number(b.longestStreak) || 0) - (Number(a.longestStreak) || 0);
    }
    if (sort === 'days_desc') {
      return (Number(b.totalDays) || 0) - (Number(a.totalDays) || 0);
    }
    if (sort === 'roll_asc') {
      return String(a.roll || '').localeCompare(String(b.roll || ''));
    }
    return 0;
  });

  return list;
}

function renderParticipants() {
  const tbody = $('participantsTableBody');
  if (!tbody) return;

  const filtered = filterAndSortReaders();
  const liveCount = adminState.readers.filter(isReaderLive).length;
  $('filteredParticipantsCount').textContent =
    `Showing ${filtered.length} of ${adminState.readers.length} participants · ${liveCount} live now`;

  if (!filtered.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align: center; padding: 32px; color: var(--ink-faint);">
          No participants match the selected filters.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered.map((r, index) => {
    let rankBadge = `<span class="rank-pill">${index + 1}</span>`;
    if (index === 0) rankBadge = `<span class="rank-pill gold" title="1st Place">1</span>`;
    else if (index === 1) rankBadge = `<span class="rank-pill silver" title="2nd Place">2</span>`;
    else if (index === 2) rankBadge = `<span class="rank-pill bronze" title="3rd Place">3</span>`;

    // Fallback: parse roll, dept, year from composite doc ID ("roll|dept|yearLabel program")
    const idParts = (r.id || '').includes('|') ? r.id.split('|') : [];
    const displayRoll = r.roll || idParts[0] || r.id || '—';
    const displayDept = r.dept || idParts[1] || '—';
    const displayName = r.name || displayRoll;
    const deptShort = displayDept.replace(/^Department of\s+/i, '');
    const yrRaw = r.year || (idParts[2] ? idParts[2].match(/^(\d+)/)?.[1] || (idParts[2].startsWith('PG') ? 'PG' : '') : '');
    const yrLabel = yrRaw === 'PG' ? 'PG' : (yrRaw ? `${yrRaw}Y` : '—');
    const staffMember = r.type === 'staff';
    const pastMode = r.pastAccess ? (r.pastAccessMode === 'read' ? 'read' : 'full') : 'none';
    const pastLabel = pastMode === 'full' ? 'Full' : 'Read';
    const wildcardUntil = Number(r.wildcardUntil) || 0;
    const wildcardDaysLeft = wildcardUntil > Date.now()
      ? Math.max(1, Math.ceil((wildcardUntil - Date.now()) / 86400000))
      : 0;

    const subLine = staffMember
      ? [roleLabel(r.role) || 'Staff', deptShort || ''].filter(Boolean).join(' · ')
      : `${displayRoll} · ${r.program || 'UG'}`;

    return `
      <tr data-roll="${displayRoll}">
        <td>${rankBadge}</td>
        <td class="roll-cell">
          <strong>${esc(displayName)}</strong>
          <span style="font-size: 0.74rem; color: var(--ink-faint);">${esc(subLine)}</span>
          ${r.earlyAccess ? '<span class="early-pill" title="Early access to the calendar">Early</span>' : ''}
          ${r.pastAccess ? `<span class="past-pill${pastMode === 'full' ? ' full' : ''}" title="${pastMode === 'full' ? 'Full access to past days' : 'Read-only access to past days'}">Past · ${pastLabel}</span>` : ''}
          ${wildcardDaysLeft ? `<span class="wildcard-pill" title="Joined through the wild card link">Wild · ${wildcardDaysLeft}d</span>` : ''}
          ${isReaderLive(r) ? '<span class="live-pill" title="Active in the app right now"><span class="live-dot"></span>Live</span>' : ''}
        </td>
        <td>
          <div style="font-weight: 500;">${esc(deptShort || '—')}</div>
          <div style="font-size: 0.74rem; color: var(--ink-faint);">${esc(staffMember ? 'Staff' : yrLabel)}</div>
        </td>
        <td>
          <span class="streak-val">${ICONS.flame}${r.currentStreak || 0}</span>
        </td>
        <td>${r.longestStreak || 0}d</td>
        <td>${r.totalDays || 0}d</td>
        <td>
          <span class="points-val">${ICONS.star}${r.points || 0}</span>
        </td>
        <td>
          <div class="action-btn-row">
            <button class="action-btn" data-action="view-reader" data-id="${esc(r.id || r.roll)}">Details</button>
            <button class="action-btn" data-action="edit-reader" data-id="${esc(r.id || r.roll)}">Edit</button>
            <button class="action-btn${r.earlyAccess ? ' primary' : ''}" data-action="toggle-early" data-id="${esc(r.id || r.roll)}" aria-pressed="${r.earlyAccess ? 'true' : 'false'}" title="Open the calendar before December 1">${r.earlyAccess ? 'Early ✓' : 'Early'}</button>
            <button class="action-btn${r.pastAccess ? ' primary' : ''}" data-action="toggle-past" data-id="${esc(r.id || r.roll)}" aria-pressed="${r.pastAccess ? 'true' : 'false'}" title="Choose full or read-only access to past days">${r.pastAccess ? `Past · ${pastLabel}` : 'Past'}</button>
            <button class="action-btn danger" data-action="delete-reader" data-id="${esc(r.id || r.roll)}">Delete</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  // Attach button listeners
  tbody.querySelectorAll('button[data-action="view-reader"]').forEach((btn) => {
    btn.addEventListener('click', () => openReaderModal(btn.dataset.id));
  });

  tbody.querySelectorAll('button[data-action="toggle-early"]').forEach((btn) => {
    btn.addEventListener('click', () => toggleEarlyAccess(btn.dataset.id, btn));
  });

  tbody.querySelectorAll('button[data-action="toggle-past"]').forEach((btn) => {
    btn.addEventListener('click', () => openPastAccessModal(btn.dataset.id));
  });

  tbody.querySelectorAll('button[data-action="edit-reader"]').forEach((btn) => {
    btn.addEventListener('click', () => openEditReaderModal(btn.dataset.id));
  });

  tbody.querySelectorAll('button[data-action="delete-reader"]').forEach((btn) => {
    btn.addEventListener('click', () => openDeleteReaderModal(btn.dataset.id));
  });
}

async function toggleEarlyAccess(id, btn) {
  const reader = adminState.readers.find((r) => (r.id || r.roll) === id);
  if (!reader) return;
  if (!adminState.backend) {
    showToast('Connect to Firebase before changing early access.');
    return;
  }
  const next = !reader.earlyAccess;
  btn.disabled = true;
  try {
    await adminState.backend.setEarlyAccess(id, next);
    reader.earlyAccess = next;
    renderParticipants();
    showToast(next ? `Early access enabled for ${reader.roll || id}.` : `Early access removed for ${reader.roll || id}.`);
  } catch (err) {
    showToast(err.message || 'Could not update early access.');
  } finally {
    btn.disabled = false;
  }
}

let pastAccessTargetId = null;

function openPastAccessModal(id) {
  const reader = adminState.readers.find((r) => (r.id || r.roll) === id);
  if (!reader) return;
  if (!adminState.backend) {
    showToast('Connect to Firebase before changing past-day access.');
    return;
  }
  pastAccessTargetId = id;
  const label = $('pastAccessReaderLabel');
  if (label) {
    label.textContent = reader.name
      ? `${reader.name} (${reader.roll || id})`
      : (reader.roll || id);
  }
  const mode = reader.pastAccess ? (reader.pastAccessMode === 'read' ? 'read' : 'full') : 'none';
  document.querySelectorAll('[data-past-mode]').forEach((btn) => {
    const current = btn.dataset.pastMode === mode;
    btn.classList.toggle('is-current', current);
    btn.setAttribute('aria-pressed', String(current));
  });
  const errorEl = $('pastAccessError');
  if (errorEl) errorEl.hidden = true;
  const removeBtn = $('removePastAccessBtn');
  if (removeBtn) removeBtn.disabled = mode === 'none';
  $('pastAccessModalBackdrop').hidden = false;
}

async function applyPastAccess(mode) {
  const id = pastAccessTargetId;
  const reader = adminState.readers.find((r) => (r.id || r.roll) === id);
  if (!reader || !adminState.backend) return;
  const buttons = document.querySelectorAll('[data-past-mode]');
  const removeBtn = $('removePastAccessBtn');
  buttons.forEach((btn) => { btn.disabled = true; });
  if (removeBtn) removeBtn.disabled = true;
  const errorEl = $('pastAccessError');
  if (errorEl) errorEl.hidden = true;
  try {
    await adminState.backend.setPastAccess(id, mode);
    reader.pastAccess = mode !== 'none';
    reader.pastAccessMode = mode === 'full' ? 'full' : 'read';
    $('pastAccessModalBackdrop').hidden = true;
    renderParticipants();
    const who = reader.roll || id;
    showToast(mode === 'full'
      ? `Full past-day access enabled for ${who}.`
      : mode === 'read'
        ? `Read-only past-day access enabled for ${who}.`
        : `Past-day access removed for ${who}.`);
  } catch (err) {
    if (errorEl) {
      errorEl.textContent = err.message || 'Could not update past-day access.';
      errorEl.hidden = false;
    }
  } finally {
    buttons.forEach((btn) => { btn.disabled = false; });
    if (removeBtn) removeBtn.disabled = !reader.pastAccess;
  }
}

function initParticipantsFilters() {
  // Populate Department Dropdown
  const deptSelect = $('filterDept');
  if (deptSelect) {
    deptSelect.innerHTML = `<option value="all">All Departments</option>` +
      DEPARTMENTS.map((d) => `<option value="${d}">${d.replace(/^Department of\s+/i, '')}</option>`).join('');
  }

  // Populate Year Dropdown
  const yearSelect = $('filterYear');
  if (yearSelect) {
    yearSelect.innerHTML = `<option value="all">All Years</option>` +
      YEARS.map((y) => `<option value="${y.value}">${y.label}</option>`).join('');
  }

  // Event Listeners
  $('searchParticipants')?.addEventListener('input', (e) => {
    adminState.filters.search = e.target.value;
    renderParticipants();
  });

  $('filterDept')?.addEventListener('change', (e) => {
    adminState.filters.dept = e.target.value;
    renderParticipants();
  });

  $('filterYear')?.addEventListener('change', (e) => {
    adminState.filters.year = e.target.value;
    renderParticipants();
  });

  $('filterStatus')?.addEventListener('change', (e) => {
    adminState.filters.status = e.target.value;
    renderParticipants();
  });

  $('sortParticipants')?.addEventListener('change', (e) => {
    adminState.filters.sort = e.target.value;
    renderParticipants();
  });

  $('clearFiltersBtn')?.addEventListener('click', () => {
    adminState.filters.search = '';
    adminState.filters.dept = 'all';
    adminState.filters.year = 'all';
    adminState.filters.status = 'all';
    adminState.filters.sort = 'points_desc';

    $('searchParticipants').value = '';
    $('filterDept').value = 'all';
    $('filterYear').value = 'all';
    $('filterStatus').value = 'all';
    $('sortParticipants').value = 'points_desc';

    renderParticipants();
  });
}

/* ── Participant Details Modal ─────────────────────────────── */

let readerModalState = {
  requestId: 0,
  reader: null,
  reads: {},
  filter: 'up-to-today'
};

function formatIstDateTime(ts) {
  const n = Number(ts);
  if (!Number.isFinite(n) || n <= 0) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata'
  }).format(new Date(n));
}

function summarizeScoring(reads, today) {
  const stats = computeStats(reads || {}, today, EVENT);
  let planDays = 0;
  let planPts = 0;
  let extraCount = 0;
  let extraPts = 0;
  let quizCount = 0;
  let quizPts = 0;

  for (const key of stats.readDays) {
    const entry = reads[key];
    if (!entry) continue;
    const totalDay = dayPoints(entry, EVENT.points);
    const qPts = entry.planRead ? Math.max(0, Math.min(10, Number(entry.quizPoints) || 0)) : 0;
    const readingOnly = Math.max(0, totalDay - qPts);
    const pPts = entry.planRead ? EVENT.points.plan : 0;
    if (entry.planRead) {
      planDays += 1;
      planPts += pPts;
    }
    const extras = Math.max(0, Number(entry.extraReads) || 0);
    extraCount += extras;
    extraPts += Math.max(0, readingOnly - pPts);
    if (entry.planRead && (entry.quizDone || entry.quizPoints != null)) {
      quizCount += 1;
      quizPts += qPts;
    }
  }

  return {
    stats,
    planDays,
    planPts,
    extraCount,
    extraPts,
    quizCount,
    quizPts,
    milestonePts: stats.milestonePoints,
    milestones: stats.milestones
  };
}

function formatQuizScoreLabel(entry) {
  if (!entry) return 'Not taken';
  const pts = entry.quizPoints != null ? Number(entry.quizPoints) : null;
  if (entry.quizCorrect != null && entry.quizTotal != null) {
    const ptText = pts != null ? ` (+${pts} ${pts === 1 ? 'pt' : 'pts'})` : '';
    return `${entry.quizCorrect}/${entry.quizTotal} correct${ptText}`;
  }
  if (pts != null) {
    const matchedIdx = QUIZ_REWARDS.indexOf(pts);
    if (matchedIdx !== -1) {
      return `${matchedIdx}/3 correct (+${pts} ${pts === 1 ? 'pt' : 'pts'})`;
    }
    return `+${pts} ${pts === 1 ? 'pt' : 'pts'}`;
  }
  if (entry.quizDone) return 'Completed (+0 pts)';
  return 'Not taken';
}

function renderScoreBreakdown(reader, reads) {
  const host = $('modalScoreBreakdown');
  const noteEl = $('modalScoreTotalNote');
  if (!host) return;

  const today = dayKey();
  const summary = summarizeScoring(reads, today);
  const milestoneDetail = summary.milestones.length
    ? summary.milestones.map((m) => `${m.label} (${m.days}d: +${m.points})`).join(' · ')
    : 'No milestones yet';

  if (noteEl) {
    const boardPts = Number(reader && reader.points) || 0;
    noteEl.textContent = boardPts === summary.stats.points
      ? `Total: ${summary.stats.points} pts`
      : `History total: ${summary.stats.points} pts · Synced board: ${boardPts} pts`;
  }

  host.innerHTML = `
    <div class="score-tile">
      <span class="score-tile-label">Daily Reading</span>
      <strong class="score-tile-pts">+${summary.planPts} pts</strong>
      <span class="score-tile-detail">${summary.planDays} ${summary.planDays === 1 ? 'day' : 'days'} × ${EVENT.points.plan} pts</span>
    </div>
    <div class="score-tile">
      <span class="score-tile-label">Extra Readings</span>
      <strong class="score-tile-pts">+${summary.extraPts} pts</strong>
      <span class="score-tile-detail">${summary.extraCount} ${summary.extraCount === 1 ? 'passage' : 'passages'} logged</span>
    </div>
    <div class="score-tile">
      <span class="score-tile-label">Quiz Bonus</span>
      <strong class="score-tile-pts">+${summary.quizPts} pts</strong>
      <span class="score-tile-detail">${summary.quizCount} ${summary.quizCount === 1 ? 'quiz' : 'quizzes'} scored</span>
    </div>
    <div class="score-tile">
      <span class="score-tile-label">Milestones</span>
      <strong class="score-tile-pts">+${summary.milestonePts} pts</strong>
      <span class="score-tile-detail">${esc(milestoneDetail)}</span>
    </div>
  `;
}

function renderDayHistory() {
  const host = $('modalDayHistory');
  if (!host) return;

  const reads = readerModalState.reads || {};
  const filter = readerModalState.filter || 'up-to-today';
  const today = dayKey();
  const totalDays = daysBetween(EVENT.start, EVENT.end) + 1;
  const items = [];

  for (let dayNum = 1; dayNum <= totalDays; dayNum += 1) {
    const date = dateForDay(EVENT.start, dayNum);
    const entry = reads[date] || null;
    const planEntry = PLAN.find((p) => p.day === dayNum);
    const counterEntry = COUNTER_ACTIVITIES[dayNum - 1];
    const extraCount = entry ? Math.max(0, Number(entry.extraReads) || 0) : 0;
    const hasActivity = Boolean(
      entry && (entry.planRead || extraCount > 0 || entry.counterDone || entry.quizDone || entry.quizPoints != null)
    );

    let statusKey = 'future';
    let statusLabel = 'Upcoming';
    if (entry && entry.planRead && entry.counterDone && (entry.quizDone || entry.quizPoints != null)) {
      statusKey = 'done';
      statusLabel = 'Completed';
    } else if (hasActivity) {
      statusKey = 'partial';
      statusLabel = 'Partial';
    } else if (date === today) {
      statusKey = 'today';
      statusLabel = 'Today · Pending';
    } else if (date < today) {
      statusKey = 'missed';
      statusLabel = 'Missed';
    }

    if (filter === 'up-to-today' && date > today && !hasActivity) continue;
    if (filter === 'active' && !hasActivity) continue;
    if (filter === 'missed' && statusKey !== 'missed') continue;

    const totalPts = entry ? dayPoints(entry, EVENT.points) : 0;
    const quizPts = entry && entry.planRead ? Math.max(0, Math.min(10, Number(entry.quizPoints) || 0)) : 0;
    const readingPts = Math.max(0, totalPts - quizPts);
    const planPts = entry && entry.planRead ? EVENT.points.plan : 0;
    const extraPts = Math.max(0, readingPts - planPts);
    const fallbackUpdated = entry && entry.updatedAt ? `Synced ${formatIstDateTime(entry.updatedAt)}` : '—';

    const readTime = entry && entry.planRead
      ? (entry.planReadAt ? formatIstDateTime(entry.planReadAt) : fallbackUpdated)
      : '—';
    const quizTaken = Boolean(entry && (entry.quizDone || entry.quizPoints != null));
    const quizTime = quizTaken
      ? (entry.quizAt ? formatIstDateTime(entry.quizAt) : fallbackUpdated)
      : '—';
    const counterTime = entry && entry.counterDone
      ? (entry.counterAt ? formatIstDateTime(entry.counterAt) : fallbackUpdated)
      : '—';

    const refs = Array.isArray(entry && entry.refs) ? entry.refs : [];
    const extraTimes = Array.isArray(entry && entry.extraReadsAt) ? entry.extraReadsAt : [];
    const extraItemsHtml = extraCount > 0
      ? `<ul class="day-extra-list">${Array.from({ length: Math.max(extraCount, refs.length) }, (_, idx) => {
          const refLabel = refs[idx] || `Extra passage ${idx + 1}`;
          const ts = extraTimes[idx] ? formatIstDateTime(extraTimes[idx]) : fallbackUpdated;
          return `<li class="day-extra-item"><span>${esc(refLabel)}</span><span class="day-activity-time">${esc(ts)}</span></li>`;
        }).join('')}</ul>`
      : '';

    const activityRowsHtml = hasActivity
      ? `
        <div class="day-activity-rows">
          <div class="day-activity-row">
            <div class="day-activity-main">
              <span class="day-activity-label">Reading</span>
              <span class="day-activity-state${entry.planRead ? '' : ' is-muted'}">${entry.planRead ? `Done (+${planPts} pts)` : 'Not completed'}</span>
            </div>
            <span class="day-activity-time">${esc(readTime)}</span>
          </div>
          <div class="day-activity-row">
            <div class="day-activity-main">
              <span class="day-activity-label">Quiz</span>
              <span class="day-activity-state${quizTaken ? '' : ' is-muted'}">${esc(formatQuizScoreLabel(entry))}</span>
            </div>
            <span class="day-activity-time">${esc(quizTime)}</span>
          </div>
          <div class="day-activity-row">
            <div class="day-activity-main">
              <span class="day-activity-label">Daily Task</span>
              <span class="day-activity-state${entry.counterDone ? '' : ' is-muted'}">${entry.counterDone ? `Done${counterEntry ? ` · ${esc(counterEntry.title)}` : ''}` : 'Pending'}</span>
            </div>
            <span class="day-activity-time">${esc(counterTime)}</span>
          </div>
          ${extraCount > 0 ? `
          <div class="day-activity-row">
            <div class="day-activity-main">
              <span class="day-activity-label">Extra Read</span>
              <span class="day-activity-state">${extraCount} logged (+${extraPts} pts)</span>
            </div>
          </div>
          ${extraItemsHtml}` : ''}
        </div>
      `
      : '';

    items.push(`
      <article class="day-history-card is-${statusKey}">
        <div class="day-card-head">
          <div class="day-card-title-wrap">
            <span class="day-card-title">Day ${dayNum} · ${esc(formatLongDate(date))}</span>
            <span class="day-card-ref">${esc(planEntry ? `${planEntry.ref} — ${planEntry.title}` : date)}</span>
          </div>
          <div class="day-card-badges">
            <span class="day-status-pill is-${statusKey}">${esc(statusLabel)}</span>
            <span class="day-pts-pill">${totalPts > 0 ? `+${totalPts} pts` : '0 pts'}</span>
          </div>
        </div>
        ${activityRowsHtml}
      </article>
    `);
  }

  host.innerHTML = items.length
    ? items.join('')
    : '<div class="day-history-empty">No days match this filter.</div>';
}

function setModalDayFilter(filter) {
  readerModalState.filter = filter;
  document.querySelectorAll('#modalDayFilters [data-day-filter]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.dayFilter === filter);
  });
  renderDayHistory();
}

async function openReaderModal(id) {
  const reader = adminState.readers.find((r) => (r.id || r.roll) === id);
  if (!reader) return;

  const requestId = ++readerModalState.requestId;
  readerModalState.reader = reader;
  readerModalState.reads = {};
  readerModalState.filter = 'up-to-today';
  document.querySelectorAll('#modalDayFilters [data-day-filter]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.dayFilter === 'up-to-today');
  });

  adminState.selectedReader = reader;
  $('modalName').textContent = reader.name || '—';
  $('modalRoll').textContent = reader.roll;
  if ($('modalPhone')) $('modalPhone').textContent = '…';
  $('modalGender').textContent = genderLabel(reader.gender) || '—';
  $('modalDept').textContent = reader.dept || '—';
  const staffMember = reader.type === 'staff';
  $('modalYear').textContent = staffMember
    ? `Staff (${roleLabel(reader.role) || 'Staff'})`
    : (reader.year ? `${reader.year} Year (${reader.program || 'UG'})` : '—');
  $('modalStreak').textContent = `${reader.currentStreak || 0} days (Best: ${reader.longestStreak || 0}d)`;
  $('modalTotalDays').textContent = `${reader.totalDays || 0} days`;
  $('modalPoints').textContent = `${reader.points || 0} pts`;
  if ($('modalCreatedAt')) {
    $('modalCreatedAt').textContent = reader.createdAt ? formatIstDateTime(reader.createdAt) : '…';
  }
  $('modalLastUpdated').textContent = reader.updatedAt ? formatIstDateTime(reader.updatedAt) : '—';

  const presenceEl = $('modalPresence');
  if (presenceEl) {
    const seen = Number((adminState.presence && adminState.presence[id]) || reader.lastSeen);
    presenceEl.textContent = isReaderLive(reader)
      ? 'Live in app now'
      : (Number.isFinite(seen) && seen > 0 ? `Last seen ${formatIstDateTime(seen)}` : 'Offline');
  }

  const breakdownEl = $('modalScoreBreakdown');
  if (breakdownEl) {
    breakdownEl.innerHTML = '<div class="score-breakdown-loading">Loading score breakdown…</div>';
  }
  if ($('modalScoreTotalNote')) $('modalScoreTotalNote').textContent = 'Loading…';
  const historyEl = $('modalDayHistory');
  if (historyEl) {
    historyEl.innerHTML = '<div class="day-history-empty">Loading daily history…</div>';
  }

  $('readerModalBackdrop').hidden = false;

  if (!adminState.backend) {
    if ($('modalPhone')) $('modalPhone').textContent = '—';
    if ($('modalCreatedAt')) $('modalCreatedAt').textContent = '—';
    if (breakdownEl) breakdownEl.innerHTML = '<div class="score-breakdown-loading">Connect to Firebase to view history.</div>';
    if (historyEl) historyEl.innerHTML = '<div class="day-history-empty">Connect to Firebase to view daily history.</div>';
    return;
  }

  const [recordResult, daysResult] = await Promise.allSettled([
    adminState.backend.getReader(id),
    adminState.backend.getDays(id)
  ]);

  if (requestId !== readerModalState.requestId) return;

  const record = recordResult.status === 'fulfilled' ? recordResult.value : null;
  if ($('modalPhone')) {
    $('modalPhone').textContent = record && record.phone ? maskPhone(record.phone) : '—';
  }
  if ($('modalCreatedAt')) {
    const createdTs = (record && record.createdAt) || reader.createdAt;
    $('modalCreatedAt').textContent = createdTs ? formatIstDateTime(createdTs) : '—';
  }
  if (record && record.updatedAt && $('modalLastUpdated')) {
    const bestUpdated = Math.max(Number(record.updatedAt) || 0, Number(reader.updatedAt) || 0);
    $('modalLastUpdated').textContent = bestUpdated ? formatIstDateTime(bestUpdated) : '—';
  }

  if (daysResult.status === 'fulfilled') {
    readerModalState.reads = daysResult.value || {};
    renderScoreBreakdown(reader, readerModalState.reads);
    renderDayHistory();
  } else {
    console.warn('Could not load reader days', daysResult.reason);
    if ($('modalScoreTotalNote')) $('modalScoreTotalNote').textContent = 'Unavailable';
    if (breakdownEl) {
      breakdownEl.innerHTML = '<div class="score-breakdown-loading">Could not load score breakdown.</div>';
    }
    if (historyEl) {
      historyEl.innerHTML = '<div class="day-history-empty">Could not load daily history. Check organizer permissions or connection.</div>';
    }
  }
}

function initModals() {
  $('closeReaderModal')?.addEventListener('click', () => {
    $('readerModalBackdrop').hidden = true;
  });
  $('testMemoryBtn')?.addEventListener('click', openLocalMemoryTest);
  $('testReaderMemoryBtn')?.addEventListener('click', openReaderMemoryTest);

  $('readerModalBackdrop')?.addEventListener('click', (e) => {
    if (e.target === $('readerModalBackdrop')) {
      $('readerModalBackdrop').hidden = true;
    }
  });

  $('modalDayFilters')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-day-filter]');
    if (!btn) return;
    setModalDayFilter(btn.dataset.dayFilter);
  });

  // Edit Participant Modal
  populateEditReaderSelects();
  $('closeEditReaderModal')?.addEventListener('click', () => { $('editReaderModalBackdrop').hidden = true; });
  $('cancelEditReaderBtn')?.addEventListener('click', () => { $('editReaderModalBackdrop').hidden = true; });
  $('editReaderModalBackdrop')?.addEventListener('click', (e) => {
    if (e.target === $('editReaderModalBackdrop')) $('editReaderModalBackdrop').hidden = true;
  });
  $('editReaderForm')?.addEventListener('submit', handleEditReaderSubmit);

  // Past-Day Access Modal
  document.querySelectorAll('[data-past-mode]').forEach((btn) => {
    btn.addEventListener('click', () => applyPastAccess(btn.dataset.pastMode));
  });
  $('removePastAccessBtn')?.addEventListener('click', () => applyPastAccess('none'));
  $('closePastAccessModal')?.addEventListener('click', () => { $('pastAccessModalBackdrop').hidden = true; });
  $('cancelPastAccessBtn')?.addEventListener('click', () => { $('pastAccessModalBackdrop').hidden = true; });
  $('pastAccessModalBackdrop')?.addEventListener('click', (e) => {
    if (e.target === $('pastAccessModalBackdrop')) $('pastAccessModalBackdrop').hidden = true;
  });

  // Delete Participant Modal
  $('confirmDeleteReaderBtn')?.addEventListener('click', confirmDeleteReader);
  $('closeDeleteReaderModal')?.addEventListener('click', () => { $('deleteReaderModalBackdrop').hidden = true; });
  $('cancelDeleteReaderBtn')?.addEventListener('click', () => { $('deleteReaderModalBackdrop').hidden = true; });
  $('deleteReaderModalBackdrop')?.addEventListener('click', (e) => {
    if (e.target === $('deleteReaderModalBackdrop')) $('deleteReaderModalBackdrop').hidden = true;
  });
}

function populateEditReaderSelects() {
  const genderSel = $('editReaderGender');
  if (genderSel) {
    genderSel.innerHTML = `<option value="">—</option>` +
      GENDERS.map((g) => `<option value="${esc(g.value)}">${esc(g.label)}</option>`).join('');
  }
  const deptSel = $('editReaderDept');
  if (deptSel) {
    deptSel.innerHTML = DEPARTMENTS.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join('');
  }
  const yearSel = $('editReaderYear');
  if (yearSel) {
    yearSel.innerHTML = YEARS.map((y) => `<option value="${esc(y.value)}">${esc(y.label)}</option>`).join('');
  }
  const progSel = $('editReaderProgram');
  if (progSel) {
    progSel.innerHTML = PROGRAMS.map((p) => `<option value="${esc(p.value)}">${esc(p.label)}</option>`).join('');
  }
}

function openEditReaderModal(id) {
  const reader = adminState.readers.find((r) => (r.id || r.roll) === id);
  if (!reader) return;

  $('editReaderId').value = reader.id || reader.roll;
  $('editReaderName').value = reader.name || '';
  $('editReaderRoll').value = reader.roll || '';
  $('editReaderGender').value = reader.gender || '';
  $('editReaderDept').value = reader.dept || DEPARTMENTS[0];
  $('editReaderYear').value = reader.year || '1';
  $('editReaderProgram').value = reader.program || 'UG';
  $('editReaderError').hidden = true;
  $('editReaderModalBackdrop').hidden = false;
}

async function handleEditReaderSubmit(e) {
  e.preventDefault();
  if (!adminState.backend) {
    showToast('Connect to Firebase before editing participants.');
    return;
  }
  const id = $('editReaderId').value;
  const name = $('editReaderName').value.trim();
  const roll = $('editReaderRoll').value.trim();
  const gender = $('editReaderGender').value;
  const dept = $('editReaderDept').value;
  const year = $('editReaderYear').value;
  const program = $('editReaderProgram').value;
  const errEl = $('editReaderError');

  if (name.length < 2) {
    errEl.textContent = 'Name must be at least 2 characters.';
    errEl.hidden = false;
    return;
  }
  if (!roll) {
    errEl.textContent = 'Roll number is required.';
    errEl.hidden = false;
    return;
  }

  errEl.hidden = true;
  const btn = $('saveEditReaderBtn');
  btn.disabled = true;
  try {
    const patch = { name, roll, gender, dept, year, program };
    await adminState.backend.adminUpdateReader(id, patch);
    const local = adminState.readers.find((r) => (r.id || r.roll) === id);
    if (local) Object.assign(local, patch);
    $('editReaderModalBackdrop').hidden = true;
    renderAll();
    showToast(`Updated participant ${name}.`);
  } catch (err) {
    errEl.textContent = err.message || 'Could not update participant.';
    errEl.hidden = false;
  } finally {
    btn.disabled = false;
  }
}

let deleteTargetId = null;

function openDeleteReaderModal(id) {
  const reader = adminState.readers.find((r) => (r.id || r.roll) === id);
  if (!reader) return;
  if (!adminState.backend) {
    showToast('Connect to Firebase before deleting participants.');
    return;
  }
  deleteTargetId = id;
  const label = reader.name ? `${reader.name} (${reader.roll})` : reader.roll;
  const labelEl = $('deleteReaderLabel');
  if (labelEl) labelEl.textContent = label;
  const errorEl = $('deleteReaderError');
  if (errorEl) errorEl.hidden = true;
  const confirmBtn = $('confirmDeleteReaderBtn');
  if (confirmBtn) {
    confirmBtn.disabled = false;
    confirmBtn.textContent = 'Delete';
  }
  $('deleteReaderModalBackdrop').hidden = false;
}

async function confirmDeleteReader() {
  const id = deleteTargetId;
  const reader = adminState.readers.find((r) => (r.id || r.roll) === id);
  if (!reader || !adminState.backend) return;
  const label = reader.name ? `${reader.name} (${reader.roll})` : reader.roll;
  const confirmBtn = $('confirmDeleteReaderBtn');
  const errorEl = $('deleteReaderError');
  if (errorEl) errorEl.hidden = true;
  if (confirmBtn) {
    confirmBtn.disabled = true;
    confirmBtn.textContent = 'Deleting…';
  }
  try {
    await adminState.backend.adminDeleteReader(id, reader);
    adminState.readers = adminState.readers.filter((r) => (r.id || r.roll) !== id);
    $('deleteReaderModalBackdrop').hidden = true;
    renderAll();
    showToast(`Deleted participant ${label}.`);
  } catch (err) {
    if (errorEl) {
      errorEl.textContent = err.message || 'Could not delete participant.';
      errorEl.hidden = false;
    }
  } finally {
    if (confirmBtn) {
      confirmBtn.disabled = false;
      confirmBtn.textContent = 'Delete';
    }
  }
}

/* ── Export & Print ─────────────────────────────────────────── */

function initExportHandlers() {
  $('exportParticipantsCsvBtn')?.addEventListener('click', () => {
    exportParticipantsCSV();
  });

  $('exportJsonBackupBtn')?.addEventListener('click', () => {
    exportFullJSON();
  });

  $('printLeaderboardBtn')?.addEventListener('click', () => {
    window.print();
  });
}

function escapeCSV(val) {
  const str = String(val === undefined || val === null ? '' : val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadFile(content, fileName, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function exportParticipantsCSV() {
  const readers = adminState.readers;
  if (!readers.length) {
    showToast('No participants to export.');
    return;
  }

  const headers = ['Roll Number', 'Name', 'Gender', 'Department', 'Year', 'Program', 'Current Streak', 'Longest Streak', 'Total Days', 'Points', 'Live Now', 'Last Updated'];
  const rows = readers.map((r) => [
    r.roll,
    r.name || '',
    genderLabel(r.gender) || '',
    r.dept || '',
    r.year || '',
    r.program || '',
    r.currentStreak || 0,
    r.longestStreak || 0,
    r.totalDays || 0,
    r.points || 0,
    isReaderLive(r) ? 'Yes' : 'No',
    r.updatedAt ? new Date(r.updatedAt).toISOString() : ''
  ]);

  const csv = [headers.map(escapeCSV).join(','), ...rows.map((row) => row.map(escapeCSV).join(','))].join('\r\n');
  downloadFile(csv, `advent-2026-participants-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8;');
  showToast('Participants CSV exported!');
}

function exportFullJSON() {
  const backup = {
    event: EVENT,
    exportedAt: new Date().toISOString(),
    participants: adminState.readers
  };
  const json = JSON.stringify(backup, null, 2);
  downloadFile(json, `advent-2026-full-backup-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
  showToast('JSON backup exported!');
}

/* ── Memory Book Test Preview ──────────────────────────────── */

const MEMORY_TEST_STORAGE_KEY = 'xmas2026.memoryTest.v1';

function openLocalMemoryTest() {
  let profile = null;
  try {
    profile = JSON.parse(localStorage.getItem('xmas2026.profile.v1') || 'null');
  } catch (err) {
    profile = null;
  }
  if (!profile || !profile.roll) {
    showToast('No student account is saved on this device. Open the Student App and register or restore first.');
    return;
  }
  window.open(new URL('index.html?memory=test', window.location.href).href, '_blank');
}

async function openReaderMemoryTest() {
  const reader = adminState.selectedReader || readerModalState.reader;
  if (!reader) {
    showToast('Open a participant profile first.');
    return;
  }
  // Open the tab synchronously so popup blockers treat it as part of the click.
  const previewWindow = window.open('about:blank', '_blank');
  const id = reader.id || reader.roll;
  let reads = readerModalState.reads || {};
  if (adminState.backend) {
    try {
      reads = (await adminState.backend.getDays(id)) || reads;
    } catch (err) {
      console.warn('Could not refresh reader days for memory test', err);
    }
  }
  const payload = {
    profile: {
      id,
      roll: reader.roll || id,
      name: reader.name || '',
      dept: reader.dept || '',
      year: reader.year || '',
      program: reader.program || '',
      type: reader.type || '',
      role: reader.role || ''
    },
    reads,
    savedAt: Date.now()
  };
  try {
    localStorage.setItem(MEMORY_TEST_STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    if (previewWindow) previewWindow.close();
    showToast('Could not store the memory test preview data.');
    return;
  }
  const url = new URL('index.html?memory=preview', window.location.href).href;
  if (previewWindow) {
    previewWindow.location.href = url;
  } else {
    showToast('Allow pop-ups to open the memory book test.');
    return;
  }
  showToast(`Opening memory book test for ${reader.name || reader.roll}.`);
}

/* ── Event Configuration ────────────────────────────────────── */

function renderConfigInfo() {
  $('cfgOrg').textContent = `${EVENT.org} · ${EVENT.college}`;
  $('cfgDates').textContent = `${EVENT.start} to ${EVENT.end} (${EVENT.timezone})`;
  $('cfgPointsRules').textContent = `Plan: +${EVENT.points.plan} pts, Extras: +${EVENT.points.extra} pts (unlimited/day), No daily cap`;
}

/* ── Firebase Usage & Quota ─────────────────────────────────── */

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function renderFirebaseUsage() {
  const statusEl = $('fbStatus');
  if (!statusEl) return;

  const cfg = (typeof window !== 'undefined' && window.FIREBASE_CONFIG) || {};
  const projectId = cfg.projectId || 'Not configured';
  const connected = Boolean(adminState.backend);

  statusEl.textContent = connected ? 'Connected' : 'Offline';
  statusEl.style.color = connected ? 'var(--green)' : 'var(--red)';
  if ($('fbProjectSub')) $('fbProjectSub').textContent = `Project: ${projectId}`;

  const readers = adminState.readers || [];
  const readerCount = readers.length;
  const dayDocCount = readers.reduce((sum, r) => sum + (Number(r.totalDays) || 0), 0);
  const presenceCount = readerCount; // at most one presence doc per reader
  const configCount = 1; // config/earlyAccess
  const totalDocs = readerCount * 2 + dayDocCount + presenceCount + configCount;

  // Conservative average Firestore document sizes (including field names & metadata overhead)
  const boardBytes = readerCount * 420;
  const readerBytes = readerCount * 520;
  const dayBytes = dayDocCount * 220;
  const presenceBytes = readerCount * 120;
  const configBytes = configCount * 140;
  const totalBytes = boardBytes + readerBytes + dayBytes + presenceBytes + configBytes;

  // Conservative daily read/write estimates:
  // Each active reader opens app ~2x/day (hydrating self + board) + live listener updates
  const activeCount = Math.max(readerCount, 1);
  const estReadsPerDay = readerCount === 0
    ? 0
    : activeCount * (readerCount + 6);
  const estWritesPerDay = readerCount === 0
    ? 0
    : activeCount * 3; // daily day doc + reader + board sync

  if ($('fbTotalDocs')) $('fbTotalDocs').textContent = totalDocs.toLocaleString();
  if ($('fbDocsSub')) {
    $('fbDocsSub').textContent = `${readerCount} profiles · ${dayDocCount} check-ins`;
  }
  if ($('fbStorageUsed')) $('fbStorageUsed').textContent = formatBytes(totalBytes);
  if ($('fbEstReads')) $('fbEstReads').textContent = estReadsPerDay.toLocaleString();
  if ($('fbReadsSub')) {
    const pct = ((estReadsPerDay / 50000) * 100).toFixed(1);
    $('fbReadsSub').textContent = `${pct}% of 50,000 / day Spark limit`;
  }

  const consoleLink = $('fbConsoleLink');
  if (consoleLink && cfg.projectId) {
    consoleLink.href = `https://console.firebase.google.com/project/${encodeURIComponent(cfg.projectId)}/firestore/usage`;
  }

  const quotaEl = $('fbQuotaBars');
  if (quotaEl) {
    const quotas = [
      { label: 'Est. Daily Reads', used: estReadsPerDay, limit: 50000, unit: 'reads' },
      { label: 'Est. Daily Writes', used: estWritesPerDay, limit: 20000, unit: 'writes' },
      { label: 'Stored Firestore Data', used: totalBytes, limit: 1024 * 1024 * 1024, format: formatBytes, limitLabel: '1 GiB' }
    ];
    quotaEl.innerHTML = quotas.map((q) => {
      const pct = Math.min(100, (q.used / q.limit) * 100);
      const cls = pct >= 85 ? 'is-danger' : pct >= 60 ? 'is-warn' : '';
      const usedText = q.format ? q.format(q.used) : q.used.toLocaleString();
      const limitText = q.limitLabel || `${q.limit.toLocaleString()} ${q.unit}`;
      return `
        <div class="fb-quota-item">
          <div class="fb-quota-head">
            <strong>${esc(q.label)}</strong>
            <span>${esc(usedText)} / ${esc(limitText)} (${pct.toFixed(1)}%)</span>
          </div>
          <div class="fb-quota-track">
            <div class="fb-quota-fill ${cls}" style="width: ${Math.max(pct, q.used > 0 ? 1.5 : 0)}%;"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  const metaEl = $('fbProjectMeta');
  if (metaEl) {
    const rows = [
      ['Project ID', cfg.projectId || '—', true],
      ['Auth Domain', cfg.authDomain || '—', true],
      ['Auth Mode', 'Anonymous Auth + Admin PIN', false],
      ['Sync Engine', 'Firestore Real-time (onSnapshot)', false],
      ['Spark Plan Limits', '50k reads · 20k writes · 1 GiB/day', false]
    ];
    metaEl.innerHTML = rows.map(([k, v, isCode]) => `
      <div class="fb-meta-row">
        <span>${esc(k)}</span>
        ${isCode ? `<code>${esc(v)}</code>` : `<strong>${esc(v)}</strong>`}
      </div>
    `).join('');
  }

  const tbody = $('fbCollectionsBody');
  if (tbody) {
    const collections = [
      { path: 'board/{key}', purpose: 'Public leaderboard projections', docs: readerCount, bytes: boardBytes, rule: 'Signed-in read · Owner write' },
      { path: 'readers/{key}', purpose: 'Private student profiles & phones', docs: readerCount, bytes: readerBytes, rule: 'Owner-only read/write' },
      { path: 'readers/{key}/days/{day}', purpose: 'Daily reading & points check-ins', docs: dayDocCount, bytes: dayBytes, rule: 'Owner-only read/write' },
      { path: 'presence/{key}', purpose: 'Organizer-only live presence stamps', docs: presenceCount, bytes: presenceBytes, rule: 'Organizer read · Owner write' },
      { path: 'pushSubscriptions/{key}', purpose: 'Reminder settings & FCM tokens', docs: (adminState.pushSubs || []).length, bytes: (adminState.pushSubs || []).length * 320, rule: 'Owner & Organizer read · Owner write' },
      { path: 'announcements/{id}', purpose: 'Organizer broadcasts', docs: (adminState.announcements || []).length, bytes: (adminState.announcements || []).length * 280, rule: 'Signed-in read · Organizer write' },
      { path: 'config/earlyAccess', purpose: 'Global early access toggle', docs: configCount, bytes: configBytes, rule: 'Public read' }
    ];
    tbody.innerHTML = collections.map((c) => `
      <tr>
        <td><code>${esc(c.path)}</code></td>
        <td>${esc(c.purpose)}</td>
        <td><strong>${c.docs.toLocaleString()}</strong></td>
        <td>${esc(formatBytes(c.bytes))}</td>
        <td style="color: var(--ink-soft); font-size: 0.8rem;">${esc(c.rule)}</td>
      </tr>
    `).join('');
  }
}

/* ── UI Feedback Helpers ───────────────────────────────────── */

let toastTimeout = null;
function showToast(msg) {
  const toast = $('toast');
  const text = $('toastText');
  if (!toast || !text) return;

  text.textContent = msg;
  toast.hidden = false;
  toast.classList.add('visible');

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove('visible');
    toast.hidden = true;
  }, 3200);
}

function showLoading(show) {
  const spinner = $('loadingSpinner');
  if (spinner) spinner.hidden = !show;
}

/* ── Initialization ────────────────────────────────────────── */

window.addEventListener('DOMContentLoaded', async () => {
  initTheme();

  // Auth setup — Firebase Email/Password
  $('loginForm')?.addEventListener('submit', handleLogin);
  $('lockBtn')?.addEventListener('click', handleLogout);

  // Tab setup
  initTabs();

  // Toolbar & filter setup
  initParticipantsFilters();

  // Modals & Handlers
  initModals();
  initExportHandlers();
  initAnnouncementsHandlers();
  initWildcardHandlers();

  // Refresh button
  $('refreshBtn')?.addEventListener('click', async () => {
    if (!adminState.backend) {
      await bootPortal();
      return;
    }
    showToast('Refreshing data...');
    await refreshData();
    showToast('Data refreshed!');
  });

  // Boot Firebase auth then listen for sign-in state
  await initAdminFirebase();
  checkAuth();
});
