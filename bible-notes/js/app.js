/* Christmas 2026 — Jesus Youth · Pazhassi Raja College
   Local-first reading, streaks, and a shared leaderboard. */
import { EVENT, DEPARTMENTS, YEARS, PROGRAMS, GENDERS, STAFF_ROLES, COUNTER_ACTIVITIES, yearLabel, readerKey, isStaff, staffId, roleLabel } from './config.js';
import { PLAN, DAILY_VERSES, EDITION } from './plan.js';
import { PLAN_ML } from './plan-ml.js';
import { QUIZZES, QUIZ_REWARDS } from './quiz.js';
import { QUIZZES_ML } from './quiz-ml.js';
import { COUNTER_ACTIVITIES_ML } from './counter-ml.js';
import {
  BOOKS, chaptersFor, formatBookName, assembleReference,
  normalizeRoll, isValidRoll
} from './refs.js';
import {
  dayKey, daysBetween, dateForDay, eventPhase, todayIndex, dayPoints, computeStats,
  buildDayStates, formatLongDate, daysUntil, canMarkDay, isReadDay
} from './streak.js';
import * as store from './store.js';
import { initBackend } from './backend.js';
import { enhanceSelects } from './select.js';
import { createTour } from './tour.js';
import {
  loadNotifyPrefs,
  saveNotifyPrefs,
  getNotificationSupport,
  buildNotificationMessage,
  requestNotificationSetup,
  listenForegroundPush,
  showLocalNotification,
  downloadCalendarReminder,
  formatReminderHour
} from './notifications.js';

const $ = (id) => document.getElementById(id);

const dom = {
  cover: $('cover'),
  openBtn: $('openBtn'),
  app: $('app'),
  appHeader: $('appHeader'),
  main: $('main'),
  nav: $('bottomNav'),
  navIndicator: $('navIndicator'),
  coverOrg: $('coverOrg'),
  coverTitle: $('coverTitle'),
  coverSub: $('coverSub'),
  coverEdition: $('coverEdition'),
  themeBtn: $('themeBtn'),
  settingsBtn: $('settingsBtn'),
  dailyText: $('dailyText'),
  dailyRef: $('dailyRef'),
  adventStrip: $('adventStrip'),
  adventProgress: $('adventProgress'),
  adventHint: $('adventHint'),
  readingCard: $('readingCard'),
  bibleLangSwitch: $('bibleLangSwitch'),
  readingDay: $('readingDay'),
  readingTheme: $('readingTheme'),
  readingRef: $('readingRef'),
  readingTitle: $('readingTitle'),
  passageText: $('passageText'),
  readingPrompt: $('readingPrompt'),
  markReadBtn: $('markReadBtn'),
  extraReadBtn: $('extraReadBtn'),
  readStatus: $('readStatus'),
  counterActivityBox: $('counterActivityBox'),
  counterActivityKicker: $('counterActivityKicker'),
  counterActivityBadge: $('counterActivityBadge'),
  counterActivityTitle: $('counterActivityTitle'),
  counterActivityDesc: $('counterActivityDesc'),
  counterActivityBtn: $('counterActivityBtn'),
  streakNumber: $('streakNumber'),
  streakLabel: $('streakLabel'),
  streakNote: $('streakNote'),
  streakFlame: $('streakFlame'),
  statPoints: $('statPoints'),
  statDays: $('statDays'),
  statLongest: $('statLongest'),
  journeyHero: $('journeyHero'),
  journeyGrid: $('journeyGrid'),
  badges: $('badges'),
  pointsBreakdown: $('pointsBreakdown'),
  boardTabs: $('boardTabs'),
  refreshBoard: $('refreshBoard'),
  exportBoard: $('exportBoard'),
  boardList: $('boardList'),
  boardFoot: $('boardFoot'),
  settingsDialog: $('settingsDialog'),
  closeSettings: $('closeSettings'),
  profileSummary: $('profileSummary'),
  fontRange: $('fontRange'),
  fontValue: $('fontValue'),
  exportBtn: $('exportBtn'),
  importBtn: $('importBtn'),
  importFile: $('importFile'),
  printBtn: $('printBtn'),
  leaveDevice: $('leaveDevice'),
  syncNote: $('syncNote'),
  syncNote2: $('syncNote2'),
  dailyLabel: $('dailyLabel'),
  headerGreetingBar: $('headerGreetingBar'),
  headerUserName: $('headerUserName'),
  headerGreetingSub: $('headerGreetingSub'),
  todayProgressRing: $('todayProgressRing'),
  todayRingFill: $('todayRingFill'),
  todayRingValue: $('todayRingValue'),
  openReadingBtn: $('openReadingBtn'),
  quickExtraBtn: $('quickExtraBtn'),
  quickStreakBtn: $('quickStreakBtn'),
  quickBoardBtn: $('quickBoardBtn'),
  centerActionBtn: $('centerActionBtn'),
  navProfileBtn: $('navProfileBtn'),
  openMemoryBtn: $('openMemoryBtn'),
  journeyMemoryBtn: $('journeyMemoryBtn'),
  memoryDialog: $('memoryDialog'),
  memoryCloseX: $('memoryCloseX'),
  memoryTitle: $('memoryTitle'),
  memorySubtitle: $('memorySubtitle'),
  memoryHero: $('memoryHero'),
  memoryStats: $('memoryStats'),
  memoryDoorsNote: $('memoryDoorsNote'),
  memoryMosaic: $('memoryMosaic'),
  memoryTimeline: $('memoryTimeline'),
  memoryExperience: $('memoryExperience'),
  memorySavedNote: $('memorySavedNote'),
  memoryCharCount: $('memoryCharCount'),
  memoryClose: $('memoryClose'),
  memoryDownloadBtn: $('memoryDownloadBtn'),
  memoryShareBtn: $('memoryShareBtn'),
  memoryShareNote: $('memoryShareNote'),
  memoryCinema: $('memoryCinema'),
  memoryStage: $('memoryStage'),
  memorySceneCount: $('memorySceneCount'),
  memoryProgress: $('memoryProgress'),
  memoryBackBtn: $('memoryBackBtn'),
  memoryNextBtn: $('memoryNextBtn'),
  memoryDots: $('memoryDots'),
  memoryChapterPrev: $('memoryChapterPrev'),
  memoryChapterNext: $('memoryChapterNext'),
  memoryChapterLabel: $('memoryChapterLabel'),
  onboarding: $('onboarding'),
  registerBtn: $('registerBtn'),
  accountBtn: $('accountBtn'),
  accountLabel: $('accountLabel'),
  coverRegBtn: $('coverRegBtn'),
  coverPreviewBtn: $('coverPreviewBtn'),
  coverThemeBtn: $('coverThemeBtn'),
  helpBtn: $('helpBtn'),
  coverAvatar: $('coverAvatar'),
  coverIdentityName: $('coverIdentityName'),
  coverIdentitySub: $('coverIdentitySub'),
  coverStats: $('coverStats'),
  coverStreak: $('coverStreak'),
  coverPoints: $('coverPoints'),
  coverDays: $('coverDays'),
  coverCountdown: $('coverCountdown'),
  closeOnboarding: $('closeOnboarding'),
  cancelOnboarding: $('cancelOnboarding'),
  guestBanner: $('guestBanner'),
  guestBannerBtn: $('guestBannerBtn'),
  guestReadingHint: $('guestReadingHint'),
  guestInlineRegisterBtn: $('guestInlineRegisterBtn'),
  onboardForm: $('onboardForm'),
  onboardDesc: $('onboardDesc'),
  obWildcardNote: $('obWildcardNote'),
  onboardSubmit: $('onboardSubmit'),
  onboardTabs: document.querySelectorAll('#onboarding .onboard-tabs'),
  obProgress: $('obProgress'),
  obProgressText: $('obProgressText'),
  obSuccess: $('obSuccess'),
  obSuccessTitle: $('obSuccessTitle'),
  obSuccessText: $('obSuccessText'),
  obTabRegister: $('obTabRegister'),
  obRestoreToggle: $('obRestoreToggle'),
  obTypeTabs: $('obTypeTabs'),
  obTypeStudent: $('obTypeStudent'),
  obTypeStaff: $('obTypeStaff'),
  obName: $('obName'),
  obPhone: $('obPhone'),
  obRoll: $('obRoll'),
  obGender: $('obGender'),
  obDept: $('obDept'),
  obDeptField: $('obDeptField'),
  obYear: $('obYear'),
  obProgram: $('obProgram'),
  obStaffRole: $('obStaffRole'),
  obError: $('obError'),
  deptList: $('deptList'),
  bookList: $('bookList'),
  chapterList: $('chapterList'),
  extraDialog: $('extraDialog'),
  extraForm: $('extraForm'),
  extraBook: $('extraBook'),
  extraChapter: $('extraChapter'),
  extraVerse: $('extraVerse'),
  extraPreview: $('extraPreview'),
  extraCancel: $('extraCancel'),
  recoveryDialog: $('recoveryDialog'),
  recoveryTitle: $('recoveryTitle'),
  recoveryText: $('recoveryText'),
  recoveryRoll: $('recoveryRoll'),
  recoveryPhone: $('recoveryPhone'),
  recoveryRetry: $('recoveryRetry'),
  recoveryReset: $('recoveryReset'),
  recoveryClose: $('recoveryClose'),
  dayCompleteDialog: $('dayCompleteDialog'),
  dayCompleteConfetti: $('dayCompleteConfetti'),
  dayCompleteKicker: $('dayCompleteKicker'),
  dayCompleteTitle: $('dayCompleteTitle'),
  dayCompleteText: $('dayCompleteText'),
  dayCompleteEarned: $('dayCompleteEarned'),
  dayEarnedBreakdown: $('dayEarnedBreakdown'),
  dayCompleteStreak: $('dayCompleteStreak'),
  dayCompletePoints: $('dayCompletePoints'),
  dayCompleteRank: $('dayCompleteRank'),
  dayCompleteDays: $('dayCompleteDays'),
  dayCompleteBoardList: $('dayCompleteBoardList'),
  dayCompleteBoardYou: $('dayCompleteBoardYou'),
  dayCompleteBoardEmpty: $('dayCompleteBoardEmpty'),
  dayCompleteBoardBtn: $('dayCompleteBoardBtn'),
  dayCompleteClose: $('dayCompleteClose'),
  quizDialog: $('quizDialog'),
  quizForm: $('quizForm'),
  quizKicker: $('quizKicker'),
  quizTitle: $('quizTitle'),
  quizSubtitle: $('quizSubtitle'),
  quizPrev: $('quizPrev'),
  quizProgress: $('quizProgress'),
  quizNext: $('quizNext'),
  quizQuestions: $('quizQuestions'),
  quizFeedback: $('quizFeedback'),
  quizSubmit: $('quizSubmit'),
  quizClose: $('quizClose'),
  toast: $('toast'),
  toastText: $('toastText'),
  toastAction: $('toastAction'),
  replayTourBtn: $('replayTourBtn'),
  tourLayer: $('tourLayer'),
  tourSpot: $('tourSpot'),
  tourTip: $('tourTip'),
  announcementBanner: $('announcementBanner'),
  announcementTitle: $('announcementTitle'),
  announcementBody: $('announcementBody'),
  announcementDismissBtn: $('announcementDismissBtn'),
  notifyPromptCard: $('notifyPromptCard'),
  notifyPromptEnableBtn: $('notifyPromptEnableBtn'),
  notifyPromptDismissBtn: $('notifyPromptDismissBtn'),
  notifyToggle: $('notifyToggle'),
  notifyHour: $('notifyHour'),
  notifyStreakToggle: $('notifyStreakToggle'),
  notifyTaskToggle: $('notifyTaskToggle'),
  notifyAnnounceToggle: $('notifyAnnounceToggle'),
  notifyStatusNote: $('notifyStatusNote'),
  notifyTestBtn: $('notifyTestBtn'),
  notifyIcsBtn: $('notifyIcsBtn')
};

const state = {
  backend: null,
  backendReady: null,
  profile: null,
  reader: null,
  reads: {},
  milestones: [],
  stats: computeStats({}, dayKey(), EVENT),
  today: dayKey(),
  phase: eventPhase(dayKey(), EVENT.start, EVENT.end),
  selectedDay: 1,
  view: 'today',
  board: 'streaks',
  earlyAccess: false,
  pastAccess: false,
  pastAccessMode: 'read',
  wildcardUntil: 0,
  wildcardJoin: false,
  notify: loadNotifyPrefs(),
  announcements: [],
  cache: null,
  entered: false,
  loadingBoard: false,
  warning: null,
  recoveryReason: null
};

let toastTimer = null;
let clockTimer = null;
let presenceTimer = null;
let tour = null;
let tourTimer = null;
let onboardingRestore = false;
let onboardingType = 'student'; // 'student' | 'staff'

/* Tab order drives swipe direction, view transitions, and history. */
const VIEW_ORDER = ['today', 'journey', 'together'];
const viewScroll = new Map();

/* ── Small helpers ─────────────────────────────────────────── */

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function clear(node) {
  if (node) node.replaceChildren();
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function normalizePhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
}

function maskPhone(value) {
  const digits = normalizePhone(value);
  if (digits.length < 4) return digits || '—';
  return `••••••${digits.slice(-4)}`;
}

function genderLabel(gender) {
  const found = GENDERS.find((item) => item.value === gender);
  return found ? found.label : '';
}

function displayReader(reader) {
  if (isStaff(reader)) {
    const bits = [String(reader.name || '').trim(), roleLabel(reader.role), reader.dept]
      .filter(Boolean)
      .join(' · ');
    return bits || 'Staff';
  }
  const base = [reader.roll, reader.dept, yearLabel(reader.year), reader.program]
    .filter(Boolean)
    .join(' · ');
  const name = String(reader.name || '').trim();
  return name ? `${name} · ${base}` : base;
}

function setBusy(button, busy, label) {
  if (!button) return;
  if (busy) {
    button.dataset.label = button.textContent;
    button.disabled = true;
    button.classList.add('is-busy');
    if (label) button.textContent = label;
  } else {
    button.disabled = false;
    button.classList.remove('is-busy');
    if (button.dataset.label) button.textContent = button.dataset.label;
    delete button.dataset.label;
  }
}

/* Custom dropdowns hide the native select, so validation should focus the
   visible trigger instead of the invisible control. */
function focusField(control) {
  if (!control) return;
  const target = control._focusTarget || control;
  target.focus();
}

async function safe(fn, fallback = null) {
  try { return await fn(); } catch (err) { console.warn(err); return fallback; }
}

/* Firestore queues writes while it cannot reach the server, so a restore on a
   bad connection can stay pending forever. Bound it so the form can recover. */
function withTimeout(promise, ms, message) {
  let timer = null;
  const timeout = new Promise((_, reject) => {
    timer = window.setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => window.clearTimeout(timer));
}

/* Registration and restore talk to Firestore, which can take a few seconds on
   a slow connection. Rotate short, honest status lines so the button never
   looks frozen, and always pair the wait with a timeout. */
const ONBOARD_STEPS = {
  register: [
    { label: 'Creating your account…', hint: 'Setting up your private reading space.' },
    { label: 'Saving your details…', hint: 'Your roll number and phone are your key.' },
    { label: 'Syncing your streak…', hint: 'Bringing in anything you already logged.' },
    { label: 'Preparing your calendar…', hint: 'Twenty-five days of Advent, ready to open.' },
    { label: 'Almost there…', hint: 'Thanks for waiting — this only happens once.' }
  ],
  staff: [
    { label: 'Creating your staff entry…', hint: 'No roll number needed.' },
    { label: 'Saving your details…', hint: 'Getting your place on the leaderboard ready.' },
    { label: 'Almost there…', hint: 'Thanks for waiting.' }
  ],
  restore: [
    { label: 'Finding your entry…', hint: 'Matching the details you registered with.' },
    { label: 'Checking your streak…', hint: 'Counting the days you have already read.' },
    { label: 'Preparing your calendar…', hint: 'Twenty-five days of Advent, ready to open.' },
    { label: 'Almost there…', hint: 'Thanks for waiting.' }
  ]
};
let onboardingProgressTimer = null;

function stopOnboardingProgress() {
  window.clearInterval(onboardingProgressTimer);
  onboardingProgressTimer = null;
  if (dom.obProgress) dom.obProgress.hidden = true;
}

function startOnboardingProgress(button, kind) {
  stopOnboardingProgress();
  const steps = ONBOARD_STEPS[kind] || ONBOARD_STEPS.register;
  let index = 0;

  const paint = () => {
    const step = steps[index];
    if (button) button.textContent = step.label;
    if (dom.obProgressText) dom.obProgressText.textContent = step.hint;
  };

  setBusy(button, true, steps[0].label);
  if (dom.obProgress) dom.obProgress.hidden = false;
  paint();

  onboardingProgressTimer = window.setInterval(() => {
    if (index >= steps.length - 1) return;
    index += 1;
    paint();
  }, 2200);
}

function resetOnboardingStatus() {
  stopOnboardingProgress();
  if (dom.onboardForm) dom.onboardForm.hidden = false;
  if (dom.onboardTabs) dom.onboardTabs.forEach((node) => { node.hidden = false; });
  if (dom.onboardDesc) dom.onboardDesc.hidden = false;
  if (dom.obSuccess) dom.obSuccess.hidden = true;
  if (dom.onboardSubmit) setBusy(dom.onboardSubmit, false);
}

/* Show a clear success state in the dialog before the app opens, so the
   person knows their account was created (or their entry was restored). */
async function celebrateOnboarding(kind, reader) {
  stopOnboardingProgress();
  if (dom.onboardSubmit) setBusy(dom.onboardSubmit, false);
  const fullName = String(reader?.name || state.profile?.name || '').trim();
  const firstName = fullName.split(/\s+/)[0] || 'friend';

  let title = 'Account created';
  let message = `Welcome, ${firstName}. Your 25-day journey starts now.`;
  if (kind === 'restore') {
    title = 'Welcome back';
    message = `Good to see you again, ${firstName}. Your streak and points are restored.`;
  } else if (kind === 'returning') {
    title = 'Welcome back';
    message = `You are already registered, ${firstName}. Your entry is synced to this device.`;
  } else if (kind === 'staff') {
    title = 'Staff entry created';
    message = `Welcome, ${firstName}. Your place on the leaderboard is ready.`;
  }

  if (dom.onboardForm) dom.onboardForm.hidden = true;
  if (dom.onboardTabs) dom.onboardTabs.forEach((node) => { node.hidden = true; });
  if (dom.onboardDesc) dom.onboardDesc.hidden = true;
  if (dom.obSuccess) {
    if (dom.obSuccessTitle) dom.obSuccessTitle.textContent = title;
    if (dom.obSuccessText) dom.obSuccessText.textContent = message;
    // Restart the check animation each time the dialog succeeds.
    dom.obSuccess.hidden = false;
    const icon = dom.obSuccess.querySelector('.onboard-success-check');
    if (icon) {
      icon.style.animation = 'none';
      void icon.offsetWidth;
      icon.style.animation = '';
    }
  }
  haptic(18);
  await new Promise((resolve) => window.setTimeout(resolve, 1300));
}

function showToast(message, action) {
  if (!dom.toast) return;
  window.clearTimeout(toastTimer);
  dom.toastText.textContent = message;
  if (action) {
    dom.toastAction.hidden = false;
    dom.toastAction.textContent = action.label;
    dom.toastAction.onclick = () => {
      hideToast();
      action.onClick();
    };
  } else {
    dom.toastAction.hidden = true;
    dom.toastAction.onclick = null;
  }
  dom.toast.hidden = false;
  requestAnimationFrame(() => dom.toast.classList.add('is-visible'));
  toastTimer = window.setTimeout(hideToast, action ? 7000 : 3500);
}

function hideToast() {
  window.clearTimeout(toastTimer);
  if (!dom.toast) return;
  dom.toast.classList.remove('is-visible');
  dom.toast.hidden = true;
}

/* ── App-shell behavior: history, motion, haptics ──────────── */

function haptic(ms = 8) {
  if (typeof navigator.vibrate !== 'function') return;
  try { navigator.vibrate(ms); } catch (err) { /* unsupported */ }
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function pushViewHistory(view) {
  if (!window.history || typeof history.pushState !== 'function') return;
  if (history.state && (history.state.xmasView === view || history.state.xmasDialog)) return;
  try { history.pushState({ xmasView: view }, '', location.href); } catch (err) { /* no history */ }
}

function ensureViewHistory() {
  if (!window.history || typeof history.replaceState !== 'function') return;
  if (history.state && history.state.xmasView) return;
  try {
    history.replaceState({ ...(history.state || {}), xmasView: state.view }, '', location.href);
  } catch (err) { /* no history */ }
}

function hasDialogEntry(dialog) {
  return Boolean(dialog && window.history && history.state && history.state.xmasDialog === dialog.id);
}

function openDialog(dialog) {
  if (!dialog || dialog.open) return;
  ensureViewHistory();
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
  try { history.pushState({ xmasDialog: dialog.id }, '', location.href); } catch (err) { /* no history */ }
}

function closeDialog(dialog, options = {}) {
  if (!dialog || !dialog.open) return;
  const hadEntry = hasDialogEntry(dialog);
  if (typeof dialog.close === 'function') dialog.close();
  else dialog.removeAttribute('open');
  if (hadEntry && !options.fromHistory) {
    // Turn the dialog's history entry into the view underneath so a later
    // preview or navigation never resurfaces a closed sheet.
    try { history.replaceState({ xmasView: state.view }, '', location.href); } catch (err) { /* no history */ }
  }
}

function animateView(section, direction) {
  if (!section || prefersReducedMotion() || typeof section.animate !== 'function') return;
  const offset = direction === 'back' ? -18 : 18;
  section.animate(
    [
      { opacity: 0, transform: `translate3d(${offset}px, 0, 0)` },
      { opacity: 1, transform: 'translate3d(0, 0, 0)' }
    ],
    { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
  );
}

function positionNavIndicator() {
  if (!dom.nav || !dom.navIndicator || !dom.nav.getClientRects().length) return;
  const active = dom.nav.querySelector('.nav-btn[aria-current="true"]');
  if (!active) return;
  const navRect = dom.nav.getBoundingClientRect();
  const rect = active.getBoundingClientRect();
  const pad = 6;
  dom.navIndicator.style.width = `${Math.max(0, rect.width - pad * 2)}px`;
  dom.navIndicator.style.transform = `translate3d(${rect.left - navRect.left + pad}px, 0, 0)`;
  dom.navIndicator.style.opacity = '1';
}

function scrollToTop(options = {}) {
  window.scrollTo({
    top: 0,
    behavior: options.smooth && !prefersReducedMotion() ? 'smooth' : 'auto'
  });
}

/* Bring the day's reading to the top of the viewport.
   The sticky header collapses while the page scrolls, which lifts the reading
   card by roughly 200px. Scrolling to an offset measured before that collapse
   therefore lands past the day badge and the opening verses. Snap the header to
   its compact state first (with its transitions paused) and measure the target
   from the settled layout, so the reading starts just below the app bar. */
function scrollToReadingStart(options = {}) {
  const card = dom.readingCard;
  if (!card) return;

  const snapHeader = !document.body.classList.contains('tour-open');
  if (snapHeader) document.body.classList.add('header-snap');
  if (dom.appHeader) dom.appHeader.dataset.scrolled = 'true';

  const headerHeight = dom.appHeader ? dom.appHeader.getBoundingClientRect().height : 0;
  const top = card.getBoundingClientRect().top + window.scrollY - headerHeight - 12;

  window.scrollTo({
    top: Math.max(0, top),
    behavior: options.smooth && !prefersReducedMotion() ? 'smooth' : 'auto'
  });

  if (snapHeader) {
    window.setTimeout(() => document.body.classList.remove('header-snap'), 700);
  }
}

/* Elevate the app bar once content scrolls beneath it, like a native title bar.
   Hysteresis keeps the bar from flickering around the threshold. */
function updateHeaderElevation() {
  if (!dom.appHeader) return;
  const y = window.scrollY;
  const scrolled = dom.appHeader.dataset.scrolled === 'true';
  if (!scrolled && y > 48) dom.appHeader.dataset.scrolled = 'true';
  else if (scrolled && y < 12) dom.appHeader.dataset.scrolled = 'false';
}

function initHeaderSlideshow() {
  if (!dom.appHeader) return;
  const slides = Array.from(dom.appHeader.querySelectorAll('.header-nativity-img'));
  if (slides.length < 2) return;
  let index = Math.max(0, slides.findIndex((img) => img.classList.contains('is-active')));
  setInterval(() => {
    if (document.hidden) return;
    slides[index].classList.remove('is-active');
    index = (index + 1) % slides.length;
    slides[index].classList.add('is-active');
  }, 6000);
}

function bindAppShell() {
  ensureViewHistory();
  initHeaderSlideshow();
  requestAnimationFrame(positionNavIndicator);
  requestAnimationFrame(updateHeaderElevation);

  window.addEventListener('scroll', updateHeaderElevation, { passive: true });

  window.addEventListener('resize', () => requestAnimationFrame(positionNavIndicator));
  window.addEventListener('orientationchange', () => requestAnimationFrame(positionNavIndicator));

  window.addEventListener('popstate', () => {
    const dialogId = history.state && history.state.xmasDialog;
    if (!dialogId) {
      document.querySelectorAll('dialog[open]').forEach((dialog) => {
        closeDialog(dialog, { fromHistory: true });
      });
    }
    const view = history.state && history.state.xmasView;
    if (view && view !== state.view) {
      switchView(view, { fromHistory: true, history: false });
    }
  });

  // Swipe left/right between tabs, ignoring form controls and horizontal scrollers.
  const main = dom.main;
  if (!main) return;
  let startX = 0;
  let startY = 0;
  let tracking = false;

  main.addEventListener('touchstart', (event) => {
    if (!state.entered || event.touches.length !== 1) return;
    if (event.target.closest('input, textarea, select, [contenteditable="true"], dialog, .advent-strip, .board-tabs')) return;
    startX = event.touches[0].clientX;
    startY = event.touches[0].clientY;
    tracking = true;
  }, { passive: true });

  main.addEventListener('touchend', (event) => {
    if (!tracking) return;
    tracking = false;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const current = VIEW_ORDER.indexOf(state.view);
    if (current < 0) return;
    const next = dx < 0 ? current + 1 : current - 1;
    if (next < 0 || next >= VIEW_ORDER.length) return;
    switchView(VIEW_ORDER[next], { direction: dx < 0 ? 'forward' : 'back' });
  }, { passive: true });

  main.addEventListener('touchcancel', () => { tracking = false; }, { passive: true });
}

function applyTheme(theme) {
  const next = theme === 'candle' ? 'candle' : 'day';
  document.documentElement.dataset.theme = next;
  store.setTheme(next);
  if (dom.themeBtn) {
    dom.themeBtn.setAttribute('aria-label', next === 'day' ? 'Switch to candlelight' : 'Switch to daylight');
  }
  if (dom.coverThemeBtn) {
    dom.coverThemeBtn.setAttribute('aria-label', next === 'day' ? 'Switch to candlelight' : 'Switch to daylight');
  }
  document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.themeChoice === next));
  });
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', next === 'day' ? '#FAF7F2' : '#07130E');
}

