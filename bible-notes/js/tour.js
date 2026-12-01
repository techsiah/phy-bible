/* First-visit spotlight tour.

   The tour is a thin UI layer: it dims the page, highlights one element at a
   time, and shows a short card with Back / Next. Anything app-specific (opening
   the app, switching views, guest vs. member steps) is handled by the `prepare`
   hook supplied from app.js, so this file stays free of app state. */

function guestNow() {
  const banner = document.getElementById('guestBanner');
  return Boolean(banner && !banner.hidden);
}

export const TOUR_STEPS = [
  {
    id: 'welcome',
    kicker: 'A 25-day journey',
    title: 'Welcome to Advent 26',
    body: 'Twenty-five short readings, one for each day from December 1 to 25. Take twenty seconds to see how it works.',
    primary: { label: 'Start the tour', action: 'next' }
  },
  {
    id: 'preview',
    around: 'cover',
    target: '#coverPreviewBtn',
    kicker: 'Day 1 · Hope',
    title: 'Peek before you begin',
    body: 'Each day opens a short passage with a reflection prompt. Look inside without signing up.'
  },
  {
    id: 'open',
    around: 'cover',
    target: '#openBtn',
    kicker: 'Explore freely',
    title: 'All 25 doors',
    body: 'Tap here to step inside. Everything is free to browse — no registration needed.'
  },
  {
    id: 'calendar',
    around: 'app',
    view: 'today',
    target: '#adventStrip',
    kicker: 'Your calendar',
    title: 'One door a day',
    body: 'Each door opens on its date. Finished days keep their glow, and the strip tracks your progress.'
  },
  {
    id: 'reading',
    around: 'app',
    view: 'today',
    target: '#bibleLangSwitch',
    kicker: "Today's reading",
    title: 'Read in English or Malayalam',
    body: 'The passage sits below with a prompt to help you listen. Switch language here at the top of the card.'
  },
  {
    id: 'mark',
    around: 'app',
    view: 'today',
    target: '#markReadBtn',
    kicker: 'Keep the streak',
    title: 'Mark it read',
    body: 'Marking a day read builds your streak and earns points. Extra readings add more.'
  },
  {
    id: 'note',
    around: 'app',
    view: 'today',
    target: '#writeNoteBtn',
    kicker: 'Private margins',
    title: 'Write what speaks to you',
    body: 'Notes stay private to you — they are never shown on the leaderboard.'
  },
  {
    id: 'board',
    around: 'app',
    view: 'together',
    target: '#boardTabs',
    kicker: 'College fellowship',
    title: 'See the leaderboard',
    body: 'Compare streaks and points with everyone taking part. Only public stats appear here.'
  },
  {
    id: 'account',
    around: 'app',
    view: 'today',
    target: () => (guestNow() ? document.getElementById('guestBanner') : document.getElementById('accountBtn')),
    kicker: 'Save your progress',
    title: () => (guestNow() ? 'Register when you are ready' : 'Your account'),
    body: () => (guestNow()
      ? 'Students register with a roll number and phone. Staff register with name and phone — teachers add a department.'
      : 'Tap your avatar to restore on another device, back up your notes, or replay this tour.')
  },
  {
    id: 'finish',
    kicker: "You're all set",
    title: 'Start with today’s door',
    body: 'Come back each day to keep the streak alive. You can replay this tour anytime from Settings.',
    register: true,
    primary: { label: 'Read today', action: 'read' }
  }
];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function isVisible(node) {
  if (!node || !node.isConnected) return false;
  const style = window.getComputedStyle(node);
  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
  const rect = node.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export function createTour({ layer, spot, tip, steps = TOUR_STEPS, prepare, onAction, onEnd, canRegister }) {
  if (!layer || !spot || !tip) return null;

  const refs = {
    kicker: tip.querySelector('[data-tour-kicker]'),
    progress: tip.querySelector('[data-tour-progress]'),
    title: tip.querySelector('[data-tour-title]'),
    body: tip.querySelector('[data-tour-body]'),
    register: tip.querySelector('[data-tour-register]'),
    skip: tip.querySelector('[data-tour-skip]'),
    back: tip.querySelector('[data-tour-back]'),
    next: tip.querySelector('[data-tour-next]')
  };

  let active = false;
  let busy = false;
  let index = -1;
  let token = 0;
  let targetNode = null;
  let previousFocus = null;
  let frame = 0;

  function resolveTarget(step) {
    if (!step.target) return null;
    const node = typeof step.target === 'function'
      ? step.target()
      : document.querySelector(step.target);
    return isVisible(node) ? node : null;
  }

  function paint(step) {
    const value = (field) => (typeof step[field] === 'function' ? step[field]() : step[field]);

    if (refs.kicker) refs.kicker.textContent = value('kicker') || '';
    if (refs.progress) refs.progress.textContent = `${index + 1} of ${steps.length}`;
    if (refs.title) refs.title.textContent = value('title') || '';
    if (refs.body) refs.body.textContent = value('body') || '';

    if (refs.back) refs.back.hidden = index <= 0;

    if (refs.register) {
      const allowed = !canRegister || canRegister();
      refs.register.hidden = !(step.register && allowed);
    }

    if (refs.next) {
      if (step.primary) {
        refs.next.textContent = step.primary.label;
        refs.next.dataset.action = step.primary.action || 'next';
      } else if (index >= steps.length - 1) {
        refs.next.textContent = 'Finish';
        refs.next.dataset.action = 'finish';
      } else {
        refs.next.textContent = 'Next';
        refs.next.dataset.action = 'next';
      }
    }
  }

  function place(target) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;
    const mobile = vw <= 640;

    tip.hidden = false;

    if (!target) {
      layer.classList.add('is-centered');
      spot.hidden = true;
      tip.classList.add('is-centered');
      tip.classList.remove('is-bottom');
      tip.style.left = '';
      tip.style.top = '';
      tip.style.right = '';
      tip.style.bottom = '';
      tip.style.width = '';
      return;
    }

    layer.classList.remove('is-centered');
    spot.hidden = false;
    tip.classList.remove('is-centered');

    const rect = target.getBoundingClientRect();
    const pad = 6;
    spot.style.left = `${rect.left - pad}px`;
    spot.style.top = `${rect.top - pad}px`;
    spot.style.width = `${rect.width + pad * 2}px`;
    spot.style.height = `${rect.height + pad * 2}px`;

    const tipBox = tip.getBoundingClientRect();

    if (mobile) {
      tip.classList.add('is-bottom');
      tip.style.left = `${margin}px`;
      tip.style.right = `${margin}px`;
      tip.style.top = 'auto';
      tip.style.bottom = `calc(env(safe-area-inset-bottom, 0px) + ${margin}px)`;
      tip.style.width = 'auto';
      return;
    }

    tip.classList.remove('is-bottom');
    const below = rect.bottom + 14;
    const above = rect.top - 14 - tipBox.height;
    let top;
    if (below + tipBox.height <= vh - margin) top = below;
    else if (above >= margin) top = above;
    else top = clamp((vh - tipBox.height) / 2, margin, vh - tipBox.height - margin);
    const left = clamp(rect.left + rect.width / 2 - tipBox.width / 2, margin, vw - tipBox.width - margin);

    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
    tip.style.right = 'auto';
    tip.style.bottom = 'auto';
    tip.style.width = '';
  }

  function reposition() {
    if (!active) return;
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      if (active) place(targetNode);
    });
  }

  async function show(startAt, direction) {
    if (!active || busy) return;
    busy = true;
    const mine = ++token;
    let i = startAt;
    let found = false;
    let step = null;

    while (i >= 0 && i < steps.length) {
      const candidate = steps[i];
      const allowed = prepare ? await prepare(candidate) : true;
      if (mine !== token || !active) { busy = false; return; }
      if (allowed !== false) {
        targetNode = resolveTarget(candidate);
        if (!candidate.target || targetNode) {
          index = i;
          step = candidate;
          found = true;
          break;
        }
      }
      i += direction;
    }

    if (!found || !step) {
      busy = false;
      // Nothing earlier to show: stay on the current step.
      if (direction < 0) return;
      end('skip');
      return;
    }

    paint(step);

    if (targetNode) {
      const rect = targetNode.getBoundingClientRect();
      if (rect.top < 72 || rect.bottom > window.innerHeight - 72) {
        targetNode.scrollIntoView({ block: 'center', inline: 'nearest' });
      }
      /* scrollIntoView changes scrollY but the browser fires the scroll event
         asynchronously. App code that reacts to scroll (e.g. collapsing the
         sticky header) therefore runs after place() measures the target, which
         leaves the highlight at a stale position. Dispatch the event now so
         scroll-driven layout changes settle before we measure. */
      window.dispatchEvent(new Event('scroll'));
    }

    place(targetNode);
    busy = false;

    window.requestAnimationFrame(() => {
      if (!active) return;
      place(targetNode);
      window.requestAnimationFrame(() => {
        if (!active) return;
        place(targetNode);
      });
      if (refs.next && !refs.next.hidden) refs.next.focus({ preventScroll: true });
    });
  }

  function next() {
    if (!active) return;
    if (index >= steps.length - 1) { end('finish'); return; }
    show(index + 1, 1);
  }

  function prev() {
    if (!active) return;
    if (index <= 0) return;
    show(index - 1, -1);
  }

  function end(reason = 'skip') {
    if (!active) return;
    active = false;
    busy = false;
    token += 1;
    if (frame) { window.cancelAnimationFrame(frame); frame = 0; }

    layer.hidden = true;
    layer.classList.remove('is-centered');
    spot.hidden = true;
    tip.hidden = true;
    if (refs.register) refs.register.hidden = true;
    tip.classList.remove('is-centered', 'is-bottom');
    tip.style.left = '';
    tip.style.top = '';
    tip.style.right = '';
    tip.style.bottom = '';
    tip.style.width = '';
    document.body.classList.remove('tour-open');

    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', reposition);
    window.removeEventListener('scroll', reposition, true);

    if (previousFocus && typeof previousFocus.focus === 'function') {
      try { previousFocus.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }
    previousFocus = null;
    targetNode = null;

    if (onEnd) onEnd(reason);
  }

  function finishAction() {
    const action = refs.next && refs.next.dataset.action;
    end('finish');
    if (action && action !== 'next' && action !== 'finish' && onAction) onAction(action);
  }

  function trapFocus(event) {
    const items = [refs.skip, refs.register, refs.back, refs.next]
      .filter((node) => node && !node.hidden && !node.disabled);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function onKey(event) {
    if (!active) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      end('skip');
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      next();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      prev();
    } else if (event.key === 'Tab') {
      trapFocus(event);
    }
  }

  if (refs.skip) refs.skip.addEventListener('click', () => end('skip'));
  if (refs.register) refs.register.addEventListener('click', () => {
    end('finish');
    if (onAction) onAction('register');
  });
  if (refs.back) refs.back.addEventListener('click', prev);
  if (refs.next) refs.next.addEventListener('click', () => {
    const action = refs.next.dataset.action;
    if (action === 'next') next();
    else if (action === 'finish') end('finish');
    else finishAction();
  });

  return {
    start() {
      if (active) return;
      active = true;
      busy = false;
      index = -1;
      targetNode = null;
      previousFocus = document.activeElement;
      layer.hidden = false;
      document.body.classList.add('tour-open');
      window.addEventListener('keydown', onKey, true);
      window.addEventListener('resize', reposition);
      window.addEventListener('scroll', reposition, true);
      show(0, 1);
    },
    end,
    next,
    prev,
    isActive() { return active; }
  };
}