function applyFont(size) {
  const value = store.setFont(size);
  document.documentElement.style.setProperty('--reading-size', `${value}px`);
  if (dom.fontRange) dom.fontRange.value = String(value);
  if (dom.fontValue) dom.fontValue.textContent = `${value}px`;
}

function currentPlan() {
  return PLAN[clamp(state.selectedDay, 1, PLAN.length) - 1];
}

function currentTodayIndex() {
  return todayIndex(state.today, EVENT.start, EVENT.end);
}

/* Preview mode: the organizer can open the calendar early for one reader.
   It only shows the readings; points and streaks still start on December 1. */
function earlyOpen() {
  return state.phase === 'before' && state.earlyAccess && Boolean(state.profile);
}

/* Wild card join: a shared QR/link (index.html?wild=1) that gives whoever
   joins through it full access to every already-passed day for a limited
   window, then locks back to the normal rules. */
const WILDCARD_DAYS = Number(EVENT.wildcard && EVENT.wildcard.days) || 5;
const WILDCARD_MS = WILDCARD_DAYS * 24 * 60 * 60 * 1000;

function wildcardActive() {
  return Boolean(state.profile) && Number(state.wildcardUntil) > Date.now();
}

/* True when the page was opened from a wild-card join link. Any value except
   an explicit falsey one counts, so ?wild, ?wild=1 and ?wild=yes all work. */
function detectWildcardJoin() {
  const param = (EVENT.wildcard && EVENT.wildcard.param) || 'wild';
  let value = null;
  try {
    value = new URLSearchParams(window.location.search).get(param);
    if (value === null && window.location.hash) {
      value = new URLSearchParams(window.location.hash.replace(/^#/, '')).get(param);
    }
  } catch (err) {
    value = null;
  }
  if (value === null) return false;
  return !['0', 'false', 'no', 'off'].includes(String(value).toLowerCase());
}

/* Admin-granted access to revisit passed doors. "read" keeps a past day
   readable only; "full" lets it behave like a normal day, including the quiz,
   points, and streaks. Older grants without a mode default to read-only.
   A live wild card always grants full access. */
function pastOpen() {
  return Boolean(state.profile) && (Boolean(state.pastAccess) || wildcardActive());
}

function pastFullOpen() {
  return pastOpen() && (state.pastAccessMode === 'full' || wildcardActive());
}

/* Full past-day access only applies to days before today. Future doors stay
   locked and the preview/current-day rules are unchanged. */
function pastFullDay(date) {
  return Boolean(date) && date < state.today && pastFullOpen();
}

async function loadAccessFlags() {
  if (!state.backend || !state.profile) {
    state.earlyAccess = false;
    state.pastAccess = false;
    state.pastAccessMode = 'read';
    state.wildcardUntil = 0;
    return;
  }
  try {
    const board = await state.backend.getBoard(readerKey(state.profile));
    state.earlyAccess = Boolean(board && board.earlyAccess);
    state.pastAccess = Boolean(board && board.pastAccess);
    // Older grants predate the mode field. Treat them as full access, matching
    // the organizer's intent that a past-day grant means a normal day.
    state.pastAccessMode = board && board.pastAccessMode === 'read' ? 'read' : 'full';
    state.wildcardUntil = Number(board && board.wildcardUntil) || 0;
  } catch (err) {
    state.earlyAccess = false;
    state.pastAccess = false;
    state.pastAccessMode = 'read';
    state.wildcardUntil = 0;
  }
}

/* If this page was opened from a wild-card link, stamp the reader's board row
   with a short-lived expiry so all passed days open. The rules allow this only
   once per entry, so a returning reader who already used it stays locked. */
async function applyWildcardGrant() {
  if (!state.wildcardJoin || !state.profile || !state.backend) return false;
  if (wildcardActive()) return false;
  try {
    const until = Date.now() + WILDCARD_MS;
    await state.backend.grantWildcard(readerKey(state.profile), until);
    state.wildcardUntil = until;
    return true;
  } catch (err) {
    console.warn('Wild card grant deferred', err);
    return false;
  }
}

function readState(day, reads = state.reads) {
  return reads[day] || {
    planRead: false,
    planReadAt: null,
    extraReads: 0,
    refs: [],
    extraReadsAt: [],
    counterDone: false,
    counterAt: null,
    quizDone: false,
    quizPoints: null,
    quizCorrect: null,
    quizTotal: null,
    quizAt: null,
    updatedAt: null
  };
}

/* ── Boot ──────────────────────────────────────────────────── */

function init() {
  state.today = dayKey();
  state.phase = eventPhase(state.today, EVENT.start, EVENT.end);
  state.wildcardJoin = detectWildcardJoin();
  state.selectedDay = state.phase === 'before' ? 1 : state.phase === 'after' ? PLAN.length : clamp(currentTodayIndex(), 1, PLAN.length);
  store.clearDemo(); // purge legacy demo accounts from local storage
  store.purgeNotes(); // notes were removed; delete any copies left on this device
  applyTheme(store.getTheme());
  applyFont(store.getFont());
  populateStatic();
  enhanceSelects();
  bindEvents();

  state.profile = store.loadProfile();
  state.reads = store.loadReads();
  state.milestones = store.loadMilestones();
  state.cache = store.loadCache();
  recompute();
  renderCover();
  renderAll();

  state.backendReady = bootBackend();
  startClock();
  startPresence();

  // Home-screen shortcuts and manifest shortcuts queue a view on <html>.
  const startView = document.documentElement.dataset.startView;
  if (startView && ['today', 'together', 'journey'].includes(startView)) {
    openApp();
    switchView(startView);
  }

  scheduleFirstVisitTour();
}

let unsubSelf = null;
let unsubBoardReaders = null;
let unsubAnnouncements = null;
let unsubForegroundPush = null;

function stopSelfRealtime() {
  if (unsubSelf) {
    unsubSelf();
    unsubSelf = null;
  }
}

function stopBoardRealtime() {
  if (unsubBoardReaders) {
    unsubBoardReaders();
    unsubBoardReaders = null;
  }
}

function stopAnnouncementsRealtime() {
  if (unsubAnnouncements) {
    unsubAnnouncements();
    unsubAnnouncements = null;
  }
  if (unsubForegroundPush) {
    unsubForegroundPush();
    unsubForegroundPush = null;
  }
}

function istCurrentHour() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: EVENT.timezone,
    hour: '2-digit',
    hour12: false
  }).formatToParts(new Date());
  const hourPart = parts.find((part) => part.type === 'hour');
  return Number(hourPart ? hourPart.value : 0) % 24;
}

function latestCompletionStamps() {
  let lastDayDone = '';
  let lastCounterDone = '';
  Object.keys(state.reads || {}).sort().forEach((day) => {
    const entry = state.reads[day];
    if (entry && entry.planRead) lastDayDone = day;
    if (entry && entry.counterDone) lastCounterDone = day;
  });
  return { lastDayDone, lastCounterDone };
}

async function syncNotificationSubscription() {
  if (!state.profile || !state.backend || typeof state.backend.savePushSubscription !== 'function') return;
  const { lastDayDone, lastCounterDone } = latestCompletionStamps();
  try {
    await state.backend.savePushSubscription(state.profile, {
      ...state.notify,
      lang: getBibleLang(),
      lastDayDone,
      lastCounterDone
    });
  } catch (err) {
    console.warn('Could not sync notification preferences', err);
  }
}

async function hydrateNotifyPreferences() {
  if (!state.profile || !state.backend || typeof state.backend.getPushSubscription !== 'function') return;
  const remote = await state.backend.getPushSubscription(state.profile);
  if (remote) {
    const merged = {
      ...state.notify,
      enabled: Boolean(remote.enabled),
      reminderHour: Number.isInteger(remote.reminderHour) ? remote.reminderHour : state.notify.reminderHour,
      streakSaver: remote.streakSaver !== false,
      taskNudge: remote.taskNudge !== false,
      announcements: remote.announcements !== false,
      token: state.notify.token || String(remote.token || '')
    };
    state.notify = saveNotifyPrefs(merged);
  }
  if (state.notify.enabled && getNotificationSupport().permission === 'granted') {
    const setup = await requestNotificationSetup();
    if (setup.ok && setup.token && setup.token !== state.notify.token) {
      state.notify = saveNotifyPrefs({ ...state.notify, token: setup.token });
      await syncNotificationSubscription();
    }
    if (!unsubForegroundPush) {
      unsubForegroundPush = await listenForegroundPush((payload) => {
        const data = (payload && (payload.data || payload.notification)) || {};
        if (data.title) showToast(data.body ? `${data.title} · ${data.body}` : data.title);
      });
    }
  }
  renderNotificationsUI();
}

function startAnnouncementsRealtime() {
  stopAnnouncementsRealtime();
  if (!state.backend || typeof state.backend.subscribeAnnouncements !== 'function') return;
  let initialLoad = true;
  unsubAnnouncements = state.backend.subscribeAnnouncements((list) => {
    const prevTopId = state.announcements[0]?.id || '';
    state.announcements = Array.isArray(list) ? list : [];
    renderAnnouncementBanner();
    const newest = state.announcements[0];
    if (!initialLoad && newest && newest.id !== prevTopId && state.notify.enabled && state.notify.announcements) {
      const msg = buildNotificationMessage('announcement', {
        id: newest.id,
        lang: getBibleLang(),
        title: newest.title,
        body: newest.body,
        titleMl: newest.titleMl,
        bodyMl: newest.bodyMl
      });
      if (document.hidden) void showLocalNotification(msg);
      else showToast(`Announcement: ${msg.title}`);
    }
    initialLoad = false;
  });
}

async function checkLocalReminders() {
  if (!state.notify.enabled || state.phase !== 'during') return;
  const support = getNotificationSupport();
  if (!support.hasNotificationApi || window.Notification.permission !== 'granted') return;

  const today = state.today;
  const hour = istCurrentHour();
  const data = readState(today);
  const lang = getBibleLang();
  const day = currentTodayIndex();
  const streak = Number(state.stats?.currentStreak) || 0;

  if (!data.planRead && hour >= state.notify.reminderHour && state.notify.lastLocalDaily !== today) {
    const msg = buildNotificationMessage('daily', { day, lang, streak });
    if (await showLocalNotification(msg)) {
      state.notify = saveNotifyPrefs({ ...state.notify, lastLocalDaily: today });
    }
    return;
  }

  if (state.notify.streakSaver && !data.planRead && hour >= 21 && state.notify.lastLocalStreak !== today) {
    const msg = buildNotificationMessage('streak', { day, lang, streak });
    if (await showLocalNotification(msg)) {
      state.notify = saveNotifyPrefs({ ...state.notify, lastLocalStreak: today });
    }
    return;
  }

  if (state.notify.taskNudge && data.planRead && !data.counterDone && hour >= 20 && state.notify.lastLocalTask !== today) {
    const msg = buildNotificationMessage('task', { day, lang, streak });
    if (await showLocalNotification(msg)) {
      state.notify = saveNotifyPrefs({ ...state.notify, lastLocalTask: today });
    }
  }
}

async function enableNotificationsFlow() {
  const setup = await requestNotificationSetup();
  if (!setup.ok) {
    showToast(setup.message || 'Could not enable notifications.');
    renderNotificationsUI();
    return false;
  }
  state.notify = saveNotifyPrefs({
    ...state.notify,
    enabled: true,
    promptDismissed: true,
    token: setup.token || state.notify.token
  });
  await syncNotificationSubscription();
  if (!unsubForegroundPush) {
    unsubForegroundPush = await listenForegroundPush((payload) => {
      const data = (payload && (payload.data || payload.notification)) || {};
      if (data.title) showToast(data.body ? `${data.title} · ${data.body}` : data.title);
    });
  }
  renderNotificationsUI();
  showToast(setup.pushActive
    ? `Reminders enabled for ${formatReminderHour(state.notify.reminderHour)} IST!`
    : `Reminders enabled (${formatReminderHour(state.notify.reminderHour)} IST).`);
  return true;
}

async function revokeDeletedAccount() {
  stopSelfRealtime();
  state.profile = null;
  state.reader = null;
  state.earlyAccess = false;
  state.pastAccess = false;
  state.pastAccessMode = 'read';
  state.wildcardUntil = 0;
  state.wildcardJoin = false;
  state.reads = {};
  state.milestones = [];
  store.clearData();
  await safe(() => state.backend && state.backend.signOut());
  recompute();
  [dom.settingsDialog, dom.recoveryDialog, dom.dayCompleteDialog, dom.quizDialog, dom.onboarding].forEach((dlg) => {
    if (dlg && dlg.open) closeDialog(dlg);
  });
  renderCover();
  renderAll();
  showToast('Your account was removed by an organizer.');
}

function startSelfRealtime() {
  stopSelfRealtime();
  if (!state.profile || !state.backend || typeof state.backend.subscribeSelf !== 'function') return;
  const key = readerKey(state.profile);
  unsubSelf = state.backend.subscribeSelf(key, {
    onBoard(board) {
      if (!state.profile) return;
      const nextEarly = Boolean(board.earlyAccess);
      const nextPast = Boolean(board.pastAccess);
      const nextPastMode = board.pastAccessMode === 'read' ? 'read' : 'full';
      const nextWildcard = Number(board.wildcardUntil) || 0;
      let changed = nextEarly !== state.earlyAccess
        || nextPast !== state.pastAccess
        || nextPastMode !== state.pastAccessMode
        || nextWildcard !== state.wildcardUntil;
      state.earlyAccess = nextEarly;
      state.pastAccess = nextPast;
      state.pastAccessMode = nextPastMode;
      state.wildcardUntil = nextWildcard;

      ['name', 'gender', 'dept', 'year', 'program'].forEach((field) => {
        if (board[field] && board[field] !== state.profile[field]) {
          state.profile[field] = board[field];
          changed = true;
        }
      });
      if (changed) {
        persist();
        renderAll();
        renderCover();
      }
    },
    onReader(reader) {
      if (!state.profile) return;
      state.reader = reader;
      let changed = false;
      ['name', 'gender', 'dept', 'year', 'program'].forEach((field) => {
        if (reader[field] !== undefined && reader[field] !== state.profile[field]) {
          state.profile[field] = reader[field];
          changed = true;
        }
      });
      if (changed) {
        persist();
        renderAll();
        renderCover();
      }
    },
    onDeleted() {
      revokeDeletedAccount();
    }
  });
}

function startBoardRealtime() {
  stopBoardRealtime();
  if (!state.backend || typeof state.backend.subscribeReaders !== 'function') return;
  let liveReaders = state.cache?.readers || [];
  const commit = () => {
    state.cache = { at: Date.now(), readers: liveReaders };
    store.saveCache(state.cache);
    renderProfile();
    renderBoard();
  };
  unsubBoardReaders = state.backend.subscribeReaders((readers) => {
    liveReaders = readers;
    commit();
  });
}

async function bootBackend() {
  try {
    state.backend = await initBackend();
  } catch (err) {
    state.backend = null;
    state.warning = err.message || 'Could not connect to the reading server. Check your connection and try again.';
    updateSyncNotes();
    renderCover();
    showToast(state.warning);
    return null;
  }
  state.warning = null;
  updateSyncNotes();
  startBoardRealtime();
  startAnnouncementsRealtime();
  if (state.profile) {
    const ok = await hydrate({ claim: false });
    if (!ok && state.backend?.mode === 'firebase' && state.profile) showRecovery();
    if (state.profile) {
      await loadAccessFlags();
      if (await applyWildcardGrant()) {
        showToast(`Wild card unlocked — every passed day is open for ${WILDCARD_DAYS} days.`);
      }
      startSelfRealtime();
      beatPresence();
      await hydrateNotifyPreferences();
    }
    renderAll();
  }
  // Splash screen stays until user clicks 'Explore the readings' or 'Register / Join'
  renderCover();
  return state.backend;
}

async function hydrate(options = {}) {
  if (!state.profile || !state.backend) return false;
  const claim = options.claim !== false;

  if (claim) {
    try {
      await state.backend.claimReader(state.profile);
    } catch (err) {
      state.recoveryReason = err.code === 'PHONE_MISMATCH' ? 'phone' : 'offline';
      if (err.code !== 'PHONE_MISMATCH') showToast(err.message || 'Could not reach the reading server.');
      return false;
    }
  }

  const key = readerKey(state.profile);
  let reader;
  let board;
  let remoteDays;
  try {
    [reader, board, remoteDays] = await Promise.all([
      state.backend.getReader(key),
      state.backend.getBoard(key),
      state.backend.getDays(key)
    ]);
  } catch (err) {
    // Never replace a synced entry with an empty local copy just because a
    // read failed. The device copy stays usable and sync resumes later.
    console.warn('Could not load the synced entry; keeping this device copy.', err);
    state.reader = null;
    recompute();
    persist();
    return true;
  }

  if (!claim && !reader && !board) {
    await revokeDeletedAccount();
    return false;
  }

  const merged = mergeReads(state.reads, remoteDays || {});
  state.reads = merged.reads;
  if (reader) state.profile = { ...state.profile, ...reader };
  state.reader = reader || null;
  state.milestones = uniqueNumbers([
    ...state.milestones,
    ...((reader && Array.isArray(reader.milestones)) ? reader.milestones : [])
  ]);
  recompute();
  persist();
  await pushChanged(merged.changed);
  return true;
}

function uniqueNumbers(list) {
  return [...new Set(list.filter((n) => Number.isFinite(Number(n))).map(Number))].sort((a, b) => a - b);
}

function sameDay(a, b) {
  return Boolean(a && a.planRead) === Boolean(b && b.planRead) &&
    (Number(a && a.planReadAt) || null) === (Number(b && b.planReadAt) || null) &&
    (Number(a && a.extraReads) || 0) === (Number(b && b.extraReads) || 0) &&
    Boolean(a && a.counterDone) === Boolean(b && b.counterDone) &&
    (Number(a && a.counterAt) || null) === (Number(b && b.counterAt) || null) &&
    Boolean(a && a.quizDone) === Boolean(b && b.quizDone) &&
    (a && a.quizPoints != null ? Number(a.quizPoints) : null) ===
      (b && b.quizPoints != null ? Number(b.quizPoints) : null) &&
    (a && a.quizCorrect != null ? Number(a.quizCorrect) : null) ===
      (b && b.quizCorrect != null ? Number(b.quizCorrect) : null) &&
    (a && a.quizTotal != null ? Number(a.quizTotal) : null) ===
      (b && b.quizTotal != null ? Number(b.quizTotal) : null) &&
    (Number(a && a.quizAt) || null) === (Number(b && b.quizAt) || null) &&
    JSON.stringify((a && a.refs) || []) === JSON.stringify((b && b.refs) || []) &&
    JSON.stringify((a && a.extraReadsAt) || []) === JSON.stringify((b && b.extraReadsAt) || []);
}

function firstValidStamp(...values) {
  const valid = values
    .map((v) => Number(v))
    .filter((n) => Number.isFinite(n) && n > 0);
  return valid.length ? Math.min(...valid) : null;
}

function mergeReads(local, remote) {
  const out = {};
  const changed = [];
  const days = new Set([...Object.keys(local || {}), ...Object.keys(remote || {})]);
  for (const day of days) {
    const a = (local || {})[day];
    const b = (remote || {})[day];
    const aQuiz = a && a.quizPoints != null && Number.isFinite(Number(a.quizPoints)) ? Number(a.quizPoints) : null;
    const bQuiz = b && b.quizPoints != null && Number.isFinite(Number(b.quizPoints)) ? Number(b.quizPoints) : null;
    const quizPoints = aQuiz != null && bQuiz != null ? Math.max(aQuiz, bQuiz) : (aQuiz ?? bQuiz);
    const quizWinner = quizPoints == null ? null : (aQuiz === quizPoints ? a : b);
    const mergedRefs = [];
    const mergedExtraAt = [];
    const seenRefs = new Set();
    const addExtraEntries = (entry) => {
      const refs = Array.isArray(entry && entry.refs) ? entry.refs : [];
      const times = Array.isArray(entry && entry.extraReadsAt) ? entry.extraReadsAt : [];
      refs.forEach((ref, idx) => {
        if (!ref || seenRefs.has(ref)) return;
        seenRefs.add(ref);
        mergedRefs.push(ref);
        mergedExtraAt.push(times[idx] || null);
      });
    };
    addExtraEntries(a);
    addExtraEntries(b);
    const merged = {
      planRead: Boolean(a && a.planRead) || Boolean(b && b.planRead),
      planReadAt: firstValidStamp(a && a.planReadAt, b && b.planReadAt),
      extraReads: Math.max(Number(a && a.extraReads) || 0, Number(b && b.extraReads) || 0),
      refs: mergedRefs,
      extraReadsAt: mergedExtraAt,
      // The counter can be toggled back off, so a device copy wins when it
      // exists. Quiz completion and its score are one-way, so they survive either side.
      counterDone: a ? Boolean(a.counterDone) : Boolean(b && b.counterDone),
      counterAt: a
        ? (a.counterDone ? (Number(a.counterAt) || null) : null)
        : (b && b.counterDone ? (Number(b.counterAt) || null) : null),
      quizDone: Boolean(a && a.quizDone) || Boolean(b && b.quizDone),
      quizPoints,
      quizCorrect: quizWinner && quizWinner.quizCorrect != null ? Number(quizWinner.quizCorrect) : null,
      quizTotal: quizWinner && quizWinner.quizTotal != null ? Number(quizWinner.quizTotal) : null,
      quizAt: firstValidStamp(a && a.quizAt, b && b.quizAt),
      updatedAt: Math.max(Number(a && a.updatedAt) || 0, Number(b && b.updatedAt) || 0) || null
    };
    out[day] = merged;
    if (!b || !sameDay(b, merged)) changed.push(day);
  }
  return { reads: store.normalizeReads(out), changed };
}

function recompute() {
  state.stats = computeStats(state.reads, state.today, EVENT);
  state.milestones = uniqueNumbers([...state.milestones, ...state.stats.milestones.map((m) => m.days)]);
  store.saveMilestones(state.milestones);
}

function persist() {
  if (state.profile) store.saveProfile(state.profile);
  store.saveReads(state.reads);
  store.saveMilestones(state.milestones);
}

async function pushDay(day) {
  if (!state.backend || !state.profile) return;
  const data = readState(day);
  await state.backend.saveDay(readerKey(state.profile), day, {
    ...data,
    day,
    points: dayPoints(data, EVENT.points),
    updatedAt: data.updatedAt || Date.now()
  });
}

/* Upload only what changed locally, so opening the app does not rewrite every
   document (Firestore counts each write against the free daily quota). */
async function pushChanged(changedDays) {
  if (!state.backend || !state.profile) return;
  try {
    for (const day of changedDays) await pushDay(day);
    await syncReader();
  } catch (err) {
    console.warn('Sync deferred', err);
  }
}

async function pushLocal() {
  if (!state.backend || !state.profile) return;
  try {
    for (const day of Object.keys(state.reads)) await pushDay(day);
    await syncReader();
  } catch (err) {
    console.warn('Sync deferred', err);
  }
}

async function syncReader() {
  if (!state.backend || !state.profile) return;
  const patch = {
    roll: state.profile.roll,
    name: state.profile.name || '',
    phone: state.profile.phone || '',
    gender: state.profile.gender || '',
    type: state.profile.type || '',
    role: state.profile.role || '',
    dept: state.profile.dept,
    year: state.profile.year,
    program: state.profile.program,
    createdAt: state.profile.createdAt || Date.now(),
    currentStreak: state.stats.currentStreak,
    longestStreak: state.stats.longestStreak,
    totalDays: state.stats.totalDays,
    points: state.stats.points,
    lastDay: state.stats.lastDay,
    milestones: state.stats.milestones.map((m) => m.days)
  };
  try {
    await state.backend.updateReader(readerKey(state.profile), patch);
  } catch (err) {
    console.warn('Reader sync deferred', err);
  }
  updateSyncNotes();
}

async function saveDay(day) {
  if (!state.backend || !state.profile) return;
  try {
    await pushDay(day);
  } catch (err) {
    console.warn('Day sync deferred', err);
  }
}

function updateSyncNotes() {
  const connected = Boolean(state.backend);
  if (dom.syncNote) {
    dom.syncNote.textContent = connected
      ? 'Your reading history syncs privately. Only your name, roll, gender, department, year, program, streak and points are public.'
      : (state.warning || 'Cannot reach the reading server. Check your connection and try again.');
  }
  if (dom.syncNote2) {
    dom.syncNote2.textContent = connected
      ? 'Your reading history syncs privately to your roll number and registration details.'
      : (state.warning || 'The reading server is unavailable right now.');
  }
}

/* ── Static content ────────────────────────────────────────── */

function populateStatic() {
  if (dom.coverOrg) dom.coverOrg.textContent = `${EVENT.org} · ${EVENT.college}`;
  if (dom.coverTitle) dom.coverTitle.textContent = EVENT.title;
  if (dom.coverSub) dom.coverSub.textContent = EVENT.tagline;
  if (dom.coverEdition) dom.coverEdition.textContent = `${EDITION.name} · ${EDITION.license}`;

  if (dom.deptList) {
    // Legacy datalist fallback — no-op when obDept is now a <select>
  }
  if (dom.obRoll) {
    // Populate roll number dropdown 1–150
    const frag = document.createDocumentFragment();
    for (let i = 1; i <= 150; i++) {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = String(i);
      frag.append(opt);
    }
    dom.obRoll.append(frag);
  }
  if (dom.obGender) {
    const frag = document.createDocumentFragment();
    GENDERS.forEach((gender) => {
      const opt = document.createElement('option');
      opt.value = gender.value;
      opt.textContent = gender.label;
      frag.append(opt);
    });
    dom.obGender.append(frag);
  }
  if (dom.obDept) {
    // Populate department dropdown from DEPARTMENTS list
    const frag = document.createDocumentFragment();
    DEPARTMENTS.forEach((dept) => {
      const opt = document.createElement('option');
      opt.value = dept;
      opt.textContent = dept;
      frag.append(opt);
    });
    dom.obDept.append(frag);
  }
  if (dom.bookList) {
    BOOKS.forEach((book) => {
      const option = document.createElement('option');
      option.value = book;
      dom.bookList.append(option);
    });
  }
  if (dom.obYear) {
    // PG is a program option, not a year of study, so it is not listed here.
    YEARS.filter((year) => year.value !== 'PG').forEach((year) => {
      const option = document.createElement('option');
      option.value = year.value;
      option.textContent = year.label;
      dom.obYear.append(option);
    });
  }
  if (dom.obProgram) {
    PROGRAMS.forEach((program) => {
      const option = document.createElement('option');
      option.value = program.value;
      option.textContent = program.label;
      dom.obProgram.append(option);
    });
  }
  if (dom.obStaffRole) {
    STAFF_ROLES.forEach((role) => {
      const option = document.createElement('option');
      option.value = role.value;
      option.textContent = role.label;
      dom.obStaffRole.append(option);
    });
  }
  applyFont(store.getFont());
}

/* ── Rendering ─────────────────────────────────────────────── */

function renderCover() {
  if (dom.coverOrg) dom.coverOrg.textContent = `${EVENT.org} · ${EVENT.college}`;
  if (dom.coverTitle) dom.coverTitle.textContent = EVENT.title;
  if (dom.coverSub) dom.coverSub.textContent = EVENT.tagline;
  if (dom.coverEdition) dom.coverEdition.textContent = `${EDITION.name} · ${EDITION.license}`;

  const profile = state.profile;
  const staffProfile = isStaff(profile);
  const name = String(profile?.name || '').trim();
  if (dom.coverAvatar) {
    if (profile) {
      dom.coverAvatar.textContent = name.charAt(0).toUpperCase() || (staffProfile ? 'S' : profile.roll);
      dom.coverAvatar.classList.add('is-signed-in');
    } else {
      dom.coverAvatar.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
      dom.coverAvatar.classList.remove('is-signed-in');
    }
  }
  if (dom.coverIdentityName) {
    dom.coverIdentityName.textContent = profile
      ? (name || (staffProfile ? 'Staff' : `Roll ${profile.roll}`))
      : 'Register with Roll Number';
  }
  if (dom.coverIdentitySub) {
    const year = profile?.year ? yearLabel(profile.year) : '';
    const staffSub = [roleLabel(profile?.role), String(profile?.dept || '').replace(/^Department of\s+/i, '')]
      .filter(Boolean)
      .join(' · ');
    dom.coverIdentitySub.textContent = profile
      ? (staffProfile ? (staffSub || 'Staff') : [`Roll ${profile.roll}`, year].filter(Boolean).join(' · '))
      : 'Save streaks & join the college leaderboard';
  }
  if (dom.coverRegBtn) {
    dom.coverRegBtn.classList.toggle('is-profile', Boolean(profile));
    dom.coverRegBtn.setAttribute(
      'aria-label',
      profile
        ? `Signed in as ${name || (staffProfile ? 'Staff' : profile.roll)}. Tap to continue reading.`
        : 'Register with Roll Number'
    );
  }

  if (dom.coverStats) dom.coverStats.hidden = !profile;
  if (dom.coverStreak) dom.coverStreak.textContent = String(state.stats.currentStreak || 0);
  if (dom.coverPoints) dom.coverPoints.textContent = String(state.stats.points || 0);
  if (dom.coverDays) dom.coverDays.textContent = String(state.stats.totalDays || 0);

  if (dom.coverCountdown) {
    let label;
    if (state.phase === 'before') {
      if (earlyOpen()) {
        label = 'Early access open';
      } else {
        const days = daysUntil(EVENT.start, state.today);
        label = days === 1 ? 'Opens tomorrow' : `Opens in ${days} days`;
      }
    } else if (state.phase === 'after') {
      label = 'The 25 days are complete';
    } else {
      label = `Day ${currentTodayIndex()} of 25`;
    }
    dom.coverCountdown.textContent = label;
  }

  if (dom.openBtn) {
    const span = dom.openBtn.querySelector('span');
    let label;
    if (state.phase === 'before') label = 'Preview the 25 days';
    else if (state.phase === 'after') label = 'See your 25-day memory';
    else label = profile ? 'Continue today’s reading' : 'Start today’s reading';
    if (span) span.textContent = label;
    else dom.openBtn.textContent = label;
  }
}

function renderDaily() {
  const preview = earlyOpen();
  if (state.phase === 'before' && !preview) {
    const verse = DAILY_VERSES[0];
    if (dom.dailyLabel) dom.dailyLabel.textContent = 'A word for the season';
    if (dom.dailyText) {
      dom.dailyText.classList.remove('is-verses', 'is-ml');
      dom.dailyText.textContent = `“${verse.text}”`;
    }
    if (dom.dailyRef) {
      dom.dailyRef.classList.remove('is-ml');
      dom.dailyRef.textContent = `— ${verse.ref}`;
    }
    return;
  }

  const plan = currentPlan();
  const bibleLang = getBibleLang();
  const mlPlan = bibleLang === 'ml' ? PLAN_ML.find((entry) => entry.day === plan.day) : null;
  const activePlan = mlPlan || plan;

  if (dom.dailyLabel) {
    dom.dailyLabel.textContent = `Day ${plan.day} · ${plan.theme}`;
  }

  if (dom.dailyText) {
    dom.dailyText.classList.add('is-verses');
    dom.dailyText.classList.toggle('is-ml', Boolean(mlPlan));
    const fragment = document.createDocumentFragment();
    activePlan.verses.forEach((verse) => {
      const span = document.createElement('span');
      span.className = 'daily-verse-line';
      const sup = el('sup', '', String(verse.v));
      span.append(sup, document.createTextNode(` ${verse.t}`));
      fragment.append(span);
    });
    dom.dailyText.replaceChildren(fragment);
  }

  if (dom.dailyRef) {
    dom.dailyRef.classList.toggle('is-ml', Boolean(mlPlan));
    dom.dailyRef.textContent = `— ${activePlan.ref} · ${activePlan.title}`;
  }
}

function renderToday() {
  renderDaily();
  renderAdvent();
  renderReading();
}

function renderAdvent() {
  if (!dom.adventStrip) return;
  const pastAllowed = pastOpen();
  const states = buildDayStates(state.reads, state.today, EVENT, { openAll: earlyOpen() });
  const fragment = document.createDocumentFragment();
  states.forEach((entry) => {
    const lockedPast = state.phase !== 'after' && entry.date < state.today && !pastAllowed;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `door door-${entry.state}`;
    button.dataset.day = String(entry.day);
    button.disabled = entry.state === 'future' || lockedPast;
    button.setAttribute(
      'aria-label',
      `Day ${entry.day}${entry.read ? ', read' : ''}${entry.state === 'future' ? ', locked' : ''}${lockedPast ? ', passed - organizer access required' : ''}${entry.state === 'open' ? ', early access' : ''}`
    );
    if (entry.day === state.selectedDay) button.classList.add('is-selected');

    // Parse weekday from date string (e.g. '2026-12-01' -> 'Tue')
    let weekdayStr = '';
    try {
      const d = new Date(entry.date + 'T00:00:00');
      weekdayStr = d.toLocaleDateString('en-US', { weekday: 'short' });
    } catch (e) {
      weekdayStr = 'Day';
    }

    const weekday = el('span', 'door-weekday', weekdayStr);
    const number = el('span', 'door-num', String(entry.day));
    if (entry.read) {
      const check = el('span', 'door-check');
      check.setAttribute('aria-hidden', 'true');
      check.innerHTML = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.3 5 8.8 9.5 3.6"/></svg>';
      number.append(check);
    }
    button.append(weekday, number);
    fragment.append(button);
  });
  dom.adventStrip.replaceChildren(fragment);

  const selectedBtn = dom.adventStrip.querySelector('.door.is-selected');
  if (selectedBtn) {
    window.setTimeout(() => {
      const strip = dom.adventStrip;
      if (!strip) return;
      const stripRect = strip.getBoundingClientRect();
      const btnRect = selectedBtn.getBoundingClientRect();
      const targetLeft = strip.scrollLeft + (btnRect.left - stripRect.left) - (stripRect.width - btnRect.width) / 2;
      strip.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: prefersReducedMotion() ? 'auto' : 'smooth'
      });
    }, 60);
  }

  const read = states.filter((entry) => entry.read).length;
  if (dom.adventProgress) dom.adventProgress.textContent = `${read} of ${states.length} doors`;
  if (dom.adventHint) {
    if (state.phase === 'before') {
      if (earlyOpen()) {
        dom.adventHint.textContent = 'Early access · every door is open. Points begin December 1.';
      } else {
        const days = daysUntil(EVENT.start, state.today);
        dom.adventHint.textContent = `The calendar opens in ${days} day${days === 1 ? '' : 's'}.`;
      }
    } else if (state.phase === 'after') {
      dom.adventHint.textContent = 'The calendar is complete. Every door stays open for reading.';
    } else {
      dom.adventHint.textContent = `Today is Day ${currentTodayIndex()}. Only today’s reading counts toward your streak.`;
    }
  }
}

const READ_TIMER_SECONDS = 15;
const unlockedReadDays = new Set();
let readTimerInterval = null;
let readTimerState = { dayKey: null, remaining: 0 };

function stopReadTimer() {
  if (readTimerInterval) {
    window.clearInterval(readTimerInterval);
    readTimerInterval = null;
  }
}

function updateMarkReadButton(selectedDate, data, today, gain) {
  if (!dom.markReadBtn) return;
  dom.markReadBtn.hidden = false;
  if (data.planRead) {
    if (data.quizPoints != null) {
      dom.markReadBtn.disabled = true;
      dom.markReadBtn.textContent = `Completed ✓ · +${data.quizPoints} quiz ${data.quizPoints === 1 ? 'point' : 'points'}`;
      return;
    }
    dom.markReadBtn.disabled = false;
    dom.markReadBtn.textContent = data.quizDone || data.counterDone
      ? 'Take quiz for points'
      : 'Take the quiz';
    return;
  }
  const remaining = readTimerState.dayKey === selectedDate ? readTimerState.remaining : 0;
  if (!unlockedReadDays.has(selectedDate) && remaining > 0) {
    dom.markReadBtn.disabled = true;
    dom.markReadBtn.textContent = `Reading… (${remaining}s)`;
  } else {
    dom.markReadBtn.disabled = false;
    dom.markReadBtn.textContent = today
      ? `Take quiz · up to +${gain + QUIZ_REWARDS.at(-1)}`
      : 'Take the quiz';
  }
}

function ensureReadTimer(selectedDate, data, today, gain) {
  if (data.planRead || unlockedReadDays.has(selectedDate)) {
    stopReadTimer();
    readTimerState = { dayKey: selectedDate, remaining: 0 };
    return;
  }
  if (readTimerState.dayKey === selectedDate && readTimerInterval) {
    return;
  }
  stopReadTimer();
  readTimerState = { dayKey: selectedDate, remaining: READ_TIMER_SECONDS };
  readTimerInterval = window.setInterval(() => {
    if (readTimerState.dayKey !== selectedDate) {
      stopReadTimer();
      return;
    }
    readTimerState.remaining = Math.max(0, readTimerState.remaining - 1);
    if (readTimerState.remaining <= 0) {
      unlockedReadDays.add(selectedDate);
      stopReadTimer();
    }
    updateMarkReadButton(selectedDate, readState(selectedDate), today, gain);
  }, 1000);
}

function renderReading() {
  if (!dom.readingCard) return;
  const preview = earlyOpen();
  const plan = currentPlan();
  const selectedDate = dateForDay(EVENT.start, state.selectedDay);
  const today = state.selectedDay === currentTodayIndex() && state.phase === 'during';
  const isFuture = !preview && selectedDate > state.today;
  const isPast = !preview && selectedDate < state.today;
  const pastFull = isPast && pastFullDay(selectedDate);

  dom.readingCard.classList.toggle('is-today', today);
  dom.readingCard.classList.toggle('is-future', isFuture);
  dom.readingCard.classList.toggle('is-past', selectedDate < state.today);

  if (state.phase === 'before' && !preview) {
    stopReadTimer();
    if (dom.bibleLangSwitch) dom.bibleLangSwitch.hidden = true;
    if (dom.readingDay) dom.readingDay.textContent = 'Advent';
    if (dom.readingTheme) dom.readingTheme.textContent = 'Get ready';
    if (dom.readingRef) dom.readingRef.textContent = '';
    if (dom.readingTitle) dom.readingTitle.textContent = 'The calendar opens on December 1';
    if (dom.passageText) {
      dom.passageText.replaceChildren(
        el('p', 'passage-note', `Twenty-five doors, one for each day leading to Christmas. Come back on December 1 to open the first one.`)
      );
    }
    if (dom.readingPrompt) dom.readingPrompt.textContent = 'Prepare your heart. The Word is on its way.';
    if (dom.markReadBtn) dom.markReadBtn.hidden = true;
    if (dom.extraReadBtn) dom.extraReadBtn.hidden = true;
    if (dom.counterActivityBox) dom.counterActivityBox.hidden = true;
    if (dom.readStatus) dom.readStatus.textContent = `Begins in ${daysUntil(EVENT.start, state.today)} days.`;
    return;
  }

  if (isFuture) {
    stopReadTimer();
    if (dom.bibleLangSwitch) dom.bibleLangSwitch.hidden = true;
    if (dom.readingDay) dom.readingDay.textContent = `Day ${state.selectedDay}`;
    if (dom.readingTheme) dom.readingTheme.textContent = plan.theme;
    if (dom.readingRef) dom.readingRef.textContent = plan.ref;
    if (dom.readingTitle) dom.readingTitle.textContent = plan.title;
    if (dom.passageText) {
      dom.passageText.replaceChildren(
        el('p', 'passage-note', `This door opens on ${formatLongDate(selectedDate)}.`)
      );
    }
    if (dom.readingPrompt) dom.readingPrompt.textContent = '';
    if (dom.markReadBtn) dom.markReadBtn.hidden = true;
    if (dom.extraReadBtn) dom.extraReadBtn.hidden = true;
    if (dom.counterActivityBox) dom.counterActivityBox.hidden = true;
    if (dom.readStatus) dom.readStatus.textContent = `Opens ${formatLongDate(selectedDate)}.`;
    return;
  }

  /* Passed doors are closed unless an organizer granted back access, except
     after the event ends, when every door stays open for quiet re-reading. */
  if (isPast && !pastOpen() && state.phase !== 'after') {
    stopReadTimer();
    if (dom.bibleLangSwitch) dom.bibleLangSwitch.hidden = true;
    if (dom.readingDay) dom.readingDay.textContent = `Day ${state.selectedDay}`;
    if (dom.readingTheme) dom.readingTheme.textContent = plan.theme;
    if (dom.readingRef) dom.readingRef.textContent = '';
    if (dom.readingTitle) dom.readingTitle.textContent = 'This day has passed';
    if (dom.passageText) {
      dom.passageText.classList.remove('is-ml');
      dom.passageText.replaceChildren(
        el('p', 'passage-note', 'Ask an organizer if you need access to revisit a past day.')
      );
    }
    if (dom.readingPrompt) dom.readingPrompt.textContent = '';
    if (dom.markReadBtn) dom.markReadBtn.hidden = true;
    if (dom.extraReadBtn) dom.extraReadBtn.hidden = true;
    if (dom.counterActivityBox) dom.counterActivityBox.hidden = true;
    if (dom.readStatus) dom.readStatus.textContent = 'This day is closed. Only an organizer can reopen past days.';
    return;
  }

  const bibleLang = getBibleLang();
  const mlPlan = bibleLang === 'ml' ? PLAN_ML.find((entry) => entry.day === plan.day) : null;

  if (dom.bibleLangSwitch) {
    dom.bibleLangSwitch.hidden = false;
    dom.bibleLangSwitch.querySelectorAll('[data-bible-lang]').forEach((btn) => {
      const active = btn.dataset.bibleLang === bibleLang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  if (dom.readingDay) dom.readingDay.textContent = `Day ${state.selectedDay}`;
  if (dom.readingTheme) dom.readingTheme.textContent = plan.theme;
  if (dom.readingRef) {
    dom.readingRef.classList.toggle('is-ml', Boolean(mlPlan));
    dom.readingRef.textContent = mlPlan ? mlPlan.ref : plan.ref;
  }
  if (dom.readingTitle) {
    dom.readingTitle.classList.toggle('is-ml', Boolean(mlPlan));
    dom.readingTitle.textContent = mlPlan ? mlPlan.title : plan.title;
  }
  if (dom.passageText) {
    dom.passageText.classList.toggle('is-ml', Boolean(mlPlan));
    const verses = mlPlan ? mlPlan.verses : plan.verses;
    const fragment = document.createDocumentFragment();
    verses.forEach((verse) => {
      const p = document.createElement('p');
      const sup = el('sup', '', String(verse.v));
      p.append(sup, document.createTextNode(` ${verse.t}`));
      fragment.append(p);
    });
    dom.passageText.replaceChildren(fragment);
  }
  if (dom.readingPrompt) dom.readingPrompt.textContent = plan.prompt;

  const data = readState(selectedDate);

  /* Past doors with organizer access stay readable. Read-only grants stop
     here; full grants continue into the normal completion flow below. */
  if (isPast && !pastFull) {
    stopReadTimer();
    if (dom.markReadBtn) dom.markReadBtn.hidden = true;
    if (dom.extraReadBtn) dom.extraReadBtn.hidden = true;
    if (dom.counterActivityBox) dom.counterActivityBox.hidden = true;
    if (dom.readStatus) {
      dom.readStatus.textContent = data.planRead
        ? `Read on ${formatLongDate(selectedDate)} · ${dayPoints(data, EVENT.points)} points`
        : 'Organizer access · reading only. This day cannot be completed or added to your streak.';
    }
    return;
  }

  const before = dayPoints(data, EVENT.points);
  const after = dayPoints({ ...data, planRead: true }, EVENT.points);
  const gain = Math.max(0, after - before);

  if (dom.markReadBtn) {
    ensureReadTimer(selectedDate, data, today, gain);
    updateMarkReadButton(selectedDate, data, today, gain);
  }
  if (dom.extraReadBtn) {
    dom.extraReadBtn.hidden = !today;
    const extras = Number(data.extraReads) || 0;
    const nextGain = Math.max(0, dayPoints({ ...data, extraReads: extras + 1 }, EVENT.points) - dayPoints(data, EVENT.points));
    dom.extraReadBtn.textContent = `Read something else (+${nextGain})`;
    dom.extraReadBtn.disabled = false;
  }

  if (dom.readStatus) {
    if (pastFull) {
      dom.readStatus.textContent = data.planRead
        ? `Read on ${formatLongDate(selectedDate)} · ${dayPoints(data, EVENT.points)} points`
        : 'Full organizer access · this past day counts normally toward your points and streak.';
    } else if (preview) {
      dom.readStatus.textContent = `Early access · reading only. Points and streaks begin ${formatLongDate(EVENT.start)}.`;
    } else {
      dom.readStatus.textContent = data.planRead
        ? `Read today · ${dayPoints(data, EVENT.points)} points · ${state.stats.currentStreak} day streak`
        : 'Not yet read today. Mark it to keep your streak.';
    }
  }

  if (dom.counterActivityBox) {
    const ml = bibleLang === 'ml';
    const activities = ml ? COUNTER_ACTIVITIES_ML : COUNTER_ACTIVITIES;
    const activity = activities[state.selectedDay - 1] || activities[0];
    const quizComplete = Boolean(data.quizDone) || Boolean(data.counterDone);
    const showActivity = Boolean(activity) && (preview || (data.planRead && quizComplete));
    dom.counterActivityBox.hidden = !showActivity;
    if (showActivity) {
      const done = Boolean(data.counterDone);
      dom.counterActivityBox.classList.toggle('is-done', done);
      dom.counterActivityBox.classList.toggle('is-ml', ml);
      if (dom.counterActivityKicker) {
        dom.counterActivityKicker.textContent = 'Counter Activity';
      }
      if (dom.counterActivityTitle) {
        dom.counterActivityTitle.lang = ml ? 'ml' : 'en';
        dom.counterActivityTitle.textContent = activity.title;
      }
      if (dom.counterActivityDesc) {
        dom.counterActivityDesc.lang = ml ? 'ml' : 'en';
        dom.counterActivityDesc.textContent = activity.detail;
      }
      if (dom.counterActivityBadge) {
        dom.counterActivityBadge.textContent = done ? 'Completed' : 'After the quiz';
      }
      if (dom.counterActivityBtn) {
        dom.counterActivityBtn.textContent = done ? 'Completed ✓' : 'Mark as done';
        dom.counterActivityBtn.setAttribute('aria-pressed', String(done));
      }
    }
  }
}

function renderStreak() {
  if (dom.streakNumber) dom.streakNumber.textContent = String(state.stats.currentStreak);
  if (dom.streakLabel) dom.streakLabel.textContent = state.phase === 'after' ? 'final streak' : 'day streak';
  if (dom.statPoints) dom.statPoints.textContent = String(state.stats.points);
  if (dom.statDays) dom.statDays.textContent = String(state.stats.totalDays);
  if (dom.statLongest) dom.statLongest.textContent = String(state.stats.longestStreak);
  if (dom.streakFlame) dom.streakFlame.classList.toggle('is-lit', state.stats.currentStreak > 0);

  if (dom.streakNote) {
    if (state.phase === 'before') {
      const days = daysUntil(EVENT.start, state.today);
      dom.streakNote.textContent = `Advent begins in ${days} day${days === 1 ? '' : 's'}.`;
    } else if (state.phase === 'after') {
      dom.streakNote.textContent = 'The calendar is complete. Your final streak is in the book.';
    } else if (state.stats.todayRead) {
      dom.streakNote.textContent = 'Today is marked. Come back tomorrow to keep it alive.';
    } else {
      dom.streakNote.textContent = 'Read today to keep your streak alive.';
    }
  }
}

function renderJourney() {
  if (dom.journeyHero) {
    const fragment = document.createDocumentFragment();
    const items = [
      ['Current streak', state.stats.currentStreak, 'days'],
      ['Longest streak', state.stats.longestStreak, 'days'],
      ['Days read', state.stats.totalDays, 'of 25'],
      ['Points', state.stats.points, 'total']
    ];
    items.forEach(([label, value, suffix]) => {
      const card = el('div', 'hero-stat');
      card.append(el('span', 'hero-value', String(value)), el('span', 'hero-label', label), el('span', 'hero-suffix', suffix));
      fragment.append(card);
    });
    dom.journeyHero.replaceChildren(fragment);
  }

  if (dom.journeyGrid) {
    const pastAllowed = pastOpen();
    const states = buildDayStates(state.reads, state.today, EVENT, { openAll: earlyOpen() });
    const fragment = document.createDocumentFragment();
    states.forEach((entry) => {
      const lockedPast = state.phase !== 'after' && entry.date < state.today && !pastAllowed;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `journey-day journey-${entry.state}`;
      button.dataset.day = String(entry.day);
      button.disabled = entry.state === 'future' || lockedPast;
      button.setAttribute('aria-label', `Day ${entry.day}, ${entry.state}`);
      button.append(
        el('span', 'journey-num', String(entry.day)),
        el('span', 'journey-date', formatLongDate(entry.date).split(',')[1]?.trim() || ''),
        el('span', 'journey-mark', entry.read ? '★' : entry.state === 'today' ? '✦' : '')
      );
      fragment.append(button);
    });
    dom.journeyGrid.replaceChildren(fragment);
  }

  if (dom.badges) {
    const fragment = document.createDocumentFragment();
    EVENT.milestones.forEach((milestone) => {
      const earned = state.stats.longestStreak >= milestone.days;
      const card = el('div', `badge${earned ? ' is-earned' : ''}`);
      card.append(
        el('span', 'badge-mark', earned ? '★' : '☆'),
        el('span', 'badge-name', milestone.label),
        el('span', 'badge-desc', milestone.desc),
        el('span', 'badge-points', `+${milestone.points} pts`)
      );
      fragment.append(card);
    });
    dom.badges.replaceChildren(fragment);
  }

  if (dom.pointsBreakdown) {
    const extras = state.stats.readDays.reduce(
      (sum, key) => sum + (Number(state.reads[key]?.extraReads) || 0),
      0
    );
    const quizBonus = state.stats.readDays.reduce(
      (sum, key) => sum + (state.reads[key]?.planRead ? Number(state.reads[key]?.quizPoints) || 0 : 0),
      0
    );
    const rows = [
      ['Reading & extra points', state.stats.dailyPoints - quizBonus],
      ['Quiz bonuses', quizBonus],
      ['Milestone bonuses', state.stats.milestonePoints],
      ['Total points', state.stats.points]
    ];
    const fragment = document.createDocumentFragment();
    rows.forEach(([label, value], index) => {
      const row = el('div', `points-row${index === rows.length - 1 ? ' is-total' : ''}`);
      row.append(el('span', '', label), el('strong', '', String(value)));
      fragment.append(row);
    });
    if (extras) {
      fragment.append(el('p', 'points-note', `${extras} extra reading${extras === 1 ? '' : 's'} logged.`));
    }
    dom.pointsBreakdown.replaceChildren(fragment);
  }
}

function renderBoard() {
  if (!dom.boardList) return;
  const cache = state.cache;
  if (state.loadingBoard && !cache) {
    dom.boardList.replaceChildren(el('li', 'board-empty', 'Loading the board…'));
    return;
  }
  if (!cache) {
    dom.boardList.replaceChildren(el('li', 'board-empty', 'The board is empty. Read today to light it up.'));
    if (dom.boardFoot) dom.boardFoot.textContent = '';
    return;
  }

  const readers = Array.isArray(cache.readers) ? cache.readers : [];

  const sorted = [...readers].sort((x, y) => {
    if (state.board === 'points') {
      return (Number(y.points) || 0) - (Number(x.points) || 0) ||
        (Number(y.currentStreak) || 0) - (Number(x.currentStreak) || 0) ||
        String(x.roll).localeCompare(String(y.roll));
    }
    return (Number(y.currentStreak) || 0) - (Number(x.currentStreak) || 0) ||
      (Number(y.points) || 0) - (Number(x.points) || 0) ||
      (Number(y.totalDays) || 0) - (Number(x.totalDays) || 0) ||
      String(x.roll).localeCompare(String(y.roll));
  });

  if (!sorted.length) {
    dom.boardList.replaceChildren(el('li', 'board-empty', 'No readers yet. Be the first.'));
  } else {
    const fragment = document.createDocumentFragment();
    const myId = state.profile ? readerKey(state.profile) : null;
    sorted.slice(0, 100).forEach((reader, index) => {
      const item = el('li', 'board-row');
      const rId = reader.id || readerKey(reader);
      if (myId && rId === myId) item.classList.add('is-me');
      const rank = el('span', 'board-rank', String(index + 1));
      if (index === 0) rank.classList.add('rank-1');
      else if (index === 1) rank.classList.add('rank-2');
      else if (index === 2) rank.classList.add('rank-3');

      const value = el('span', 'board-value');
      if (state.board === 'points') {
        value.append(el('strong', '', String(Number(reader.points) || 0)), el('small', '', 'points'));
      } else {
        value.append(el('strong', '', String(Number(reader.currentStreak) || 0)), el('small', '', 'day streak'));
      }
      const shortDept = String(reader.dept || '').replace(/^Department of\s+/i, '');
      const yr = yearLabel(reader.year);
      const level = [yr, reader.program].filter(Boolean).join(' ');
      const staffReader = isStaff(reader);
      const staffRole = staffReader ? (roleLabel(reader.role) || 'Staff') : '';
      const meta = staffReader
        ? [staffRole, shortDept].filter(Boolean).join(' · ')
        : [shortDept, level].filter(Boolean).join(' · ');
      const statText = state.board === 'points'
        ? `${Number(reader.totalDays) || 0}d · Best ${Number(reader.longestStreak) || 0}`
        : `Best ${Number(reader.longestStreak) || 0} · ${Number(reader.points) || 0} pts`;
      const subText = [meta, statText].filter(Boolean).join(' · ');
      const titleName = String(reader.name || '').trim() || (staffReader ? 'Staff' : `Roll ${reader.roll || ''}`.trim());
      const titleText = staffReader
        ? [titleName, staffRole].filter(Boolean).join(' · ')
        : (reader.roll && String(reader.name || '').trim()
          ? `${titleName} · #${reader.roll}`
          : titleName);

      const main = el('span', 'board-main');
      main.append(
        el('span', 'board-name', titleText),
        el('span', 'board-sub', subText)
      );
      item.append(rank, main, value);
      fragment.append(item);
    });
    dom.boardList.replaceChildren(fragment);
  }

  if (dom.boardFoot) {
    dom.boardFoot.textContent = `Updated ${new Date(cache.at).toLocaleTimeString()} · Phone numbers stay private.`;
  }
}

function renderProfile() {
  if (!dom.profileSummary) return;
  clear(dom.profileSummary);
  if (!state.profile) {
    const p = el('p', 'muted', 'You are currently browsing as a guest.');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-primary small';
    btn.style.marginTop = '10px';
    btn.textContent = 'Register your roll number';
    btn.onclick = () => {
      closeDialog(dom.settingsDialog);
      showOnboarding();
    };
    dom.profileSummary.append(p, btn);
    return;
  }
  const staffProfile = isStaff(state.profile);
  const displayName = state.profile.name || (staffProfile ? 'Staff' : state.profile.roll) || 'Reader';
  const initial = String(displayName).trim()[0]?.toUpperCase() || '?';
  const deptShort = String(state.profile.dept || '').replace(/^Department of\s+/i, '');
  const yearProgram = [yearLabel(state.profile.year), state.profile.program].filter(Boolean).join(' · ');

  const card = el('div', 'profile-card');

  // Hero row: avatar + name/dept + roll pill
  const hero = el('div', 'profile-hero');
  const avatar = el('span', 'profile-avatar', initial);
  avatar.setAttribute('aria-hidden', 'true');
  const info = el('div', 'profile-hero-info');
  info.append(
    el('strong', 'profile-name', displayName),
    el('span', 'profile-sub', deptShort || '—')
  );
  const rollBadge = el(
    'span',
    'profile-roll-pill',
    staffProfile ? (roleLabel(state.profile.role) || 'Staff') : `Roll ${state.profile.roll}`
  );
  hero.append(avatar, info, rollBadge);

  // Detail rows: label on left, value on right
  const rows = [
    ['Phone', state.profile.phone || '—'],
    ...(staffProfile
      ? [['Role', roleLabel(state.profile.role) || 'Staff'], ['Department', deptShort || '—']]
      : [['Year', yearProgram || '—']]),
    ['Gender', genderLabel(state.profile.gender) || '—']
  ];
  const details = el('div', 'profile-details');
  rows.forEach(([label, value]) => {
    const row = el('div', 'profile-detail-row');
    row.append(el('span', 'profile-detail-label', label), el('span', 'profile-detail-value', value));
    details.append(row);
  });

  card.append(hero, details);
  dom.profileSummary.append(card);
}

const TODAY_RING_CIRCUMFERENCE = 2 * Math.PI * 17;

function todayCompletionState() {
  const preview = earlyOpen();
  let targetDate = null;
  if (state.phase === 'during') {
    targetDate = state.today;
  } else if (state.phase === 'before' && preview) {
    targetDate = dateForDay(EVENT.start, state.selectedDay);
  } else if (state.phase === 'after') {
    targetDate = EVENT.end;
  }
  const entry = targetDate ? readState(targetDate) : null;
  const readDone = Boolean(entry && entry.planRead);
  const quizDone = Boolean(entry && entry.planRead && (entry.quizDone || entry.quizPoints != null));
  const counterDone = Boolean(entry && entry.counterDone);
  const done = Number(readDone) + Number(quizDone) + Number(counterDone);
  const percent = Math.round((done / 3) * 100);
  return { targetDate, readDone, quizDone, counterDone, done, total: 3, percent };
}

function renderTodayRing() {
  if (!dom.todayProgressRing) return;
  const { percent, done, total } = todayCompletionState();
  const offset = TODAY_RING_CIRCUMFERENCE * (1 - percent / 100);
  if (dom.todayRingFill) {
    dom.todayRingFill.style.strokeDasharray = TODAY_RING_CIRCUMFERENCE.toFixed(3);
    dom.todayRingFill.style.strokeDashoffset = offset.toFixed(2);
  }
  if (dom.todayRingValue) {
    dom.todayRingValue.textContent = `${percent}%`;
  }
  dom.todayProgressRing.classList.toggle('has-progress', percent > 0 && percent < 100);
  dom.todayProgressRing.classList.toggle('is-complete', percent >= 100);
  const label = `Today's completion: ${percent}% (${done} of ${total} done)`;
  dom.todayProgressRing.setAttribute('aria-label', label);
  dom.todayProgressRing.title = label;
}

function renderAnnouncementBanner() {
  if (!dom.announcementBanner) return;
  const active = (state.announcements || []).find((item) => {
    if (!item || !item.id) return false;
    if (item.id === state.notify.lastSeenAnnouncementId) return false;
    if (item.audience === 'incomplete-today' && state.phase === 'during') {
      const todayEntry = readState(state.today);
      if (todayEntry.planRead && todayEntry.counterDone) return false;
    }
    return true;
  });
  if (!active) {
    dom.announcementBanner.hidden = true;
    return;
  }
  const ml = getBibleLang() === 'ml';
  const title = (ml && active.titleMl) ? active.titleMl : (active.title || 'Advent 26 Update');
  const body = (ml && active.bodyMl) ? active.bodyMl : (active.body || '');
  const bodyWrap = dom.announcementBanner.querySelector('.announce-banner-body');
  if (bodyWrap) bodyWrap.classList.toggle('is-ml', ml && Boolean(active.titleMl || active.bodyMl));
  if (dom.announcementTitle) dom.announcementTitle.textContent = title;
  if (dom.announcementBody) dom.announcementBody.textContent = body;
  dom.announcementBanner.dataset.announcementId = active.id;
  dom.announcementBanner.hidden = false;
}

function renderNotificationsUI() {
  const prefs = state.notify;
  const support = getNotificationSupport();

  if (dom.notifyToggle) dom.notifyToggle.checked = Boolean(prefs.enabled);
  if (dom.notifyHour) dom.notifyHour.value = String(prefs.reminderHour);
  if (dom.notifyStreakToggle) dom.notifyStreakToggle.checked = prefs.streakSaver !== false;
  if (dom.notifyTaskToggle) dom.notifyTaskToggle.checked = prefs.taskNudge !== false;
  if (dom.notifyAnnounceToggle) dom.notifyAnnounceToggle.checked = prefs.announcements !== false;

  if (dom.notifyStatusNote) {
    if (support.needsIosInstall) {
      dom.notifyStatusNote.textContent = 'On iPhone or iPad, add Advent 26 to your Home Screen first, or use the Calendar (.ics) alarm below.';
    } else if (!support.hasNotificationApi) {
      dom.notifyStatusNote.textContent = 'Browser alerts are unavailable here. Use “Add Calendar alarm (.ics)” for daily reminders.';
    } else if (support.permission === 'denied') {
      dom.notifyStatusNote.textContent = 'Blocked in browser settings. Allow notifications for this site or use the Calendar (.ics) alarm.';
    } else if (prefs.enabled && prefs.token) {
      dom.notifyStatusNote.textContent = `Push reminders active · ${formatReminderHour(prefs.reminderHour)} IST (${getBibleLang() === 'ml' ? 'മലയാളം' : 'English'}).`;
    } else if (prefs.enabled) {
      dom.notifyStatusNote.textContent = support.hasVapidKey
        ? `Reminders on (${formatReminderHour(prefs.reminderHour)} IST). Re-open while online to finish push registration.`
        : `In-app reminders on (${formatReminderHour(prefs.reminderHour)} IST). Add a Firebase VAPID key in firebase-config.js for lock-screen push, or tap “Add Calendar alarm (.ics)”.`;
    } else {
      dom.notifyStatusNote.textContent = 'Turn on reminders to get daily nudges and protect your streak.';
    }
  }

  if (dom.notifyPromptCard) {
    const showPrompt = Boolean(
      state.profile
      && !prefs.enabled
      && !prefs.promptDismissed
      && support.permission !== 'denied'
    );
    dom.notifyPromptCard.hidden = !showPrompt;
  }
}

function renderAll() {
  renderToday();
  if (dom.openMemoryBtn) dom.openMemoryBtn.hidden = state.phase !== 'after';
  if (dom.journeyMemoryBtn) dom.journeyMemoryBtn.hidden = state.phase !== 'after';
  renderStreak();
  renderJourney();
  renderProfile();
  renderBoard();
  updateSyncNotes();
  renderTodayRing();
  renderNotificationsUI();
  renderAnnouncementBanner();
  const isGuest = !state.profile;
  const staffProfile = isStaff(state.profile);
  if (dom.headerUserName) {
    const firstName = String(state.profile?.name || '').trim().split(/\s+/)[0];
    dom.headerUserName.textContent = firstName || (state.profile ? (staffProfile ? 'Staff' : state.profile.roll) : 'Friend');
  }
  if (dom.headerGreetingSub) {
    if (isGuest) {
      dom.headerGreetingSub.textContent = 'Advent 26 · Tap to sign in & track points';
    } else {
      const streak = Number(state.stats?.currentStreak) || 0;
      const pts = Number(state.stats?.points) || 0;
      dom.headerGreetingSub.textContent = streak > 0
        ? `${streak}-day streak · ${pts} pts · Dec 1 – 25`
        : `${pts} pts · Advent 26 · Dec 1 – 25`;
    }
  }
  if (dom.registerBtn) dom.registerBtn.hidden = true; // always hidden – avatar btn + guest banner handle registration
  if (dom.guestBanner) dom.guestBanner.hidden = !isGuest;
  if (dom.guestReadingHint) dom.guestReadingHint.hidden = !isGuest;
  if (dom.accountLabel) {
    dom.accountLabel.textContent = isGuest ? 'Account' : (staffProfile ? 'Staff' : state.profile.roll);
  }
  if (dom.accountBtn) {
    dom.accountBtn.classList.toggle('is-signed-in', !isGuest);
    dom.accountBtn.classList.toggle('is-guest', isGuest);
    dom.accountBtn.title = isGuest
      ? 'Guest (Click to sign in)'
      : `Signed in as ${staffProfile ? (state.profile.name || 'Staff') : state.profile.roll}`;
    const initialEl = $('avatarInitial');
    if (initialEl) {
      const display = String(state.profile?.name || state.profile?.roll || '').trim();
      initialEl.textContent = display ? display[0].toUpperCase() : 'G';
    }
  }
}

/* ── Navigation ────────────────────────────────────────────── */

function switchView(view, options = {}) {
  if (!view) return;
  if (!VIEW_ORDER.includes(view)) view = 'today';
  const previous = state.view;
  const changed = previous !== view;

  if (changed && state.entered) viewScroll.set(previous, window.scrollY);
  state.view = view;

  const section = document.getElementById(`view-${view}`);
  document.querySelectorAll('.view').forEach((item) => {
    item.hidden = item !== section;
  });
  document.querySelectorAll('[data-view]').forEach((button) => {
    button.setAttribute('aria-current', String(button.dataset.view === view));
  });
  if (view === 'together') loadBoard(false);
  if (view === 'journey') renderJourney();

  const restore = changed ? (viewScroll.get(view) || 0) : 0;
  window.scrollTo(0, restore);

  if (changed && state.entered) {
    if (!options.fromHistory && options.history !== false) pushViewHistory(view);
    const prevIndex = VIEW_ORDER.indexOf(previous);
    const nextIndex = VIEW_ORDER.indexOf(view);
    if (options.animate !== false) {
      animateView(section, options.direction || (nextIndex < prevIndex ? 'back' : 'forward'));
    }
    haptic(6);
  }

  requestAnimationFrame(positionNavIndicator);
}

function enterApp() {
  state.entered = true;
  if (dom.cover) {
    dom.cover.style.opacity = '0';
    dom.cover.style.pointerEvents = 'none';
    window.setTimeout(() => { dom.cover.hidden = true; }, 350);
  }
  if (dom.app) dom.app.hidden = false;
  renderAll();
  switchView('today', { history: false });
  maybeAutoOpenMemory();
  window.setTimeout(() => dom.openBtn?.blur(), 50);
}

async function openApp() {
  if (!state.profile) {
    if (state.entered) { switchView('today'); return; }
    enterApp();
    return;
  }
  if (state.entered) {
    enterApp();
    return;
  }
  enterApp();
  if (state.backendReady) {
    state.backendReady.then(async () => {
      const ok = await hydrate();
      if (!ok && state.backend && state.backend.mode === 'firebase') showRecovery();
    });
  }
}

/* ── First-visit tour ──────────────────────────────────────── */

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/* Steps that live in the app need the app open and the right view visible.
   Cover steps are skipped once the reader has already gone inside. */
async function prepareTourStep(step) {
  if (step.when === 'guest' && state.profile) return false;
  if (step.when === 'member' && !state.profile) return false;
  if (step.around === 'cover') return !state.entered;

  if (step.around === 'app' && !state.entered) {
    enterApp();
    await wait(360);
  }
  if (step.view && state.entered && state.view !== step.view) {
    switchView(step.view, { history: false, animate: false });
    await wait(60);
  }
  return true;
}

function onTourAction(action) {
  if (action === 'register') {
    showOnboarding();
    return;
  }
  if (action === 'read') {
    if (!state.entered) openApp();
    else if (state.view !== 'today') switchView('today');
    window.setTimeout(() => scrollToReadingStart({ smooth: true }), 80);
  }
}

function getTour() {
  if (!tour) {
    tour = createTour({
      layer: dom.tourLayer,
      spot: dom.tourSpot,
      tip: dom.tourTip,
      prepare: prepareTourStep,
      onAction: onTourAction,
      onEnd: () => store.markTourSeen(),
      canRegister: () => !state.profile
    });
  }
  return tour;
}

function startTour() {
  if (!dom.tourLayer) return;
  window.clearTimeout(tourTimer);
  getTour().start();
}

function scheduleFirstVisitTour() {
  if (state.profile || store.hasSeenTour()) return;
  if (document.documentElement.dataset.startView) return;
  window.clearTimeout(tourTimer);
  tourTimer = window.setTimeout(() => {
    if (state.profile || store.hasSeenTour() || state.entered) return;
    if (document.querySelector('dialog[open]')) return;
    startTour();
  }, 1800);
}

/* ── Onboarding ────────────────────────────────────────────── */

/* Call this before any action that needs a registered profile.
   Returns true if the user is already registered, false (and opens
   the onboarding dialog) if they are not. */
function requireProfile() {
  if (state.profile) return true;
  showToast('Register first to track your reading and earn points.', {
    label: 'Register',
    onClick: showOnboarding
  });
  return false;
}

function showOnboarding() {
  if (!dom.onboarding) return;
  onboardingType = 'student';
  setRestoreMode(false);
  setRegisterType('student');
  resetOnboardingStatus();
  dom.obError.textContent = '';
  openDialog(dom.onboarding);
  window.setTimeout(() => dom.obName?.focus(), 100);
}

function setRegisterType(type) {
  onboardingType = type === 'staff' ? 'staff' : 'student';
  if (dom.obTypeStudent) {
    dom.obTypeStudent.classList.toggle('is-active', onboardingType === 'student');
    dom.obTypeStudent.setAttribute('aria-selected', String(onboardingType === 'student'));
  }
  if (dom.obTypeStaff) {
    dom.obTypeStaff.classList.toggle('is-active', onboardingType === 'staff');
    dom.obTypeStaff.setAttribute('aria-selected', String(onboardingType === 'staff'));
  }
  if (dom.obError) dom.obError.textContent = '';
  syncOnboardingFields();
  updateOnboardingText();
}

/* Show only the fields the chosen mode needs: students fill roll/year/
   program, staff never do, and the department is required only for
   teachers (not for non-teaching staff). */
function syncOnboardingFields() {
  const staff = onboardingType === 'staff';
  const restore = onboardingRestore;
  const teacher = staff && !restore && dom.obStaffRole && dom.obStaffRole.value === 'teacher';

  document.querySelectorAll('[data-student-only]').forEach((node) => {
    node.hidden = staff;
  });
  document.querySelectorAll('[data-staff-dept-hint]').forEach((node) => {
    node.hidden = !staff;
  });
  const roleField = dom.obStaffRole ? dom.obStaffRole.closest('.field') : null;
  if (roleField) roleField.hidden = !staff || restore;
  if (dom.obDeptField) dom.obDeptField.hidden = staff ? !teacher : false;

  if (dom.obRoll) dom.obRoll.required = !staff;
  if (dom.obYear) dom.obYear.required = !staff;
  if (dom.obProgram) dom.obProgram.required = !staff;
  if (dom.obStaffRole) dom.obStaffRole.required = staff && !restore;
  if (dom.obDept) dom.obDept.required = !staff || Boolean(teacher);
}

function updateOnboardingText() {
  const staff = onboardingType === 'staff';
  if (dom.onboardDesc) {
    dom.onboardDesc.textContent = onboardingRestore
      ? (staff
        ? 'Enter the phone number you registered with to restore your staff entry.'
        : 'Enter your roll number, phone number, department, year, and program exactly as you registered.')
      : (staff
        ? 'Staff registration needs only your name and phone number — no roll number. Teachers also choose their department.'
        : 'Your roll number and phone number are your entry. No email, no password.');
  }
  if (dom.onboardSubmit) {
    dom.onboardSubmit.textContent = onboardingRestore
      ? 'Restore my entry'
      : (staff ? 'Register as staff' : 'Start reading');
  }
}

/* Show the wild-card banner only when the page was opened from a join link and
   the reader has not registered yet. Restoring skips it: the grant is one-time. */
function updateWildcardNote() {
  if (!dom.obWildcardNote) return;
  const show = state.wildcardJoin && !onboardingRestore && !state.profile;
  dom.obWildcardNote.hidden = !show;
  if (show) {
    dom.obWildcardNote.textContent = `Wild card entry — you'll get full access to every passed day for ${WILDCARD_DAYS} days.`;
  }
}

/* Restore mode asks for the roll number and the details used at
   registration (phone, department, year, program), so a returning student
   can pull their streak and points onto a new device. Staff restore needs
   only the phone number. */
function setRestoreMode(on) {
  onboardingRestore = on;
  document.querySelectorAll('[data-register-only]').forEach((node) => {
    node.hidden = on;
  });
  ['obName', 'obGender'].forEach((id) => {
    const node = $(id);
    if (node) node.required = !on;
  });
  if (dom.onboardForm) dom.onboardForm.classList.toggle('is-restore', on);
  if (dom.obTabRegister) {
    dom.obTabRegister.classList.toggle('is-active', !on);
    dom.obTabRegister.setAttribute('aria-selected', String(!on));
  }
  if (dom.obRestoreToggle) {
    dom.obRestoreToggle.classList.toggle('is-active', on);
    dom.obRestoreToggle.setAttribute('aria-selected', String(on));
  }
  syncOnboardingFields();
  updateOnboardingText();
  updateWildcardNote();
  if (dom.obError) dom.obError.textContent = '';
}

async function submitOnboarding(event) {
  event.preventDefault();
  if (state.backendReady) await state.backendReady;
  if (!state.backend) {
    dom.obError.textContent = state.warning || 'Cannot reach the reading server. Check your connection and try again.';
    return;
  }

  const phone = normalizePhone(dom.obPhone.value);
  const staffMode = onboardingType === 'staff';
  const staffRole = staffMode && dom.obStaffRole ? dom.obStaffRole.value : '';
  const roll = staffMode ? staffId(phone) : String(dom.obRoll.value).trim();
  const dept = staffMode
    ? (staffRole === 'teacher' ? dom.obDept.value : '')
    : dom.obDept.value;
  const year = staffMode ? '' : dom.obYear.value;
  const program = staffMode ? '' : dom.obProgram.value;

  if (!staffMode && !isValidRoll(roll)) {
    dom.obError.textContent = 'Please select a roll number.';
    focusField(dom.obRoll);
    return;
  }
  if (!/^[6-9]\d{9}$/.test(phone)) {
    dom.obError.textContent = 'Enter a 10-digit mobile number starting with 6–9.';
    dom.obPhone.focus();
    return;
  }
  if (staffMode && !onboardingRestore && !staffRole) {
    dom.obError.textContent = 'Please select whether you are a teacher or non-teaching staff.';
    focusField(dom.obStaffRole);
    return;
  }
  if (staffMode && staffRole === 'teacher' && !dept) {
    dom.obError.textContent = 'Please select your department.';
    focusField(dom.obDept);
    return;
  }
  if (!staffMode && !dept) {
    dom.obError.textContent = 'Please select your department.';
    focusField(dom.obDept);
    return;
  }
  if (!staffMode && !year) {
    dom.obError.textContent = 'Please select your year of study.';
    focusField(dom.obYear);
    return;
  }
  if (!staffMode && !program) {
    dom.obError.textContent = 'Please select your program.';
    focusField(dom.obProgram);
    return;
  }

  const submit = dom.onboardSubmit || dom.onboardForm.querySelector('button[type="submit"]');
  // Guard against a second submit (Enter key) while the first is still in flight.
  if (submit && submit.disabled) return;
  dom.obError.textContent = '';

  /* Returning student: roll + phone + department + year restore the same entry. */
  if (onboardingRestore) {
    if (navigator.onLine === false) {
      dom.obError.textContent = 'You appear to be offline. Connect to the internet and try again.';
      return;
    }
    startOnboardingProgress(submit, 'restore');
    let wildcardGranted = false;
    try {
      const reader = await withTimeout((async () => {
        const found = await state.backend.restoreReader(roll, phone, dept, year, program);
        state.profile = { ...found, roll: found.roll || roll, phone: found.phone || phone };
        store.saveProfile(state.profile);
        const restored = await hydrate({ claim: false });
        if (!restored) throw new Error('Could not load your saved entry. Try again.');
        await loadAccessFlags();
        wildcardGranted = await applyWildcardGrant();
        startSelfRealtime();
        beatPresence();
        return found;
      })(), 15000, 'Restore is taking too long. Check your internet connection and try again.');
      if (!reader) throw new Error('Could not restore your entry. Try again.');
      await celebrateOnboarding('restore', reader || state.profile);
      closeDialog(dom.onboarding);
      enterApp();
      showToast('Welcome back. Your streak and points are restored.');
      if (wildcardGranted) showToast(`Wild card unlocked — every passed day is open for ${WILDCARD_DAYS} days.`);
    } catch (err) {
      if (err.code === 'PHONE_MISMATCH') {
        dom.obError.textContent = staffMode
          ? 'That phone number does not match the registered staff entry. Check it and try again.'
          : 'Those details do not match the registration: the phone number, department, year, or program is different. Check them and try again.';
      } else if (err.code === 'NOT_FOUND') {
        dom.obError.textContent = staffMode
          ? 'No staff entry was found for that phone number. Check it, or register as new staff.'
          : 'No entry was found for those details. Check the roll number, year, and program, or register as a new reader.';
      } else if (err.code === 'ORPHANED') {
        dom.obError.textContent = 'This entry lost its private record. Ask an organizer to repair it, or register again with the same details.';
      } else {
        dom.obError.textContent = err.message || 'Could not restore your entry. Check your connection and try again.';
      }
    } finally {
      stopOnboardingProgress();
      setBusy(submit, false);
    }
    return;
  }

  const name = dom.obName.value.trim().replace(/\s+/g, ' ').slice(0, 60);
  const gender = dom.obGender.value;

  if (name.length < 2) {
    dom.obError.textContent = 'Please enter your full name.';
    dom.obName.focus();
    return;
  }
  if (!gender) {
    dom.obError.textContent = 'Please select your gender.';
    focusField(dom.obGender);
    return;
  }

  if (navigator.onLine === false) {
    dom.obError.textContent = 'You appear to be offline. Connect to the internet and try again.';
    return;
  }

  startOnboardingProgress(submit, staffMode ? 'staff' : 'register');

  try {
    const result = await withTimeout((async () => {
      const profile = {
        roll,
        name,
        phone,
        gender,
        dept,
        year,
        program,
        ...(staffMode ? { type: 'staff', role: staffRole } : {}),
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      const claimed = await state.backend.claimReader(profile);

      state.profile = profile;
      store.saveProfile(profile);

      // Load the synced entry for this roll. On a returning student this
      // restores the existing streak and profile details.
      const restored = await hydrate({ claim: false });
      if (!restored) throw new Error('Could not load your saved entry. Try again.');
      await loadAccessFlags();
      const wildcardGranted = await applyWildcardGrant();
      startSelfRealtime();
      beatPresence();
      await syncNotificationSubscription();
      return { claimed, profile, wildcardGranted };
    })(), 25000, 'This is taking longer than expected. Check your connection and tap the button again.');

    const createdAt = Number(result.claimed?.createdAt) || 0;
    const returning = createdAt > 0 && createdAt < result.profile.createdAt - 2000;
    await celebrateOnboarding(returning ? 'returning' : (staffMode ? 'staff' : 'created'), result.claimed);
    closeDialog(dom.onboarding);
    enterApp();
    showToast(staffMode ? 'Welcome. Your staff entry is registered.' : 'Welcome to the 25-day journey.');
    if (result.wildcardGranted) showToast(`Wild card unlocked — every passed day is open for ${WILDCARD_DAYS} days.`);
  } catch (err) {
    if (err.code === 'PHONE_MISMATCH') {
      dom.obError.textContent = staffMode
        ? 'This phone number is already registered as staff with different details. Use the original details or “Restore entry”.'
        : `Roll ${dom.obRoll?.value || ''} in that department and year is already registered with a different phone number. Use the original phone number or “Restore my entry”.`;
    } else {
      dom.obError.textContent = err.message || 'Could not register. Check your connection and try again.';
    }
  } finally {
    stopOnboardingProgress();
    setBusy(submit, false);
  }
}

/* ── Reading actions & day-complete celebration ───────────── */

let dayCompleteFrames = [];
let dayCompleteGeneration = 0;

function cancelDayCompleteAnimations() {
  dayCompleteGeneration += 1;
  dayCompleteFrames.forEach((id) => cancelAnimationFrame(id));
  dayCompleteFrames = [];
}

function animateDayCount(node, target, options = {}) {
  if (!node) return;
  const end = Math.max(0, Math.round(Number(target) || 0));
  const duration = options.duration || 760;
  if (prefersReducedMotion()) {
    node.textContent = String(end);
    return;
  }
  const generation = dayCompleteGeneration;
  const startedAt = performance.now();
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const step = (now) => {
    if (generation !== dayCompleteGeneration) return;
    if (!dom.dayCompleteDialog || !dom.dayCompleteDialog.open) return;
    const progress = Math.min(1, (now - startedAt) / duration);
    node.textContent = String(Math.round(end * ease(progress)));
    if (progress < 1) dayCompleteFrames.push(requestAnimationFrame(step));
  };
  dayCompleteFrames.push(requestAnimationFrame(step));
}

function pointsEarnedOnDate(date) {
  const entry = state.reads[date];
  if (!entry) return 0;
  const withoutDay = {
    ...state.reads,
    [date]: { ...entry, planRead: false, extraReads: 0, refs: [], quizPoints: null }
  };
  const before = computeStats(withoutDay, state.today, EVENT);
  return Math.max(0, state.stats.points - before.points);
}

function earnedChip(label, points) {
  const chip = el('span', 'day-earned-chip');
  chip.append(document.createTextNode(label), el('strong', '', `+${points}`));
  return chip;
}

function renderDayEarnedBreakdown(entry, milestonePoints, preview = false) {
  if (!dom.dayEarnedBreakdown) return;
  const fragment = document.createDocumentFragment();
  if (preview) {
    const chip = el('span', 'day-earned-chip');
    chip.textContent = 'Preview · points begin Dec 1';
    fragment.append(chip);
    dom.dayEarnedBreakdown.replaceChildren(fragment);
    return;
  }
  const planRead = Boolean(entry && entry.planRead);
  const quiz = planRead ? Math.max(0, Math.min(10, Number(entry && entry.quizPoints) || 0)) : 0;
  const readingTotal = Math.max(0, dayPoints(entry, EVENT.points) - quiz);
  const base = planRead ? EVENT.points.plan : 0;
  const extraPoints = Math.max(0, readingTotal - base);
  if (base) fragment.append(earnedChip('Reading', base));
  if (extraPoints) fragment.append(earnedChip('Extra reading', extraPoints));
  if (quiz) fragment.append(earnedChip('Quiz', quiz));
  if (milestonePoints) {
    const reached = EVENT.milestones.find(
      (milestone) => milestone.points === milestonePoints && milestone.days === state.stats.currentStreak
    );
    fragment.append(earnedChip(reached ? reached.label : 'Milestone', milestonePoints));
  }
  if (!fragment.childNodes.length) fragment.append(earnedChip('Completed', 0));
  dom.dayEarnedBreakdown.replaceChildren(fragment);
}

function pointsLeaderboard() {
  const cache = state.cache;
  const readers = Array.isArray(cache && cache.readers) ? cache.readers.map((reader) => ({ ...reader })) : [];
  const myId = state.profile ? readerKey(state.profile) : null;
  if (myId) {
    const mine = {
      id: myId,
      name: state.profile.name || '',
      roll: state.profile.roll,
      dept: state.profile.dept,
      year: state.profile.year,
      program: state.profile.program,
      type: state.profile.type,
      role: state.profile.role,
      points: state.stats.points,
      currentStreak: state.stats.currentStreak,
      longestStreak: state.stats.longestStreak,
      totalDays: state.stats.totalDays
    };
    const index = readers.findIndex((reader) => (reader.id || readerKey(reader)) === myId);
    if (index >= 0) readers[index] = { ...readers[index], ...mine };
    else readers.push(mine);
  }
  readers.sort((x, y) =>
    (Number(y.points) || 0) - (Number(x.points) || 0) ||
    (Number(y.currentStreak) || 0) - (Number(x.currentStreak) || 0) ||
    String(x.roll).localeCompare(String(y.roll))
  );
  const rank = myId ? readers.findIndex((reader) => (reader.id || readerKey(reader)) === myId) + 1 : 0;
  return { readers, rank, myId };
}

function miniBoardRow(reader, position, myId, rowIndex) {
  const item = el('li', 'day-board-row');
  const isMe = Boolean(myId && (reader.id || readerKey(reader)) === myId);
  if (isMe) item.classList.add('is-me');
  item.style.setProperty('--row', String(rowIndex));
  const rank = el('span', 'day-board-rank', String(position));
  if (position <= 3) rank.classList.add(`rank-${position}`);
  const name = String(reader.name || '').trim() || (isStaff(reader) ? 'Staff' : `Roll ${reader.roll || ''}`.trim());
  const main = el('span', 'day-board-main');
  main.append(
    el('span', 'day-board-name', isMe ? `${name} · you` : name),
    el('span', 'day-board-sub', `${Number(reader.currentStreak) || 0}-day streak`)
  );
  const value = el('span', 'day-board-value');
  value.append(el('strong', '', String(Number(reader.points) || 0)), el('small', '', 'pts'));
  item.append(rank, main, value);
  return item;
}

function renderDayCompleteBoard() {
  if (!dom.dayCompleteBoardList) return;
  const { readers, rank, myId } = pointsLeaderboard();
  const hasBoard = Boolean(state.cache && Array.isArray(state.cache.readers));
  const shownRank = hasBoard ? rank : 0;
  if (dom.dayCompleteRank) dom.dayCompleteRank.textContent = shownRank ? `#${shownRank}` : '—';
  if (dom.dayCompleteBoardYou) {
    dom.dayCompleteBoardYou.textContent = shownRank
      ? (shownRank === 1 ? 'You are #1' : `You are #${shownRank}`)
      : '';
  }
  const empty = dom.dayCompleteBoardEmpty;
  if (!hasBoard || !readers.length) {
    dom.dayCompleteBoardList.replaceChildren();
    if (empty) {
      empty.hidden = false;
      empty.textContent = hasBoard
        ? 'No readers on the board yet.'
        : 'The college board appears when you are online.';
    }
    return;
  }
  if (empty) empty.hidden = true;

  const fragment = document.createDocumentFragment();
  const top = readers.slice(0, 3);
  top.forEach((reader, index) => {
    fragment.append(miniBoardRow(reader, index + 1, myId, index));
  });
  const myIndex = myId ? readers.findIndex((reader) => (reader.id || readerKey(reader)) === myId) : -1;
  if (myIndex > 2) {
    fragment.append(el('li', 'day-board-gap', '···'));
    fragment.append(miniBoardRow(readers[myIndex], myIndex + 1, myId, top.length + 1));
  }
  dom.dayCompleteBoardList.replaceChildren(fragment);
}

function launchDayConfetti() {
  const host = dom.dayCompleteConfetti;
  if (!host) return;
  host.replaceChildren();
  if (prefersReducedMotion()) return;
  const colors = ['var(--gold-bright)', 'var(--xmas-red-bright)', 'var(--pine)', '#FFFFFF', 'var(--gold)'];
  for (let index = 0; index < 16; index += 1) {
    const piece = document.createElement('span');
    piece.className = 'day-confetti-piece';
    piece.style.left = `${6 + Math.random() * 88}%`;
    piece.style.setProperty('--dx', `${(Math.random() * 2 - 1) * 110}px`);
    piece.style.setProperty('--rot', `${(Math.random() * 2 - 1) * 640}deg`);
    piece.style.setProperty('--delay', `${Math.random() * 0.35}s`);
    piece.style.setProperty('--dur', `${1.3 + Math.random() * 0.9}s`);
    piece.style.setProperty('--bg', colors[index % colors.length]);
    host.append(piece);
  }
}

function openDayCompleteDialog(dayIndex) {
  if (!dom.dayCompleteDialog) return;
  cancelDayCompleteAnimations();
  const planEntry = PLAN[dayIndex - 1];
  const date = dateForDay(EVENT.start, dayIndex);
  const entry = state.reads[date] || null;
  const isFinal = dayIndex === 25;
  const dayTotal = Math.max(0, dayPoints(entry, EVENT.points));
  const earned = pointsEarnedOnDate(date);
  const milestonePoints = Math.max(0, earned - dayTotal);
  if (dom.dayCompleteKicker) {
    dom.dayCompleteKicker.textContent = `Day ${dayIndex} Complete`;
  }
  if (dom.dayCompleteTitle) {
    dom.dayCompleteTitle.textContent = isFinal
      ? 'You completed all 25 days!'
      : `You completed Day ${dayIndex}!`;
  }
  if (dom.dayCompleteText) {
    dom.dayCompleteText.textContent = planEntry && planEntry.ref
      ? `${planEntry.ref}, today’s quiz, and the counter activity are all finished. Here’s where you stand.`
      : 'Today’s Bible reading, quiz, and counter activity are all finished. Here’s where you stand.';
  }
  renderDayEarnedBreakdown(entry, milestonePoints, state.phase === 'before');
  renderDayCompleteBoard();
  launchDayConfetti();
  if (dom.dayCompleteEarned) dom.dayCompleteEarned.textContent = '0';
  if (dom.dayCompletePoints) dom.dayCompletePoints.textContent = '0';
  if (dom.dayCompleteStreak) dom.dayCompleteStreak.textContent = '0';
  if (dom.dayCompleteDays) dom.dayCompleteDays.textContent = '0';
  openDialog(dom.dayCompleteDialog);
  if (dom.dayCompleteTitle) dom.dayCompleteTitle.focus({ preventScroll: true });
  dom.dayCompleteDialog.scrollTop = 0;
  animateDayCount(dom.dayCompleteEarned, earned, { duration: 700 });
  animateDayCount(dom.dayCompletePoints, state.stats.points, { duration: 950 });
  animateDayCount(dom.dayCompleteStreak, state.stats.currentStreak, { duration: 800 });
  animateDayCount(dom.dayCompleteDays, state.stats.totalDays, { duration: 800 });
  haptic(12);
  if (state.backend) {
    const refreshBoard = (attempt = 0) => {
      loadBoard(false).then(() => {
        if (!dom.dayCompleteDialog || !dom.dayCompleteDialog.open) return;
        renderDayCompleteBoard();
        if (state.loadingBoard && attempt < 4) {
          window.setTimeout(() => refreshBoard(attempt + 1), 400);
        }
      });
    };
    refreshBoard();
  }
}

/* ── Quick quiz before the counter activity ─────────────────── */

let quizState = null; // { day, questions, solved, quizPoints }
let quizAdvanceTimer = null;

function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function quizPlanEntry() {
  const plan = currentPlan();
  const bibleLang = getBibleLang();
  const mlPlan = bibleLang === 'ml' ? PLAN_ML.find((entry) => entry.day === plan.day) : null;
  return mlPlan || plan;
}

function openQuiz() {
  if (!requireProfile()) return;
  clearTimeout(quizAdvanceTimer);
  quizAdvanceTimer = null;
  const day = state.selectedDay;
  const dayDate = dateForDay(EVENT.start, day);
  const preview = earlyOpen();
  const pastFull = pastFullDay(dayDate);
  if (!canMarkDay(dayDate, state.today, state.phase, { preview, pastFull })) {
    showToast(dayDate < state.today
      ? 'This day has passed. Only today’s reading counts toward your streak.'
      : 'That door has not opened yet.');
    return;
  }
  const lang = getBibleLang();
  const questions = (lang === 'ml' ? QUIZZES_ML[day] : null) || QUIZZES[day];
  if (!questions || !questions.length) {
    markRead();
    return;
  }
  const activePlan = quizPlanEntry();
  quizState = {
    day,
    questions,
    solved: false,
    currentIndex: 0,
    checked: questions.map(() => false),
    correctCount: 0,
    summary: ''
  };

  if (dom.quizQuestions) {
    dom.quizQuestions.classList.toggle('is-ml', lang === 'ml');
    dom.quizQuestions.lang = lang;
  }
  if (dom.quizKicker) dom.quizKicker.textContent = `Quick check · Day ${day}`;
  if (dom.quizTitle) dom.quizTitle.textContent = 'Before today’s task';
  if (dom.quizSubtitle) {
    dom.quizSubtitle.textContent = `${activePlan.ref} · Answer every question to earn quiz points and unlock today’s task.`;
  }
  if (dom.quizFeedback) {
    dom.quizFeedback.textContent = '';
    dom.quizFeedback.classList.remove('is-correct', 'is-wrong', 'is-partial');
  }
  if (dom.quizSubmit) {
    dom.quizSubmit.textContent = `0/${questions.length} checked`;
    dom.quizSubmit.disabled = true;
  }
  renderQuizQuestions(questions);
  showQuizQuestion(0);
  openDialog(dom.quizDialog);
}

function renderQuizQuestions(questions) {
  if (!dom.quizQuestions) return;
  const fragment = document.createDocumentFragment();
  questions.forEach((item, index) => {
    const fieldset = el('div', `quiz-question${index === 0 ? ' is-active' : ''}`);
    fieldset.setAttribute('role', 'radiogroup');
    fieldset.setAttribute('aria-labelledby', `quizQuestionTitle-${index}`);
    fieldset.dataset.quizIndex = String(index);
    const questionTitle = el('div', 'quiz-question-text');
    questionTitle.id = `quizQuestionTitle-${index}`;
    const numBadge = el('span', 'quiz-question-num', String(index + 1));
    numBadge.setAttribute('aria-hidden', 'true');
    questionTitle.append(numBadge, el('span', 'quiz-question-copy', item.q));
    fieldset.append(questionTitle);

    const options = el('div', 'quiz-options');
    shuffle(item.options).forEach((option) => {
      const label = el('label', 'quiz-option');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = `quiz-q-${index}`;
      input.value = option;
      label.append(input, el('span', 'quiz-option-text', option));
      options.append(label);
    });
    fieldset.append(options);
    fragment.append(fieldset);
  });
  dom.quizQuestions.replaceChildren(fragment);
}

function showQuizQuestion(index) {
  if (!quizState || !dom.quizQuestions) return;
  clearTimeout(quizAdvanceTimer);
  quizAdvanceTimer = null;
  const lastIndex = quizState.questions.length - 1;
  quizState.currentIndex = Math.max(0, Math.min(lastIndex, index));
  dom.quizQuestions.querySelectorAll('.quiz-question').forEach((question, questionIndex) => {
    question.classList.toggle('is-active', questionIndex === quizState.currentIndex);
  });
  if (dom.quizProgress) {
    dom.quizProgress.textContent = `Question ${quizState.currentIndex + 1} of ${quizState.questions.length}`;
  }
  if (dom.quizPrev) dom.quizPrev.disabled = quizState.currentIndex === 0;
  if (dom.quizNext) dom.quizNext.disabled = quizState.currentIndex === lastIndex;
  if (dom.quizQuestions) dom.quizQuestions.scrollTop = 0;
  showCurrentQuestionFeedback();
}

function setQuizFeedback(text, className) {
  if (!dom.quizFeedback) return;
  dom.quizFeedback.textContent = text;
  dom.quizFeedback.classList.remove('is-correct', 'is-wrong', 'is-partial');
  if (className) dom.quizFeedback.classList.add(className);
}

function showCurrentQuestionFeedback() {
  if (!quizState) return;
  if (quizState.solved) {
    setQuizFeedback(quizState.summary, quizState.correctCount === quizState.questions.length ? 'is-correct' : 'is-partial');
    return;
  }

  const index = quizState.currentIndex;
  const fieldset = dom.quizQuestions?.querySelector(`.quiz-question[data-quiz-index="${index}"]`);
  if (quizState.checked[index]) {
    const selected = fieldset?.querySelector('input:checked');
    const correct = selected?.value === quizState.questions[index].answer;
    setQuizFeedback(
      correct ? 'Correct.' : `Not quite. The correct answer is ${quizState.questions[index].answer}.`,
      correct ? 'is-correct' : 'is-wrong'
    );
    return;
  }

  const answeredCount = quizState.checked.filter(Boolean).length;
  setQuizFeedback(
    answeredCount
      ? `${answeredCount}/${quizState.questions.length} answered. Choose an answer to check it.`
      : 'Choose an answer. It will be checked immediately.'
  );
}

function checkQuizAnswer(event) {
  if (!quizState || quizState.solved) return;
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || input.type !== 'radio') return;

  const fieldset = input.closest('.quiz-question');
  const index = Number(fieldset?.dataset.quizIndex);
  if (!fieldset || !Number.isInteger(index) || quizState.checked[index]) return;

  const question = quizState.questions[index];
  const correct = input.value === question.answer;
  quizState.checked[index] = true;
  if (correct) quizState.correctCount += 1;

  fieldset.classList.add(correct ? 'is-correct' : 'is-wrong');
  fieldset.querySelectorAll('.quiz-option').forEach((label) => {
    const option = label.querySelector('input');
    if (option?.value === question.answer) label.classList.add('is-answer');
    if (option?.checked) label.classList.add(correct ? 'is-selected-correct' : 'is-selected-wrong');
  });
  fieldset.querySelectorAll('input').forEach((option) => { option.disabled = true; });

  const answeredCount = quizState.checked.filter(Boolean).length;
  if (answeredCount === quizState.questions.length) {
    finishQuiz();
    return;
  }

  setQuizFeedback(
    correct ? 'Correct.' : `Not quite. The correct answer is ${question.answer}.`,
    correct ? 'is-correct' : 'is-wrong'
  );
  if (dom.quizSubmit) dom.quizSubmit.textContent = `${answeredCount}/${quizState.questions.length} checked`;
  const nextUnanswered = quizState.checked.findIndex((checked, questionIndex) => !checked && questionIndex > index);
  const nextIndex = nextUnanswered === -1
    ? quizState.checked.findIndex((checked) => !checked)
    : nextUnanswered;
  quizAdvanceTimer = window.setTimeout(() => {
    quizAdvanceTimer = null;
    showQuizQuestion(nextIndex);
  }, 800);
}

function finishQuiz() {
  if (!quizState || quizState.solved) return;
  const quizDate = dateForDay(EVENT.start, quizState.day);
  if (!canMarkDay(quizDate, state.today, state.phase, {
    preview: earlyOpen(),
    pastFull: pastFullDay(quizDate)
  })) {
    closeDialog(dom.quizDialog);
    showToast('This day has passed. Its quiz can no longer be scored.');
    return;
  }
  clearTimeout(quizAdvanceTimer);
  quizAdvanceTimer = null;
  quizState.solved = true;
  quizState.quizPoints = QUIZ_REWARDS[quizState.correctCount] ?? QUIZ_REWARDS[0];
  quizState.summary = `${quizState.correctCount}/${quizState.questions.length} correct · +${quizState.quizPoints} ${
    quizState.quizPoints === 1 ? 'point' : 'points'
  } added to your score.`;
  setQuizFeedback(
    quizState.summary,
    quizState.correctCount === quizState.questions.length ? 'is-correct' : 'is-partial'
  );
  if (dom.quizSubmit) {
    dom.quizSubmit.textContent = `Continue · +${quizState.quizPoints} ${quizState.quizPoints === 1 ? 'point' : 'points'}`;
    dom.quizSubmit.disabled = false;
  }
  void completeQuizStep(quizState.day, quizState.quizPoints, {
    correctCount: quizState.correctCount,
    totalCount: quizState.questions.length
  });
}

/* Score the quiz once. Previously read days receive the award without another
   reading credit; new days receive both in the same local update. */
async function completeQuizStep(dayNumber, quizPoints, quizMeta = null) {
  const selectedDate = dateForDay(EVENT.start, dayNumber);
  if (!canMarkDay(selectedDate, state.today, state.phase, {
    preview: earlyOpen(),
    pastFull: pastFullDay(selectedDate)
  })) {
    showToast('This day has passed. Its quiz can no longer be scored.');
    return;
  }
  const data = readState(selectedDate);
  if (data.quizPoints != null) return;
  if (!data.planRead) {
    await markRead(quizPoints, dayNumber, quizMeta);
    return;
  }
  const now = Date.now();
  const beforePoints = dayPoints(data, EVENT.points);
  state.reads[selectedDate] = {
    ...data,
    planRead: true,
    planReadAt: data.planReadAt || now,
    extraReads: Number(data.extraReads) || 0,
    refs: data.refs || [],
    extraReadsAt: data.extraReadsAt || [],
    counterDone: Boolean(data.counterDone),
    quizDone: true,
    quizPoints,
    quizCorrect: quizMeta ? quizMeta.correctCount : data.quizCorrect ?? null,
    quizTotal: quizMeta ? quizMeta.totalCount : data.quizTotal ?? null,
    quizAt: data.quizAt || now,
    updatedAt: now
  };
  recompute();
  persist();
  if (selectedDate >= EVENT.start && selectedDate <= EVENT.end && state.phase !== 'before') {
    await saveDay(selectedDate);
    await syncReader();
    syncNotificationSubscription();
  }
  renderAll();
  const gained = Math.max(0, dayPoints(state.reads[selectedDate], EVENT.points) - beforePoints);
  showToast(`Quiz scored · +${gained} ${gained === 1 ? 'point' : 'points'}. Today’s task is unlocked.`);
}

function submitQuiz(event) {
  event.preventDefault();
  if (!quizState || !dom.quizForm) return;

  if (quizState.solved) {
    closeDialog(dom.quizDialog);
    clearTimeout(quizAdvanceTimer);
    quizAdvanceTimer = null;
    quizState = null;
    return;
  }

  const unansweredIndex = quizState.checked.findIndex((checked) => !checked);
  if (unansweredIndex !== -1) {
    setQuizFeedback('Choose an answer for every question. Each answer is checked immediately.', 'is-partial');
    showQuizQuestion(unansweredIndex);
    return;
  }
}

async function markRead(quizPoints = null, dayNumber = state.selectedDay, quizMeta = null) {
  if (!requireProfile()) return;
  const preview = earlyOpen();
  const day = dateForDay(EVENT.start, dayNumber);
  const today = dayNumber === currentTodayIndex() && state.phase === 'during';
  const pastFull = pastFullDay(day);
  if (!canMarkDay(day, state.today, state.phase, { preview, pastFull })) {
    showToast(day < state.today
      ? 'This day has passed. Only today’s reading counts toward your streak.'
      : 'That door has not opened yet.');
    return;
  }

  const data = readState(day);
  if (data.planRead) {
    showToast('Already marked as completed.');
    return;
  }
  if (!unlockedReadDays.has(day)) {
    showToast('Please finish reading the passage first.');
    return;
  }
  const now = Date.now();
  const beforeStreak = state.stats.currentStreak;
  const beforePoints = dayPoints(data, EVENT.points);
  state.reads[day] = {
    ...data,
    planRead: true,
    planReadAt: data.planReadAt || now,
    extraReads: Number(data.extraReads) || 0,
    refs: data.refs || [],
    extraReadsAt: data.extraReadsAt || [],
    counterDone: Boolean(data.counterDone),
    quizDone: true,
    quizPoints,
    quizCorrect: quizMeta ? quizMeta.correctCount : data.quizCorrect ?? null,
    quizTotal: quizMeta ? quizMeta.totalCount : data.quizTotal ?? null,
    quizAt: quizPoints != null ? (data.quizAt || now) : (data.quizAt || null),
    updatedAt: now
  };
  recompute();
  persist();
  if (!preview && day >= EVENT.start && day <= EVENT.end && state.phase !== 'before') {
    await saveDay(day);
    await syncReader();
    syncNotificationSubscription();
  }
  renderAll();
  if (today || pastFull) {
    const gained = Math.max(0, dayPoints(state.reads[day], EVENT.points) - beforePoints);
    const streak = state.stats.currentStreak;
    const pointLabel = gained === 1 ? 'point' : 'points';
    showToast(
      streak > beforeStreak
        ? `+${gained} ${pointLabel} · ${streak} day streak`
        : `+${gained} ${pointLabel}`
    );
  } else {
    showToast('Reading marked as completed!');
  }
  if (state.reads[day].planRead && state.reads[day].counterDone) {
    openDayCompleteDialog(dayNumber);
  }
}

async function toggleCounterActivity() {
  if (!requireProfile()) return;
  const selectedDate = dateForDay(EVENT.start, state.selectedDay);
  const preview = earlyOpen();
  if (!canMarkDay(selectedDate, state.today, state.phase, {
    preview,
    pastFull: pastFullDay(selectedDate)
  })) {
    showToast(selectedDate < state.today
      ? 'This day has passed. Its activity can no longer be completed.'
      : 'That activity is not open yet.');
    return;
  }
  const data = readState(selectedDate);
  if (!data.planRead && !preview) return;
  if (!preview && !data.quizDone && !data.counterDone) {
    showToast('Complete today’s quiz to unlock the counter activity.');
    return;
  }
  const now = Date.now();
  const nextDone = !data.counterDone;
  state.reads[selectedDate] = {
    ...data,
    planRead: Boolean(data.planRead),
    extraReads: Number(data.extraReads) || 0,
    refs: data.refs || [],
    extraReadsAt: data.extraReadsAt || [],
    counterDone: nextDone,
    counterAt: nextDone ? now : null,
    quizDone: Boolean(data.quizDone) || nextDone,
    quizPoints: data.quizPoints,
    updatedAt: now
  };
  persist();
  if (!preview && selectedDate >= EVENT.start && selectedDate <= EVENT.end) {
    await saveDay(selectedDate);
    syncNotificationSubscription();
  }
  renderReading();
  renderTodayRing();
  renderAnnouncementBanner();
  if (nextDone && Boolean(data.planRead)) {
    openDayCompleteDialog(state.selectedDay);
  } else {
    showToast(nextDone ? 'Counter activity completed!' : 'Counter activity unmarked.');
  }
}

async function logExtra(ref) {
  if (state.phase !== 'during') {
    showToast('Extra readings can be logged during the 25 days.');
    return false;
  }
  const day = state.today;
  const data = readState(day);
  const now = Date.now();
  const nextRefs = [...(data.refs || []), ref];
  const prevTimes = Array.isArray(data.extraReadsAt) ? data.extraReadsAt : [];
  const nextTimes = [...prevTimes];
  while (nextTimes.length < (data.refs || []).length) nextTimes.push(null);
  nextTimes.push(now);
  state.reads[day] = {
    ...data,
    planRead: Boolean(data.planRead),
    extraReads: (Number(data.extraReads) || 0) + 1,
    refs: nextRefs,
    extraReadsAt: nextTimes,
    counterDone: Boolean(data.counterDone),
    quizDone: Boolean(data.quizDone),
    quizPoints: data.quizPoints,
    updatedAt: now
  };
  recompute();
  persist();
  await saveDay(day);
  await syncReader();
  renderAll();
  const before = dayPoints(data, EVENT.points);
  const after = dayPoints(state.reads[day], EVENT.points);
  showToast(`Reading logged · +${Math.max(0, after - before)} points`);
  return true;
}

function openExtraDialog() {
  if (!requireProfile()) return;
  if (state.phase !== 'during') return;
  if (dom.extraForm) dom.extraForm.reset();
  if (dom.extraPreview) dom.extraPreview.textContent = '';
  openDialog(dom.extraDialog);
  window.setTimeout(() => dom.extraBook?.focus(), 100);
}

function updateExtraPreview() {
  const ref = assembleReference(dom.extraBook.value, dom.extraChapter.value, dom.extraVerse.value);
  if (dom.extraPreview) dom.extraPreview.textContent = ref;
  const book = formatBookName(dom.extraBook.value);
  const count = chaptersFor(book);
  if (count) {
    const fragment = document.createDocumentFragment();
    for (let i = 1; i <= count; i += 1) {
      const option = document.createElement('option');
      option.value = String(i);
      fragment.append(option);
    }
    dom.chapterList.replaceChildren(fragment);
  }
}

async function submitExtra(event) {
  event.preventDefault();
  const ref = assembleReference(dom.extraBook.value, dom.extraChapter.value, dom.extraVerse.value);
  if (!ref) {
    showToast('Choose a passage first.');
    dom.extraBook.focus();
    return;
  }
  const submit = dom.extraForm.querySelector('button[type="submit"]');
  setBusy(submit, true, 'Logging…');
  const ok = await logExtra(ref);
  setBusy(submit, false);
  if (ok) closeDialog(dom.extraDialog);
}

/* ── 25-day memory book ────────────────────────────────────── */

let memorySavedTimer = null;
const MEMORY_TEST_STORAGE_KEY = 'xmas2026.memoryTest.v1';
const MEMORY_SCENE_TITLES = [
  'Opening',
  'The season in numbers',
  'Your 25 doors',
  'The 25 days',
  'Write your chapter'
];
const MEMORY_CHAPTER_SIZE = 5;
let memoryScene = 0;
let memoryChapter = 0;
let memoryTouch = null;

function memoryTestQuery() {
  try {
    return new URLSearchParams(window.location.search).get('memory');
  } catch (err) {
    return null;
  }
}

function memoryTestMode() {
  const mode = memoryTestQuery();
  return mode === 'test' || mode === 'preview';
}

function memoryTestPayload() {
  try {
    if (memoryTestQuery() !== 'preview') return null;
    const raw = localStorage.getItem(MEMORY_TEST_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || !data.reads || typeof data.reads !== 'object') return null;
    return {
      profile: data.profile && typeof data.profile === 'object' ? data.profile : null,
      reads: store.normalizeReads(data.reads)
    };
  } catch (err) {
    return null;
  }
}

function memoryProfileKey() {
  const payload = memoryTestPayload();
  if (payload) {
    const id = payload.profile && (payload.profile.roll || payload.profile.id);
    return `preview:${id || 'guest'}`;
  }
  if (memoryTestMode()) {
    const id = state.profile && (state.profile.roll || state.profile.id);
    return `test:${id || 'guest'}`;
  }
  return state.profile ? readerKey(state.profile) : 'guest';
}

function memoryReaderName(profile = state.profile) {
  const name = String(profile?.name || '').trim();
  if (name) return name;
  if (!profile) return 'Friend';
  return isStaff(profile) ? 'Friend' : `Roll ${profile.roll}`;
}

function memoryFeelingLine(daysRead) {
  if (daysRead >= PLAN.length) return 'You walked every single day of the journey. What a season of faithfulness.';
  if (daysRead >= 18) return 'You showed up again and again. These are the days that shaped your Advent.';
  if (daysRead >= 8) return 'Every door you opened became a small light. Here is your Advent in memories.';
  if (daysRead > 0) return 'A few quiet days, held close. Every reading was a gift.';
  return 'The doors are still open. Take a moment to remember the 25 themes of this Advent.';
}

function buildMemoryData() {
  const payload = memoryTestPayload();
  const reads = payload ? payload.reads : state.reads;
  const profile = payload ? payload.profile : state.profile;
  const stats = computeStats(reads, state.today, EVENT);
  const days = PLAN.map((plan) => {
    const date = dateForDay(EVENT.start, plan.day);
    const entry = readState(date, reads);
    return {
      ...plan,
      date,
      read: isReadDay(entry),
      planRead: Boolean(entry.planRead),
      extraReads: Math.max(0, Number(entry.extraReads) || 0),
      quizPoints: entry.planRead ? Math.max(0, Math.min(10, Number(entry.quizPoints) || 0)) : 0,
      counterDone: Boolean(entry.counterDone)
    };
  });
  const daysRead = days.filter((day) => day.read).length;
  const extraTotal = days.reduce((sum, day) => sum + day.extraReads, 0);
  const quizTotal = days.reduce((sum, day) => sum + day.quizPoints, 0);
  const milestones = EVENT.milestones.filter((milestone) => stats.longestStreak >= milestone.days);
  const review = store.loadReview(memoryProfileKey());
  return {
    stats,
    days,
    daysRead,
    extraTotal,
    quizTotal,
    milestones,
    experience: review.experience || '',
    name: memoryReaderName(profile)
  };
}

function updateMemorySavedNote(text) {
  if (dom.memorySavedNote) dom.memorySavedNote.textContent = text;
}

function updateMemoryCharCount() {
  if (!dom.memoryCharCount || !dom.memoryExperience) return;
  const length = dom.memoryExperience.value.length;
  dom.memoryCharCount.textContent = `${length} / 5000`;
}

function renderMemoryCinemaChrome() {
  const total = MEMORY_SCENE_TITLES.length;
  if (dom.memoryProgress) {
    const fragment = document.createDocumentFragment();
    MEMORY_SCENE_TITLES.forEach((_, index) => {
      const segment = document.createElement('span');
      segment.dataset.memorySegment = String(index);
      fragment.append(segment);
    });
    dom.memoryProgress.replaceChildren(fragment);
  }
  if (dom.memoryDots) {
    const fragment = document.createDocumentFragment();
    MEMORY_SCENE_TITLES.forEach((title, index) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'memory-dot';
      dot.dataset.memoryGoto = String(index);
      dot.setAttribute('aria-label', `Scene ${index + 1} of ${total}: ${title}`);
      dot.setAttribute('aria-current', 'false');
      fragment.append(dot);
    });
    dom.memoryDots.replaceChildren(fragment);
  }
}

function applyMemoryChapter(animate = false) {
  const rows = dom.memoryTimeline ? Array.from(dom.memoryTimeline.children) : [];
  const total = rows.length;
  if (!total) return;
  const chapters = Math.max(1, Math.ceil(total / MEMORY_CHAPTER_SIZE));
  memoryChapter = clamp(memoryChapter, 0, chapters - 1);
  const start = memoryChapter * MEMORY_CHAPTER_SIZE;
  const end = Math.min(total, start + MEMORY_CHAPTER_SIZE);
  rows.forEach((row, index) => {
    const visible = index >= start && index < end;
    row.hidden = !visible;
    if (visible) row.style.setProperty('--i', String(index - start));
  });
  if (dom.memoryChapterLabel) {
    dom.memoryChapterLabel.textContent = `Days ${start + 1}–${end} of ${total}`;
  }
  if (dom.memoryChapterPrev) dom.memoryChapterPrev.disabled = memoryChapter <= 0;
  if (dom.memoryChapterNext) dom.memoryChapterNext.disabled = memoryChapter >= chapters - 1;
  if (animate && dom.memoryTimeline) {
    dom.memoryTimeline.classList.remove('is-turning');
    void dom.memoryTimeline.offsetWidth;
    dom.memoryTimeline.classList.add('is-turning');
    window.setTimeout(() => dom.memoryTimeline?.classList.remove('is-turning'), 560);
  }
}

function changeMemoryChapter(delta) {
  const total = dom.memoryTimeline ? dom.memoryTimeline.children.length : 0;
  if (!total) return;
  const chapters = Math.max(1, Math.ceil(total / MEMORY_CHAPTER_SIZE));
  const next = clamp(memoryChapter + delta, 0, chapters - 1);
  if (next === memoryChapter) return;
  memoryChapter = next;
  applyMemoryChapter(true);
}

function setMemoryScene(index, { focus = true } = {}) {
  if (!dom.memoryDialog) return;
  const scenes = Array.from(dom.memoryDialog.querySelectorAll('[data-memory-scene]'));
  if (!scenes.length) return;
  const next = clamp(Number(index) || 0, 0, scenes.length - 1);
  memoryScene = next;
  scenes.forEach((scene, sceneIndex) => {
    const active = sceneIndex === next;
    scene.classList.toggle('is-active', active);
    scene.setAttribute('aria-hidden', String(!active));
    if ('inert' in scene) scene.inert = !active;
  });
  if (next === 3) applyMemoryChapter(false);
  const total = scenes.length;
  if (dom.memorySceneCount) dom.memorySceneCount.textContent = `${next + 1} / ${total}`;
  if (dom.memoryProgress) {
    Array.from(dom.memoryProgress.children).forEach((segment, segmentIndex) => {
      segment.classList.toggle('is-active', segmentIndex === next);
      segment.classList.toggle('is-done', segmentIndex < next);
    });
  }
  if (dom.memoryDots) {
    Array.from(dom.memoryDots.children).forEach((dot, dotIndex) => {
      const active = dotIndex === next;
      dot.classList.toggle('is-active', active);
      dot.classList.toggle('is-done', dotIndex < next);
      dot.setAttribute('aria-current', active ? 'step' : 'false');
      dot.tabIndex = active ? 0 : -1;
    });
  }
  if (dom.memoryBackBtn) dom.memoryBackBtn.disabled = next === 0;
  if (dom.memoryNextBtn) dom.memoryNextBtn.textContent = next === total - 1 ? 'Close' : 'Next';
  if (focus) {
    const heading = scenes[next].querySelector('h2, h3');
    if (heading) {
      if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
      window.setTimeout(() => heading.focus({ preventScroll: true }), 60);
    }
  }
}

function stepMemoryScene(delta) {
  if (!dom.memoryDialog || !dom.memoryDialog.open) return;
  const total = dom.memoryDialog.querySelectorAll('[data-memory-scene]').length;
  if (!total) return;
  if (delta > 0 && memoryScene >= total - 1) {
    closeDialog(dom.memoryDialog);
    return;
  }
  setMemoryScene(memoryScene + delta);
}

function renderMemoryRecap() {
  const data = buildMemoryData();
  if (!dom.memoryHero) return;
  if (dom.memorySubtitle) {
    const preview = memoryTestQuery() === 'preview';
    dom.memorySubtitle.textContent = memoryTestMode()
      ? (preview
        ? 'Admin test preview for this participant · shown today before the event ends.'
        : 'Admin test preview · this is how your 25-day memory book will look when the event ends.')
      : 'A quiet look back at the season, the doors you opened, and the light you carried.';
  }

  const hero = document.createDocumentFragment();
  const heroCard = el('div', 'memory-hero-card');
  heroCard.append(
    el('span', 'memory-hero-kicker', 'December 1 – 25 · Advent 26'),
    el('h3', 'memory-hero-name', `A season to remember, ${data.name}.`),
    el('strong', 'memory-hero-count', `${data.daysRead} of ${PLAN.length} days`),
    el('p', 'memory-hero-line', memoryFeelingLine(data.daysRead))
  );
  hero.append(heroCard);
  if (data.milestones.length) {
    const badgeRow = el('div', 'memory-badge-row');
    data.milestones.forEach((milestone) => {
      badgeRow.append(el('span', 'memory-badge', `★ ${milestone.label}`));
    });
    hero.append(badgeRow);
  }
  dom.memoryHero.replaceChildren(hero);

  if (dom.memoryStats) {
    const tiles = [
      ['Days opened', `${data.daysRead} / ${PLAN.length}`],
      ['Longest streak', `${data.stats.longestStreak} days`],
      ['Final streak', `${data.stats.currentStreak} days`],
      ['Total points', String(data.stats.points)],
      ['Extra readings', String(data.extraTotal)],
      ['Quiz points', String(data.quizTotal)]
    ];
    const fragment = document.createDocumentFragment();
    tiles.forEach(([label, value], index) => {
      const tile = el('div', 'memory-stat');
      tile.style.setProperty('--i', String(index));
      tile.append(el('strong', '', value), el('span', '', label));
      fragment.append(tile);
    });
    dom.memoryStats.replaceChildren(fragment);
  }

  if (dom.memoryDoorsNote) {
    dom.memoryDoorsNote.textContent = `${data.daysRead} of ${PLAN.length} doors opened`;
  }

  if (dom.memoryMosaic) {
    const fragment = document.createDocumentFragment();
    data.days.forEach((day) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `memory-door${day.read ? ' is-read' : ''}`;
      button.dataset.memoryDay = String(day.day);
      button.style.setProperty('--i', String(day.day - 1));
      button.setAttribute(
        'aria-label',
        `Day ${day.day}, ${day.theme}${day.read ? ', opened' : ', not opened'}. Read again.`
      );
      button.append(
        el('span', 'memory-door-num', String(day.day)),
        el('span', 'memory-door-mark', day.read ? '★' : '·')
      );
      fragment.append(button);
    });
    dom.memoryMosaic.replaceChildren(fragment);
  }

  if (dom.memoryTimeline) {
    const fragment = document.createDocumentFragment();
    data.days.forEach((day) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `memory-day-row${day.read ? ' is-read' : ''}`;
      button.dataset.memoryDay = String(day.day);
      button.style.setProperty('--i', String((day.day - 1) % MEMORY_CHAPTER_SIZE));
      const num = el('span', 'memory-day-num', String(day.day));
      const copy = el('span', 'memory-day-copy');
      copy.append(
        el('strong', 'memory-day-title', `${day.theme} · ${day.title}`),
        el('span', 'memory-day-meta', day.ref)
      );
      if (day.read) {
        const bits = [];
        if (day.extraReads) bits.push(`${day.extraReads} extra`);
        if (day.quizPoints) bits.push(`quiz +${day.quizPoints}`);
        if (day.counterDone) bits.push('counter done');
        if (bits.length) copy.append(el('span', 'memory-day-tags', bits.join(' · ')));
      }
      const mark = el('span', 'memory-day-mark', day.read ? '★' : '');
      button.append(num, copy, mark);
      fragment.append(button);
    });
    dom.memoryTimeline.replaceChildren(fragment);
  }

  if (dom.memoryExperience) dom.memoryExperience.value = data.experience;
  updateMemoryCharCount();
  updateMemorySavedNote(data.experience.trim() ? 'Saved on this device ✓' : 'Saved on this device');
  renderMemoryCinemaChrome();
  applyMemoryChapter(false);
}

function openMemoryRecap() {
  if ((state.phase !== 'after' && !memoryTestMode()) || !dom.memoryDialog) return;
  if (dom.memoryDialog.open) return;
  if (!memoryTestMode()) store.saveReview(memoryProfileKey(), { seen: true });
  memoryScene = 0;
  memoryChapter = 0;
  renderMemoryRecap();
  if (dom.memoryShareNote) dom.memoryShareNote.textContent = '';
  openDialog(dom.memoryDialog);
  setMemoryScene(0, { focus: false });
  window.setTimeout(() => dom.memoryTitle?.focus(), 80);
}

function maybeAutoOpenMemory() {
  if (state.phase !== 'after' || !state.profile || !dom.memoryDialog) return;
  const review = store.loadReview(memoryProfileKey());
  if (review.seen) return;
  window.setTimeout(() => {
    if (state.phase === 'after' && state.entered && !dom.memoryDialog.open) openMemoryRecap();
  }, 460);
}

function openMemoryDay(day) {
  const dayNumber = Number(day);
  if (!Number.isFinite(dayNumber)) return;
  if (memoryTestMode()) {
    showToast('Memory test preview · open the normal student app to revisit readings.');
    return;
  }
  closeDialog(dom.memoryDialog);
  state.selectedDay = clamp(dayNumber, 1, PLAN.length);
  switchView('today');
  renderToday();
  window.setTimeout(() => scrollToReadingStart({ smooth: true }), 220);
}

function memoryShareText(data) {
  const lines = [
    `My Advent 26 — ${data.daysRead} of ${PLAN.length} days`,
    `${data.stats.longestStreak}-day longest streak · ${data.stats.points} points · ${data.extraTotal} extra reading${data.extraTotal === 1 ? '' : 's'}`,
    data.milestones.length ? `Milestones: ${data.milestones.map((m) => m.label).join(' · ')}` : '',
    data.experience.trim() ? `“${data.experience.trim().slice(0, 500)}”` : '',
    'Jesus Youth · Pazhassi Raja College'
  ];
  return lines.filter(Boolean).join('\n');
}

function roundCanvasRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function fillCanvasPanel(ctx, x, y, width, height, radius, fill, stroke) {
  roundCanvasRect(ctx, x, y, width, height, radius);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawWrappedCanvasText(ctx, text, x, startY, maxWidth, lineHeight, maxLines, align = 'center') {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return startY;
  const words = clean.split(' ');
  const lines = [];
  let current = '';
  let truncated = false;
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
      continue;
    }
    if (lines.length === maxLines - 1) {
      truncated = true;
      break;
    }
    lines.push(current);
    current = word;
  }
  if (!truncated && current) lines.push(current);
  if (truncated && current) {
    let last = `${current}`;
    while (last.length && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    lines.push(`${last}…`);
  }
  ctx.textAlign = align;
  let y = startY;
  lines.slice(0, maxLines).forEach((line) => {
    ctx.fillText(line, x, y);
    y += lineHeight;
  });
  return y;
}

function makeMemoryCardCanvas(data) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const bg = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  bg.addColorStop(0, '#0B2E1D');
  bg.addColorStop(0.55, '#12472B');
  bg.addColorStop(1, '#071B11');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(244, 193, 82, 0.08)';
  ctx.beginPath();
  ctx.arc(930, 120, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(90, 1210, 250, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(244, 193, 82, 0.55)';
  ctx.lineWidth = 4;
  roundCanvasRect(ctx, 34, 34, canvas.width - 68, canvas.height - 68, 38);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F4C152';
  ctx.font = '700 26px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('ADVENT 26 · MEMORY BOOK', 540, 112);

  ctx.fillStyle = '#FFF8E8';
  ctx.font = '700 80px Georgia, serif';
  ctx.fillText('My 25 Days', 540, 208);

  ctx.fillStyle = '#E8D5A4';
  ctx.font = '600 34px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(data.name, 540, 262);

  fillCanvasPanel(ctx, 84, 318, 912, 214, 34, 'rgba(255,255,255,0.075)', 'rgba(244,193,82,0.42)');
  ctx.fillStyle = '#F4C152';
  ctx.font = '700 82px Georgia, serif';
  ctx.fillText(`${data.daysRead} of ${PLAN.length} days`, 540, 422);
  ctx.fillStyle = '#DDEBE2';
  ctx.font = '400 27px system-ui, -apple-system, Segoe UI, sans-serif';
  drawWrappedCanvasText(ctx, memoryFeelingLine(data.daysRead), 540, 472, 780, 34, 2);

  const statItems = [
    ['Longest streak', `${data.stats.longestStreak} days`],
    ['Total points', String(data.stats.points)],
    ['Extra readings', String(data.extraTotal)]
  ];
  statItems.forEach(([label, value], index) => {
    const x = 84 + index * 312;
    fillCanvasPanel(ctx, x, 570, 288, 138, 26, 'rgba(255,255,255,0.06)', 'rgba(244,193,82,0.24)');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F4C152';
    ctx.font = '700 40px Georgia, serif';
    ctx.fillText(value, x + 144, 640);
    ctx.fillStyle = '#C9DCCF';
    ctx.font = '600 20px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(label, x + 144, 680);
  });

  fillCanvasPanel(ctx, 84, 744, 912, 78, 24, 'rgba(255,255,255,0.05)', 'rgba(244,193,82,0.18)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#E8D5A4';
  ctx.font = '600 24px system-ui, -apple-system, Segoe UI, sans-serif';
  const milestoneLabel = data.milestones.length
    ? `★ ${data.milestones.map((milestone) => milestone.label).join(' · ')}`
    : 'Every opened door was a small light.';
  drawWrappedCanvasText(ctx, milestoneLabel, 540, 792, 820, 30, 1);

  fillCanvasPanel(ctx, 84, 858, 912, 296, 30, 'rgba(255,255,255,0.065)', 'rgba(244,193,82,0.3)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F4C152';
  ctx.font = '700 21px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('A MEMORY I WILL KEEP', 540, 904);
  const experience = data.experience.trim();
  ctx.fillStyle = experience ? '#FFF7E6' : '#C9DCCF';
  ctx.font = 'italic 400 33px Georgia, serif';
  const quote = experience || 'These 25 days were a season to remember.';
  drawWrappedCanvasText(ctx, `“${quote}”`, 540, 964, 790, 43, 4);
  if (experience) {
    ctx.fillStyle = '#E8D5A4';
    ctx.font = '600 23px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(`— ${data.name}`, 540, 1118);
  }

  ctx.strokeStyle = 'rgba(244,193,82,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(180, 1212);
  ctx.lineTo(900, 1212);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F4C152';
  ctx.font = '700 22px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('JESUS YOUTH · PAZHASSI RAJA COLLEGE', 540, 1255);
  ctx.fillStyle = '#AFC7B8';
  ctx.font = '400 20px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('Advent 26 · December 1 – 25', 540, 1291);

  return canvas;
}

function memoryCardBlob(data) {
  return new Promise((resolve, reject) => {
    const canvas = makeMemoryCardCanvas(data);
    try {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not draw memory card'));
      }, 'image/png');
    } catch (err) {
      reject(err);
    }
  });
}

async function downloadMemoryCard() {
  try {
    const data = buildMemoryData();
    const blob = await memoryCardBlob(data);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `advent-26-memory-${dayKey()}.png`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    if (dom.memoryShareNote) dom.memoryShareNote.textContent = 'Memory card downloaded as a PNG.';
    showToast('Memory card downloaded.');
  } catch (err) {
    console.warn(err);
    showToast('Could not create the memory card.');
  }
}

async function shareMemory() {
  const data = buildMemoryData();
  const text = memoryShareText(data);
  const button = dom.memoryShareBtn;
  if (button) setBusy(button, true, 'Preparing…');
  try {
    let shared = false;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        const blob = await memoryCardBlob(data);
        const file = new File([blob], `advent-26-memory-${dayKey()}.png`, { type: 'image/png' });
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'My Advent 26 memory',
            text,
            files: [file]
          });
        } else {
          await navigator.share({ title: 'My Advent 26 memory', text });
        }
        shared = true;
        if (dom.memoryShareNote) dom.memoryShareNote.textContent = 'Memory shared.';
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        console.warn('Native share unavailable', err);
      }
    }
    if (!shared) {
      const copied = await store.copyText(text);
      if (dom.memoryShareNote) {
        dom.memoryShareNote.textContent = copied
          ? 'Memory caption copied — paste it anywhere, or download the card to share the image.'
          : 'Could not copy automatically. Try “Download card” to save the image.';
      }
      showToast(copied ? 'Memory caption copied.' : 'Could not copy the caption.');
    }
  } finally {
    if (button) setBusy(button, false);
  }
}

/* ── Leaderboard ───────────────────────────────────────────── */

async function loadBoard(force) {
  if (!state.backend) return;
  const fresh = state.cache && Date.now() - state.cache.at < EVENT.boardCacheMs;
  if (!force && fresh) {
    renderBoard();
    return;
  }
  if (state.loadingBoard) return;
  state.loadingBoard = true;
  renderBoard();
  try {
    const readers = await state.backend.listReaders();
    state.cache = { at: Date.now(), readers };
    store.saveCache(state.cache);
  } catch (err) {
    console.warn(err);
    if (!state.cache) showToast('Could not load the board. Check your connection.');
  } finally {
    state.loadingBoard = false;
    renderBoard();
  }
}

function exportBoardCsv() {
  if (!state.cache) {
    showToast('Load the board first.');
    return;
  }
  const rows = [['rank', 'roll', 'department', 'year', 'program', 'current_streak', 'longest_streak', 'days_read', 'points']];
  const readers = [...state.cache.readers].sort((a, b) =>
    (Number(b.currentStreak) || 0) - (Number(a.currentStreak) || 0) ||
    (Number(b.points) || 0) - (Number(a.points) || 0)
  );
  readers.forEach((reader, index) => {
    rows.push([
      index + 1,
      reader.roll,
      reader.dept,
      reader.year,
      reader.program,
      reader.currentStreak || 0,
      reader.longestStreak || 0,
      reader.totalDays || 0,
      reader.points || 0
    ]);
  });
  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  store.download(`christmas-2026-leaderboard-${dayKey()}.csv`, csv, 'text/csv');
  showToast('Leaderboard CSV downloaded.');
}

/* ── Settings, backup, recovery ────────────────────────────── */

function openSettings() {
  renderProfile();
  openDialog(dom.settingsDialog);
}

function exportBackup() {
  if (!state.profile) {
    showToast('There is nothing to back up yet.');
    return;
  }
  const text = store.exportBackup(state);
  store.download(`christmas-2026-backup-${dayKey()}.json`, text);
  showToast('Backup downloaded.');
}

async function importBackup(file) {
  try {
    const data = await store.importBackup(file);
    state.reads = mergeReads(state.reads, data.reads);
    state.milestones = uniqueNumbers([...state.milestones, ...data.milestones]);
    if (data.reviews) store.mergeReviews(data.reviews);
    recompute();
    persist();
    await pushLocal();
    renderAll();
    showToast('Backup imported.');
  } catch (err) {
    showToast('That file is not a Christmas 2026 backup.');
  }
}

function showRecovery() {
  if (!state.profile) return;
  const mismatch = state.recoveryReason === 'phone';
  if (dom.recoveryTitle) {
    dom.recoveryTitle.textContent = mismatch ? 'Those details do not match' : 'We could not open your entry';
  }
  if (dom.recoveryText) {
    dom.recoveryText.textContent = mismatch
      ? (isStaff(state.profile)
        ? 'This staff entry is registered with a different phone number. Start over and enter the same phone number you used the first time.'
        : `“${state.profile.roll}” is registered with different details. Start over and enter the same phone number, department, and year you used the first time.`)
      : 'Your readings are safe on this device. Check your connection and try again.';
  }
  dom.recoveryRoll.textContent = isStaff(state.profile)
    ? (roleLabel(state.profile.role) || 'Staff')
    : state.profile.roll;
  if (dom.recoveryPhone) dom.recoveryPhone.textContent = maskPhone(state.profile.phone);
  openDialog(dom.recoveryDialog);
}

async function retryRecovery() {
  closeDialog(dom.recoveryDialog);
  const ok = await hydrate();
  if (ok) {
    enterApp();
    showToast('Welcome back. Your streak and points are restored.');
  } else {
    showRecovery();
  }
}

function resetThisDevice() {
  if (!window.confirm('Remove this device’s profile, streak, and cache? Export a backup first if you need it.')) return;
  store.clearData();
  store.clearDemo();
  if (state.backend) state.backend.signOut();
  window.location.reload();
}

async function leaveDevice() {
  if (!window.confirm('Remove this student from this device? Streak and points are kept in Firebase if you are online, but local copies will be deleted. Export a backup first if you need it.')) return;
  await safe(() => state.backend && state.backend.signOut());
  store.clearData();
  window.location.reload();
}

/* ── Clock and lifecycle ───────────────────────────────────── */

/* Refresh the public presence stamp while the app is open. The admin portal
   shows a Live badge for readers seen within EVENT.presence.liveWindowMs. */
function beatPresence() {
  if (!state.backend || !state.profile) return;
  if (typeof state.backend.heartbeat !== 'function') return;
  state.backend.heartbeat(readerKey(state.profile));
}

function startPresence() {
  window.clearInterval(presenceTimer);
  const ms = Number(EVENT.presence && EVENT.presence.heartbeatMs) || 60000;
  presenceTimer = window.setInterval(() => {
    if (document.hidden) return;
    beatPresence();
  }, ms);
}

function startClock() {
  window.clearInterval(clockTimer);
  clockTimer = window.setInterval(() => {
    const today = dayKey();
    if (today !== state.today) {
      state.today = today;
      state.phase = eventPhase(today, EVENT.start, EVENT.end);
      state.selectedDay = state.phase === 'before' ? 1 : state.phase === 'after' ? PLAN.length : clamp(todayIndex(today, EVENT.start, EVENT.end), 1, PLAN.length);
      recompute();
      persist();
      renderAll();
      if (state.profile) syncReader();
    }
    updateSyncNotes();
    void checkLocalReminders();
  }, 30000);
}

/* ── Events ────────────────────────────────────────────────── */

const BIBLE_LANG_KEY = 'xmas2026.bibleLang.v1';

function getBibleLang() {
  try {
    return localStorage.getItem(BIBLE_LANG_KEY) === 'ml' ? 'ml' : 'en';
  } catch (err) {
    return 'en';
  }
}

function setBibleLang(lang) {
  const next = lang === 'ml' ? 'ml' : 'en';
  try {
    localStorage.setItem(BIBLE_LANG_KEY, next);
  } catch (err) {
    /* ignore */
  }
  renderDaily();
  renderReading();
  renderAnnouncementBanner();
  renderNotificationsUI();
  syncNotificationSubscription();
}

function bindEvents() {
  if (dom.openBtn) dom.openBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    openApp();
    if (state.phase === 'after') window.setTimeout(() => openMemoryRecap(), 420);
  });
  if (dom.coverPreviewBtn) dom.coverPreviewBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    openApp();
  });
  if (dom.coverRegBtn) dom.coverRegBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    if (state.profile) {
      openApp();
    } else {
      enterApp();
      showOnboarding();
    }
  });
  // Splash screen stays until user clicks one of the 2 action buttons

  if (dom.bibleLangSwitch) {
    dom.bibleLangSwitch.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-bible-lang]');
      if (!btn) return;
      setBibleLang(btn.dataset.bibleLang);
    });
  }

  document.querySelectorAll('[data-view]').forEach((button) => {
    button.addEventListener('click', () => {
      const view = button.dataset.view;
      if (!view) return;
      if (state.entered && view === state.view) {
        haptic(5);
        scrollToTop({ smooth: true });
        return;
      }
      switchView(view);
    });
  });

  if (dom.themeBtn) dom.themeBtn.addEventListener('click', () => {
    const current = document.documentElement.dataset.theme;
    applyTheme(current === 'candle' ? 'day' : 'candle');
  });

  if (dom.coverThemeBtn) dom.coverThemeBtn.addEventListener('click', () => {
    const current = document.documentElement.dataset.theme;
    applyTheme(current === 'candle' ? 'day' : 'candle');
  });

  if (dom.helpBtn) dom.helpBtn.addEventListener('click', startTour);

  if (dom.openReadingBtn) {
    dom.openReadingBtn.addEventListener('click', () => {
      scrollToReadingStart({ smooth: true });
    });
  }
  if (dom.quickExtraBtn) {
    dom.quickExtraBtn.addEventListener('click', () => openExtraDialog());
  }
  if (dom.quickStreakBtn) {
    dom.quickStreakBtn.addEventListener('click', () => switchView('journey'));
  }
  if (dom.quickBoardBtn) {
    dom.quickBoardBtn.addEventListener('click', () => switchView('together'));
  }
  if (dom.centerActionBtn) {
    dom.centerActionBtn.addEventListener('click', () => openExtraDialog());
  }
  if (dom.navProfileBtn) {
    dom.navProfileBtn.addEventListener('click', () => {
      if (!state.profile) {
        showOnboarding();
      } else {
        openSettings();
      }
    });
  }

  if (dom.settingsBtn) dom.settingsBtn.addEventListener('click', openSettings);
  if (dom.accountBtn) {
    dom.accountBtn.addEventListener('click', () => {
      if (!state.profile) {
        showOnboarding();
      } else {
        openSettings();
      }
    });
  }
  if (dom.todayProgressRing) {
    dom.todayProgressRing.addEventListener('click', (event) => {
      event.stopPropagation();
      const { percent, readDone, quizDone, counterDone } = todayCompletionState();
      if (state.view !== 'today') switchView('today');
      if (state.phase === 'during') selectDay(currentTodayIndex());
      if (percent >= 100) {
        showToast('Today: 100% · Reading, quiz & counter activity all done!');
      } else if (readDone && quizDone && !counterDone) {
        showToast(`Today: ${percent}% · Complete the counter activity to reach 100%`);
      } else if (readDone && !quizDone) {
        showToast(`Today: ${percent}% · Take the quiz and complete the counter activity`);
      } else {
        showToast(`Today: ${percent}% · Read today’s passage to get started`);
      }
      if (dom.readingCard && typeof dom.readingCard.scrollIntoView === 'function') {
        dom.readingCard.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      }
    });
  }
  if (dom.headerGreetingBar) {
    dom.headerGreetingBar.addEventListener('click', (event) => {
      if (event.target.closest('#accountBtn, #todayProgressRing')) return;
      if (!state.profile) showOnboarding();
      else openSettings();
    });
    dom.headerGreetingBar.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (!state.profile) showOnboarding();
        else openSettings();
      }
    });
  }
  if (dom.registerBtn) dom.registerBtn.addEventListener('click', showOnboarding);
  if (dom.guestBannerBtn) dom.guestBannerBtn.addEventListener('click', showOnboarding);
  if (dom.guestInlineRegisterBtn) dom.guestInlineRegisterBtn.addEventListener('click', showOnboarding);
  if (dom.closeOnboarding) dom.closeOnboarding.addEventListener('click', () => closeDialog(dom.onboarding));
  if (dom.cancelOnboarding) dom.cancelOnboarding.addEventListener('click', () => closeDialog(dom.onboarding));
  if (dom.onboarding) dom.onboarding.addEventListener('click', (event) => {
    if (event.target === dom.onboarding) closeDialog(dom.onboarding);
  });
  if (dom.onboarding) dom.onboarding.addEventListener('close', resetOnboardingStatus);
  if (dom.closeSettings) dom.closeSettings.addEventListener('click', () => closeDialog(dom.settingsDialog));
  if (dom.replayTourBtn) dom.replayTourBtn.addEventListener('click', () => {
    closeDialog(dom.settingsDialog);
    window.setTimeout(startTour, 140);
  });
  if (dom.settingsDialog) dom.settingsDialog.addEventListener('click', (event) => {
    if (event.target === dom.settingsDialog) closeDialog(dom.settingsDialog);
  });

  if (dom.openMemoryBtn) dom.openMemoryBtn.addEventListener('click', () => openMemoryRecap());
  if (dom.journeyMemoryBtn) dom.journeyMemoryBtn.addEventListener('click', () => openMemoryRecap());
  if (dom.memoryCloseX) dom.memoryCloseX.addEventListener('click', () => closeDialog(dom.memoryDialog));
  if (dom.memoryClose) dom.memoryClose.addEventListener('click', () => closeDialog(dom.memoryDialog));
  if (dom.memoryDialog) dom.memoryDialog.addEventListener('click', (event) => {
    if (event.target === dom.memoryDialog) closeDialog(dom.memoryDialog);
  });
  if (dom.memoryExperience) {
    dom.memoryExperience.addEventListener('input', () => {
      store.saveReview(memoryProfileKey(), { experience: dom.memoryExperience.value });
      updateMemoryCharCount();
      updateMemorySavedNote('Saved on this device ✓');
      window.clearTimeout(memorySavedTimer);
      memorySavedTimer = window.setTimeout(() => updateMemorySavedNote('Saved on this device ✓'), 500);
    });
  }
  if (dom.memoryMosaic) {
    dom.memoryMosaic.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-memory-day]');
      if (button) openMemoryDay(button.dataset.memoryDay);
    });
  }
  if (dom.memoryTimeline) {
    dom.memoryTimeline.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-memory-day]');
      if (button) openMemoryDay(button.dataset.memoryDay);
    });
  }
  if (dom.memoryDownloadBtn) dom.memoryDownloadBtn.addEventListener('click', downloadMemoryCard);
  if (dom.memoryShareBtn) dom.memoryShareBtn.addEventListener('click', shareMemory);
  if (dom.memoryBackBtn) dom.memoryBackBtn.addEventListener('click', () => stepMemoryScene(-1));
  if (dom.memoryNextBtn) dom.memoryNextBtn.addEventListener('click', () => stepMemoryScene(1));
  if (dom.memoryChapterPrev) dom.memoryChapterPrev.addEventListener('click', () => changeMemoryChapter(-1));
  if (dom.memoryChapterNext) dom.memoryChapterNext.addEventListener('click', () => changeMemoryChapter(1));
  if (dom.memoryDots) {
    dom.memoryDots.addEventListener('click', (event) => {
      const dot = event.target.closest('button[data-memory-goto]');
      if (dot) setMemoryScene(Number(dot.dataset.memoryGoto));
    });
  }
  if (dom.memoryDialog) {
    dom.memoryDialog.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target;
      if (target instanceof Element && target.closest('textarea, input, select')) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (memoryScene < MEMORY_SCENE_TITLES.length - 1) setMemoryScene(memoryScene + 1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        if (memoryScene > 0) setMemoryScene(memoryScene - 1);
      }
    });
  }
  if (dom.memoryStage) {
    dom.memoryStage.addEventListener('touchstart', (event) => {
      if (event.touches.length !== 1) {
        memoryTouch = null;
        return;
      }
      if (event.target instanceof Element && event.target.closest('textarea, input, select, button, a')) {
        memoryTouch = null;
        return;
      }
      const touch = event.touches[0];
      memoryTouch = { x: touch.clientX, y: touch.clientY };
    }, { passive: true });
    dom.memoryStage.addEventListener('touchend', (event) => {
      if (!memoryTouch || !event.changedTouches.length) {
        memoryTouch = null;
        return;
      }
      const touch = event.changedTouches[0];
      const dx = touch.clientX - memoryTouch.x;
      const dy = touch.clientY - memoryTouch.y;
      memoryTouch = null;
      if (Math.abs(dx) < 46 || Math.abs(dx) < Math.abs(dy) * 1.35) return;
      if (dx < 0 && memoryScene < MEMORY_SCENE_TITLES.length - 1) setMemoryScene(memoryScene + 1);
      else if (dx > 0 && memoryScene > 0) setMemoryScene(memoryScene - 1);
    }, { passive: true });
  }

  document.querySelectorAll('[data-theme-choice]').forEach((button) => {
    button.addEventListener('click', () => applyTheme(button.dataset.themeChoice));
  });
  if (dom.fontRange) dom.fontRange.addEventListener('input', () => applyFont(dom.fontRange.value));

  if (dom.announcementDismissBtn) {
    dom.announcementDismissBtn.addEventListener('click', () => {
      const id = dom.announcementBanner?.dataset.announcementId || '';
      if (id) state.notify = saveNotifyPrefs({ ...state.notify, lastSeenAnnouncementId: id });
      renderAnnouncementBanner();
    });
  }
  if (dom.notifyPromptEnableBtn) {
    dom.notifyPromptEnableBtn.addEventListener('click', () => {
      void enableNotificationsFlow();
    });
  }
  if (dom.notifyPromptDismissBtn) {
    dom.notifyPromptDismissBtn.addEventListener('click', () => {
      state.notify = saveNotifyPrefs({ ...state.notify, promptDismissed: true });
      renderNotificationsUI();
    });
  }
  if (dom.notifyToggle) {
    dom.notifyToggle.addEventListener('change', async () => {
      if (dom.notifyToggle.checked) {
        const ok = await enableNotificationsFlow();
        if (!ok) dom.notifyToggle.checked = false;
      } else {
        state.notify = saveNotifyPrefs({ ...state.notify, enabled: false });
        renderNotificationsUI();
        await syncNotificationSubscription();
        showToast('Daily reminders turned off.');
      }
    });
  }
  if (dom.notifyHour) {
    dom.notifyHour.addEventListener('change', async () => {
      const hour = Number(dom.notifyHour.value);
      state.notify = saveNotifyPrefs({ ...state.notify, reminderHour: hour });
      renderNotificationsUI();
      await syncNotificationSubscription();
      showToast(`Reminder time set to ${formatReminderHour(hour)} IST.`);
    });
  }
  [
    [dom.notifyStreakToggle, 'streakSaver'],
    [dom.notifyTaskToggle, 'taskNudge'],
    [dom.notifyAnnounceToggle, 'announcements']
  ].forEach(([node, key]) => {
    if (!node) return;
    node.addEventListener('change', async () => {
      state.notify = saveNotifyPrefs({ ...state.notify, [key]: Boolean(node.checked) });
      renderNotificationsUI();
      await syncNotificationSubscription();
    });
  });
  if (dom.notifyTestBtn) {
    dom.notifyTestBtn.addEventListener('click', async () => {
      const setup = await requestNotificationSetup();
      if (!setup.ok) {
        showToast(setup.message || 'Could not send test alert.');
        return;
      }
      const msg = buildNotificationMessage('test', {
        day: currentTodayIndex(),
        lang: getBibleLang(),
        streak: Number(state.stats?.currentStreak) || 0
      });
      const shown = await showLocalNotification(msg);
      showToast(shown ? 'Test notification sent!' : `${msg.title} · ${msg.body}`);
    });
  }
  if (dom.notifyIcsBtn) {
    dom.notifyIcsBtn.addEventListener('click', () => {
      downloadCalendarReminder(state.notify.reminderHour, getBibleLang());
      showToast('Calendar reminder (.ics) downloaded — open it to add the 25-day alarm.');
    });
  }

  if (dom.exportBtn) dom.exportBtn.addEventListener('click', exportBackup);
  if (dom.importBtn) dom.importBtn.addEventListener('click', () => dom.importFile.click());
  if (dom.importFile) dom.importFile.addEventListener('change', async () => {
    const file = dom.importFile.files && dom.importFile.files[0];
    dom.importFile.value = '';
    if (file) await importBackup(file);
  });
  if (dom.printBtn) dom.printBtn.addEventListener('click', () => window.print());
  if (dom.leaveDevice) dom.leaveDevice.addEventListener('click', leaveDevice);

  if (dom.obTabRegister) dom.obTabRegister.addEventListener('click', () => {
    if (!onboardingRestore) return;
    setRestoreMode(false);
    window.setTimeout(() => focusField(dom.obName), 50);
  });
  if (dom.obRestoreToggle) dom.obRestoreToggle.addEventListener('click', () => {
    if (onboardingRestore) return;
    setRestoreMode(true);
    window.setTimeout(() => {
      if (onboardingType === 'staff') dom.obPhone?.focus();
      else focusField(dom.obRoll);
    }, 50);
  });
  if (dom.obTypeStudent) dom.obTypeStudent.addEventListener('click', () => setRegisterType('student'));
  if (dom.obTypeStaff) dom.obTypeStaff.addEventListener('click', () => setRegisterType('staff'));
  if (dom.obStaffRole) dom.obStaffRole.addEventListener('change', () => {
    dom.obError.textContent = '';
    syncOnboardingFields();
  });
  if (dom.onboardForm) dom.onboardForm.addEventListener('submit', submitOnboarding);

  if (dom.markReadBtn) dom.markReadBtn.addEventListener('click', openQuiz);
  if (dom.quizForm) dom.quizForm.addEventListener('submit', submitQuiz);
  if (dom.quizQuestions) dom.quizQuestions.addEventListener('change', checkQuizAnswer);
  if (dom.quizPrev) {
    dom.quizPrev.addEventListener('click', () => showQuizQuestion(quizState.currentIndex - 1));
  }
  if (dom.quizNext) {
    dom.quizNext.addEventListener('click', () => showQuizQuestion(quizState.currentIndex + 1));
  }
  if (dom.quizClose) dom.quizClose.addEventListener('click', () => {
    clearTimeout(quizAdvanceTimer);
    quizAdvanceTimer = null;
    quizState = null;
    closeDialog(dom.quizDialog);
  });
  if (dom.quizDialog) dom.quizDialog.addEventListener('close', () => {
    clearTimeout(quizAdvanceTimer);
    quizAdvanceTimer = null;
    quizState = null;
  });
  if (dom.counterActivityBtn) dom.counterActivityBtn.addEventListener('click', toggleCounterActivity);
  if (dom.extraReadBtn) dom.extraReadBtn.addEventListener('click', openExtraDialog);

  if (dom.adventStrip) dom.adventStrip.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-day]');
    if (!button || button.disabled) return;
    state.selectedDay = Number(button.dataset.day);
    renderToday();
  });

  if (dom.journeyGrid) dom.journeyGrid.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-day]');
    if (!button || button.disabled) return;
    state.selectedDay = Number(button.dataset.day);
    switchView('today');
    renderToday();
  });

  if (dom.boardTabs) dom.boardTabs.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-board]');
    if (!button) return;
    state.board = button.dataset.board;
    dom.boardTabs.querySelectorAll('button').forEach((item) => {
      item.setAttribute('aria-pressed', String(item.dataset.board === state.board));
    });
    renderBoard();
  });
  if (dom.refreshBoard) dom.refreshBoard.addEventListener('click', () => loadBoard(true));
  if (dom.exportBoard) dom.exportBoard.addEventListener('click', exportBoardCsv);

  if (dom.extraForm) dom.extraForm.addEventListener('submit', submitExtra);
  if (dom.extraCancel) dom.extraCancel.addEventListener('click', () => closeDialog(dom.extraDialog));
  if (dom.extraBook) dom.extraBook.addEventListener('input', updateExtraPreview);
  if (dom.extraChapter) dom.extraChapter.addEventListener('input', updateExtraPreview);
  if (dom.extraVerse) dom.extraVerse.addEventListener('input', updateExtraPreview);

  if (dom.recoveryRetry) dom.recoveryRetry.addEventListener('click', retryRecovery);
  if (dom.recoveryReset) dom.recoveryReset.addEventListener('click', resetThisDevice);
  if (dom.recoveryClose) dom.recoveryClose.addEventListener('click', () => closeDialog(dom.recoveryDialog));
  if (dom.dayCompleteClose) dom.dayCompleteClose.addEventListener('click', () => {
    cancelDayCompleteAnimations();
    closeDialog(dom.dayCompleteDialog);
  });
  if (dom.dayCompleteDialog) {
    dom.dayCompleteDialog.addEventListener('close', cancelDayCompleteAnimations);
  }
  if (dom.dayCompleteBoardBtn) {
    dom.dayCompleteBoardBtn.addEventListener('click', () => {
      cancelDayCompleteAnimations();
      closeDialog(dom.dayCompleteDialog);
      state.board = 'points';
      if (dom.boardTabs) {
        dom.boardTabs.querySelectorAll('button').forEach((item) => {
          item.setAttribute('aria-pressed', String(item.dataset.board === 'points'));
        });
      }
      switchView('together');
      const revealMe = (attempt = 0) => {
        const row = dom.boardList && dom.boardList.querySelector('.board-row.is-me');
        if (row && typeof row.scrollIntoView === 'function') {
          row.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
          return;
        }
        if (attempt < 5) window.setTimeout(() => revealMe(attempt + 1), 250);
      };
      window.setTimeout(() => revealMe(), 120);
    });
  }

  window.addEventListener('online', () => {
    updateSyncNotes();
    beatPresence();
  });
  window.addEventListener('offline', updateSyncNotes);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      updateSyncNotes();
      beatPresence();
    }
  });

  bindAppShell();
}

/* ── Start ─────────────────────────────────────────────────── */

init();

if (memoryTestMode()) {
  window.setTimeout(() => {
    openApp();
    window.setTimeout(() => openMemoryRecap(), 520);
  }, 1250);
}
