/* Data layer. Firestore only — this build is production-only.

   Firestore layout:
     readers/{roll}            private profile + stats (owner only)
     readers/{roll}/days/{d}   reading history (owner only)
     board/{roll}              public projection for the leaderboard

   A student signs in with their roll number and the phone number they
   registered with. There is no device code: registering that pair on a new
   device transfers the private entry to it automatically, so the same
   student gets the same streak on any device.

   The public projection in `board` means the phone number and private
   history never appear on the leaderboard.
*/
import { EVENT, readerKey } from './config.js';
import { normalizeReads } from './store.js';

export class BackendError extends Error {
  constructor(code, message) {
    super(message || code);
    this.name = 'BackendError';
    this.code = code;
  }
}

function configIsReal() {
  const cfg = window.FIREBASE_CONFIG;
  return Boolean(
    cfg &&
    cfg.apiKey && !String(cfg.apiKey).includes('YOUR_') &&
    cfg.projectId && !String(cfg.projectId).includes('your-project') &&
    cfg.appId && !String(cfg.appId).includes('YOUR_')
  );
}

function loadScript(src) {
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

export async function initBackend() {
  if (!configIsReal()) {
    throw new BackendError(
      'CONFIG_MISSING',
      'Firebase is not configured. Add your production project config to firebase-config.js.'
    );
  }

  try {
    await loadScript('vendor/firebase/firebase-app-compat.js');
    await loadScript('vendor/firebase/firebase-auth-compat.js');
    await loadScript('vendor/firebase/firebase-firestore-compat.js');

    if (!window.firebase.apps.length) {
      window.firebase.initializeApp(window.FIREBASE_CONFIG);
    }
    const auth = window.firebase.auth();
    try {
      await auth.setPersistence(window.firebase.auth.Auth.Persistence.LOCAL);
    } catch (err) { /* ignore */ }
    // If the browser already has a signed-in user (e.g. an admin who signed in
    // with Email/Password), keep that session. Only fall back to anonymous auth
    // when there is no existing user — this is the student-app path.
    let user = auth.currentUser;
    if (!user) {
      const credential = await auth.signInAnonymously();
      user = credential.user;
    }
    const db = window.firebase.firestore();
    try {
      await db.enablePersistence({ synchronizeTabs: true });
    } catch (err) {
      // Multi-tab or a browser without IndexedDB; Firestore still works.
    }
    return createFirestoreBackend(db, user.uid);
  } catch (err) {
    console.error('Firebase could not start.', err);
    const code = err && err.code;
    const hints = {
      'auth/admin-restricted-operation': 'Firebase sign-in is disabled. Enable Anonymous authentication in Firebase Console → Authentication → Sign-in method.',
      'auth/operation-not-allowed': 'Firebase sign-in is disabled. Enable Anonymous authentication in Firebase Console → Authentication → Sign-in method.',
      'auth/configuration-not-found': 'Firebase Authentication is not set up for this project. Enable Anonymous sign-in in the Firebase Console.',
      'auth/invalid-api-key': 'The Firebase API key is invalid. Check firebase-config.js.',
      'auth/unauthorized-domain': 'This domain is not authorised. Add it under Firebase Console → Authentication → Settings → Authorized domains.',
      'auth/network-request-failed': 'Cannot reach Firebase. Check your internet connection and try again.'
    };
    throw new BackendError(
      code || 'CONNECT_FAILED',
      hints[code] || 'Could not connect to the reading server. Check your connection and try again.'
    );
  }
}

/* ── Firestore backend ──────────────────────────────────────── */

function errorCode(err) {
  return String((err && (err.code || err.message)) || '');
}

function isPermissionDenied(err) {
  return /permission|insufficient/i.test(errorCode(err));
}

function isNotFound(err) {
  return /not-found|notfound|no document/i.test(errorCode(err));
}

function isAlreadyExists(err) {
  return /already-exists|alreadyexists/i.test(errorCode(err));
}

function createFirestoreBackend(db, initialUid) {
  let uid = initialUid;
  async function ensureUid() {
    const auth = window.firebase && window.firebase.auth ? window.firebase.auth() : null;
    if (auth) {
      if (auth.currentUser && auth.currentUser.uid) {
        uid = auth.currentUser.uid;
        return uid;
      }
      // Only fall back to anonymous if no user is signed in at all.
      // Never downgrade an Email/Password (admin) session.
      const cred = await auth.signInAnonymously();
      if (cred && cred.user && cred.user.uid) {
        uid = cred.user.uid;
        return uid;
      }
    }
    return uid;
  }
  const readerRef = (idOrProfile) => db.collection('readers').doc(readerKey(idOrProfile));
  const boardRef = (idOrProfile) => db.collection('board').doc(readerKey(idOrProfile));
  const presenceRef = (idOrProfile) => db.collection('presence').doc(readerKey(idOrProfile));
  const pushSubRef = (idOrProfile) => db.collection('pushSubscriptions').doc(readerKey(idOrProfile));

  /* Compare a stored doc against the profile shown in admin. Legacy docs can
     be missing year/program (older key format), so those fields only have to
     match when both sides actually have a value. Roll and, when present,
     department must always match. */
  function sameReaderIdentity(data, hint) {
    if (!data || !hint) return false;
    const norm = (v) => String(v || '').trim().toLowerCase();
    if (!norm(data.roll) || norm(data.roll) !== norm(hint.roll)) return false;
    if (norm(data.dept) && norm(hint.dept) && norm(data.dept) !== norm(hint.dept)) return false;
    if (norm(data.year) && norm(hint.year) && norm(data.year) !== norm(hint.year)) return false;
    if (norm(data.program) && norm(hint.program) && norm(data.program) !== norm(hint.program)) return false;
    return true;
  }

  /* Find legacy or duplicate docs for the same person, so an admin delete
     removes the entry even when the board and reader IDs drifted apart. */
  async function findMatchingIds(collectionName, roll, hint) {
    const ids = [];
    if (!roll) return ids;
    const snap = await db.collection(collectionName)
      .where('roll', '==', roll)
      .get({ source: 'server' });
    snap.forEach((doc) => {
      if (sameReaderIdentity(doc.data(), hint)) ids.push(doc.id);
    });
    return ids;
  }

  /* Deleting a Firestore document does not delete its subcollections. Clear
     private days explicitly, then remove the parent documents. */
  async function deleteSubcollection(docRef, name) {
    const snap = await docRef.collection(name).get({ source: 'server' });
    const refs = [];
    snap.forEach((doc) => refs.push(doc.ref));
    for (let i = 0; i < refs.length; i += 400) {
      const batch = db.batch();
      refs.slice(i, i + 400).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }
  }

  async function deleteReaderEntry(key) {
    const ref = readerRef(key);
    // Day history is cleaned up best-effort so an older rules deployment
    // cannot stop the profile itself from being removed.
    try {
      await deleteSubcollection(ref, 'days');
    } catch (err) {
      console.warn('Could not clear reading history for', key, err);
    }
    await ref.delete();
    await boardRef(key).delete();
    try {
      await presenceRef(key).delete();
    } catch (err) {
      /* Presence cleanup is best-effort. */
    }
    try {
      await pushSubRef(key).delete();
    } catch (err) {
      /* Push subscription cleanup is best-effort. */
    }
  }

  async function verifyReaderEntryGone(key) {
    const ref = readerRef(key);
    const [reader, board] = await Promise.all([
      ref.get({ source: 'server' }),
      boardRef(key).get({ source: 'server' })
    ]);
    return !reader.exists && !board.exists;
  }

  function boardDoc(data) {
    return {
      roll: data.roll,
      name: data.name || '',
      gender: data.gender || '',
      type: data.type || '',
      role: data.role || '',
      dept: data.dept || '',
      year: data.year || '',
      program: data.program || '',
      currentStreak: Number(data.currentStreak) || 0,
      longestStreak: Number(data.longestStreak) || 0,
      totalDays: Number(data.totalDays) || 0,
      points: Number(data.points) || 0,
      updatedAt: Date.now()
    };
  }

  async function writeBoard(idOrProfile, data) {
    try {
      const id = readerKey(idOrProfile);
      const roll = data.roll || (id.includes('|') ? id.split('|')[0] : id);
      const doc = boardDoc({ ...data, roll });
      await boardRef(id).set(doc, { merge: true });
    } catch (err) {
      console.warn('Board sync deferred', err);
    }
  }

  function phoneMismatch() {
    return new BackendError(
      'PHONE_MISMATCH',
      'This roll number is registered with a different phone number.'
    );
  }

  /* Attach this browser to an existing entry when the roll number and the
     registration details all match. The security rules allow the write only
     if the submitted phone, department, and year equal the stored ones, so the
     check happens on the server and a wrong entry cannot be taken over. */
  async function transferReader(roll, phone, dept, year) {
    const activeUid = await ensureUid();
    const now = Date.now();
    const patch = { uid: activeUid, phone: String(phone || ''), updatedAt: now };
    if (dept) patch.dept = String(dept);
    if (year) patch.year = String(year);
    try {
      await readerRef(roll).update(patch);
    } catch (err) {
      if (isNotFound(err)) {
        throw new BackendError('NOT_FOUND', 'No entry was found for that roll number.');
      }
      if (isPermissionDenied(err)) throw phoneMismatch();
      throw err;
    }
    const snap = await readerRef(roll).get();
    if (!snap.exists) {
      throw new BackendError('NOT_FOUND', 'No entry was found for that roll number.');
    }
    return snap.data();
  }

  /* A public board row can outlive its private reader document (for example
     after a partial cleanup). If the row has no history yet, recreate the
     private record from the public projection so the student can still get in.
     Rows with history need an organizer to repair them first. */
  async function recoverBoardOnlyReader(id, form) {
    let board;
    try {
      const snap = await boardRef(id).get({ source: 'server' });
      if (!snap.exists) return null;
      board = snap.data();
    } catch (err) {
      return null;
    }

    const same = (a, b) => String(a || '').trim() === String(b || '').trim();
    if (!same(board.roll, form.roll)
      || !same(board.dept, form.dept)
      || !same(board.year, form.year)
      || !same(board.program, form.program)) {
      return null;
    }

    // If the private record exists, this was a real credential mismatch.
    // A missing record is readable under the rules; an existing one is not.
    try {
      const existing = await readerRef(id).get();
      if (existing.exists) return null;
    } catch (err) {
      if (isPermissionDenied(err)) return null;
      throw err;
    }

    if ((Number(board.totalDays) || 0) > 0 || (Number(board.points) || 0) > 0) {
      throw new BackendError(
        'ORPHANED',
        'This entry lost its private record. Ask an organizer to repair it before restoring.'
      );
    }

    const activeUid = await ensureUid();
    const now = Date.now();
    const doc = {
      roll: String(form.roll || '').trim(),
      name: board.name || '',
      gender: board.gender || '',
      dept: form.dept,
      year: form.year,
      program: form.program,
      type: board.type || '',
      role: board.role || '',
      phone: String(form.phone || ''),
      uid: activeUid,
      createdAt: now,
      updatedAt: now
    };

    try {
      await db.runTransaction(async (tx) => {
        const current = await tx.get(readerRef(id));
        if (current.exists) {
          const err = new Error('Already exists');
          err.code = 'already-exists';
          throw err;
        }
        tx.set(readerRef(id), doc);
      });
    } catch (err) {
      // Someone claimed it between the check and the create.
      if (isAlreadyExists(err) || isPermissionDenied(err)) return null;
      throw err;
    }
    return doc;
  }

  return {
    mode: 'firebase',
    warning: null,
    async claimReader(profile) {
      const activeUid = await ensureUid();
      const now = Date.now();
      const phone = String(profile.phone || '');
      const id = readerKey(profile);
      const ref = readerRef(id);
      let reader = null;
      let existedOrDeniedRead = false;
      try {
        await db.runTransaction(async (tx) => {
          let existing;
          try {
            existing = await tx.get(ref);
          } catch (readErr) {
            if (isPermissionDenied(readErr)) existedOrDeniedRead = true;
            throw readErr;
          }
          if (existing.exists) {
            existedOrDeniedRead = true;
            const err = new Error('Already exists');
            err.code = 'already-exists';
            throw err;
          }
          tx.set(ref, {
            ...profile,
            phone,
            uid: activeUid,
            createdAt: now,
            updatedAt: now
          });
        });
      } catch (err) {
        if (existedOrDeniedRead && (isAlreadyExists(err) || isPermissionDenied(err))) {
          // The entry is already registered for this roll + dept + year.
          // The phone number decides whether this is the same student.
          reader = await transferReader(id, phone, profile.dept, profile.year);
        } else {
          throw err;
        }
      }

      if (!reader) {
        const snap = await ref.get();
        reader = snap.exists ? snap.data() : { ...profile, phone, uid, createdAt: now, updatedAt: now };
      }
      await writeBoard(id, reader);
      return reader;
    },
    async restoreReader(roll, phone, dept, year, program) {
      const id = readerKey({ roll, dept, year, program });
      try {
        const reader = await transferReader(id, phone, dept, year);
        await writeBoard(id, reader);
        return reader;
      } catch (err) {
        if (err.code !== 'PHONE_MISMATCH' && err.code !== 'NOT_FOUND') throw err;
        const recovered = await recoverBoardOnlyReader(id, { roll, phone, dept, year, program });
        if (!recovered) throw err;
        return recovered;
      }
    },
    async updateReader(roll, patch) {
      await readerRef(roll).set({ ...patch, uid, updatedAt: Date.now() }, { merge: true });
      await writeBoard(roll, patch);
    },
    /* Presence heartbeat: refreshes an organizer-only lastSeen stamp. Kept
       out of `board` so students' live leaderboards do not re-render on every
       heartbeat. */
    async heartbeat(idOrProfile) {
      try {
        await presenceRef(idOrProfile).set({ lastSeen: Date.now() }, { merge: true });
      } catch (err) {
        console.warn('Presence update deferred', err);
      }
    },
    async getReader(roll) {
      const snap = await readerRef(roll).get();
      return snap.exists ? snap.data() : null;
    },
    async getBoard(roll) {
      const snap = await boardRef(roll).get();
      return snap.exists ? snap.data() : null;
    },
    async setEarlyAccess(roll, enabled) {
      await boardRef(roll).set({ earlyAccess: Boolean(enabled) }, { merge: true });
    },
    async setPastAccess(roll, mode) {
      // Accept the legacy boolean API too: true = read-only, false = none.
      const next = mode === true ? 'read' : mode === false ? 'none' : mode;
      const granted = next === 'read' || next === 'full';
      await boardRef(roll).set({
        pastAccess: granted,
        pastAccessMode: next === 'full' ? 'full' : 'read'
      }, { merge: true });
    },
    /* Wild card join: the reader's own browser stamps an expiry on the board.
       The rules allow this once per entry and only for a short window ahead,
       so access cannot be extended indefinitely. */
    async grantWildcard(roll, until) {
      await boardRef(roll).set({
        wildcardUntil: Number(until) || 0,
        updatedAt: Date.now()
      }, { merge: true });
    },
    subscribeSelf(key, { onBoard, onReader, onDeleted } = {}) {
      let deleted = false;
      const notifyDeleted = () => {
        if (deleted) return;
        deleted = true;
        if (onDeleted) onDeleted();
      };
      const unsubBoard = boardRef(key).onSnapshot(
        (snap) => {
          if (!snap.exists) {
            if (!snap.metadata.fromCache) notifyDeleted();
            return;
          }
          if (onBoard) onBoard(snap.data());
        },
        (err) => console.warn('self board subscription error', err)
      );
      const unsubReader = readerRef(key).onSnapshot(
        (snap) => {
          if (!snap.exists) {
            if (!snap.metadata.fromCache) notifyDeleted();
            return;
          }
          if (onReader) onReader(snap.data());
        },
        (err) => {
          if (isPermissionDenied(err)) {
            notifyDeleted();
            return;
          }
          console.warn('self reader subscription error', err);
        }
      );
      return () => {
        unsubBoard();
        unsubReader();
      };
    },
    async getDays(roll) {
      const snap = await readerRef(roll).collection('days').get();
      const out = {};
      snap.forEach((doc) => { out[doc.id] = doc.data(); });
      return normalizeReads(out);
    },
    async saveDay(roll, day, data) {
      await readerRef(roll).collection('days').doc(day).set(data, { merge: true });
    },
    async listReaders() {
      // Primary source: board (public projection)
      const boardSnap = await db.collection('board').limit(EVENT.leaderboardLimit).get();
      const out = [];
      boardSnap.forEach((doc) => {
        const data = doc.data();
        out.push({ ...data, id: doc.id, roll: data.roll || doc.id });
      });
      // Fallback: if board is empty, read from readers and backfill board docs
      if (!out.length) {
        const readersSnap = await db.collection('readers').limit(EVENT.leaderboardLimit).get();
        const writes = [];
        readersSnap.forEach((doc) => {
          const data = doc.data();
          const id = doc.id;
          const roll = data.roll || (id.includes('|') ? id.split('|')[0] : id);
          out.push({ ...data, id, roll });
          // Backfill board doc for this reader so future reads hit board
          const boardData = {
            roll,
            name: data.name || '',
            gender: data.gender || '',
            type: data.type || '',
            role: data.role || '',
            dept: data.dept || '',
            year: data.year || '',
            program: data.program || '',
            currentStreak: Number(data.currentStreak) || 0,
            longestStreak: Number(data.longestStreak) || 0,
            totalDays: Number(data.totalDays) || 0,
            points: Number(data.points) || 0,
            updatedAt: Date.now()
          };
          writes.push(db.collection('board').doc(id).set(boardData, { merge: true }));
        });
        if (writes.length) {
          await Promise.all(writes).catch((err) => console.warn('Board backfill failed', err));
        }
      }
      return out;
    },
    /**
     * Real-time subscription to the board collection.
     * cb(readers) is called immediately and on every change.
     * Returns an unsubscribe function.
     */
    subscribeReaders(cb) {
      let boardEmpty = false;
      // Helper: convert a snapshot to our reader array shape
      function snapToReaders(snap) {
        const out = [];
        snap.forEach((doc) => {
          const data = doc.data();
          const id = doc.id;
          // Parse composite key "roll|dept|yearLabel program" to fill missing fields
          const parts = id.includes('|') ? id.split('|') : [];
          const roll = data.roll || parts[0] || id;
          const dept = data.dept || parts[1] || '';
          // yearLabel is like "1st Year UG" → extract year number and program
          const yearRaw = parts[2] || '';
          const yearMatch = yearRaw.match(/^(\d+)/);
          const yearNum = data.year || (yearMatch ? yearMatch[1] : (yearRaw.startsWith('PG') ? 'PG' : ''));
          const program = data.program || (yearRaw.includes(' ') ? yearRaw.split(' ').slice(-1)[0] : '');
          out.push({ ...data, id, roll, dept: dept || data.dept || '', year: yearNum || data.year || '', program: program || data.program || '' });
        });
        return out;
      }
      // Try board first. If it turns out to be empty on the first snapshot,
      // fall back to a live listener on `readers` and backfill board in the bg.
      let unsubReaders = null;
      const unsubBoard = db.collection('board')
        .limit(EVENT.leaderboardLimit)
        .onSnapshot((snap) => {
          const readers = snapToReaders(snap);
          if (readers.length) {
            boardEmpty = false;
            // Kill any readers fallback listener that may be running
            if (unsubReaders) { unsubReaders(); unsubReaders = null; }
            cb(readers);
          } else if (!boardEmpty) {
            boardEmpty = true;
            // Board is empty — start a parallel listener on `readers`
            if (!unsubReaders) {
              unsubReaders = db.collection('readers')
                .limit(EVENT.leaderboardLimit)
                .onSnapshot((rsnap) => {
                  const rreaders = snapToReaders(rsnap);
                  cb(rreaders);
                  // Backfill board docs so future loads use board
                  const writes = [];
                  rsnap.forEach((doc) => {
                    const data = doc.data();
                    const id = doc.id;
                    const roll = data.roll || (id.includes('|') ? id.split('|')[0] : id);
                    const boardData = {
                      roll, name: data.name || '', gender: data.gender || '',
                      type: data.type || '', role: data.role || '',
                      dept: data.dept || '', year: data.year || '',
                      program: data.program || '', currentStreak: Number(data.currentStreak) || 0,
                      longestStreak: Number(data.longestStreak) || 0,
                      totalDays: Number(data.totalDays) || 0,
                      points: Number(data.points) || 0,
                      updatedAt: Date.now()
                    };
                    writes.push(db.collection('board').doc(id).set(boardData, { merge: true }));
                  });
                  Promise.all(writes).catch((err) => console.warn('Board backfill failed', err));
                }, (err) => console.warn('readers subscription error', err));
            }
          }
        }, (err) => console.warn('board subscription error', err));

      // Return a single cleanup function
      return () => {
        unsubBoard();
        if (unsubReaders) unsubReaders();
      };
    },
    /**
     * Real-time subscription to organizer-only presence stamps.
     * cb(map) receives { readerDocId: lastSeenMs } immediately and on change.
     */
    subscribePresence(cb) {
      return db.collection('presence').onSnapshot(
        (snap) => {
          const out = {};
          snap.forEach((doc) => { out[doc.id] = Number(doc.data().lastSeen) || 0; });
          cb(out);
        },
        (err) => console.warn('presence subscription error', err)
      );
    },
    async adminUpdateReader(id, patch) {
      const clean = {
        roll: String(patch.roll || '').trim(),
        name: String(patch.name || '').trim(),
        gender: String(patch.gender || ''),
        dept: String(patch.dept || ''),
        year: String(patch.year || ''),
        program: String(patch.program || ''),
        updatedAt: Date.now()
      };
      await boardRef(id).set(clean, { merge: true });
      try {
        await readerRef(id).update(clean);
      } catch (err) {
        /* Reader doc may not exist or may be legacy; board is already updated. */
      }
    },
    async adminDeleteReader(id, profile) {
      // Build the identity from the table row; fall back to whatever is stored.
      let hint = profile
        ? {
          roll: profile.roll,
          dept: profile.dept,
          year: profile.year,
          program: profile.program
        }
        : null;

      if (!hint || !hint.roll) {
        const [readerSnap, boardSnap] = await Promise.all([
          readerRef(id).get({ source: 'server' }),
          boardRef(id).get({ source: 'server' })
        ]);
        const data = readerSnap.exists ? readerSnap.data() : (boardSnap.exists ? boardSnap.data() : null);
        if (!data) return; // Already gone.
        hint = {
          roll: data.roll,
          dept: data.dept,
          year: data.year,
          program: data.program
        };
      }

      // Delete the visible document, its canonical key, and any legacy docs
      // for the same person that used an older id format.
      const keys = new Set([id]);
      if (hint.roll) keys.add(readerKey(hint));
      try {
        const [readerIds, boardIds] = await Promise.all([
          findMatchingIds('readers', hint.roll, hint),
          findMatchingIds('board', hint.roll, hint)
        ]);
        readerIds.concat(boardIds).forEach((key) => keys.add(key));
      } catch (err) {
        // On an older rules deployment the lookup may be denied; the known id
        // is still removed below and the failure is reported if it survives.
        console.warn('Could not look up duplicate entries', err);
      }

      // Retry the whole pass: a live reader can have a write in flight that
      // recreates their board document just as it is removed.
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      let lastError = null;
      let remaining = [];
      for (let attempt = 0; attempt < 4; attempt += 1) {
        for (const key of keys) {
          try {
            await deleteReaderEntry(key);
          } catch (err) {
            if (isPermissionDenied(err)) {
              throw new BackendError('PERMISSION_DENIED', 'Permission denied. Deploy the updated firestore.rules to Firebase.');
            }
            lastError = err;
          }
        }

        await wait(attempt === 0 ? 250 : 600);

        remaining = [];
        for (const key of keys) {
          if (!(await verifyReaderEntryGone(key))) remaining.push(key);
        }
        if (!remaining.length) return;
      }

      // Never report success while a document is still in Firestore — that is
      // what made the row disappear from the table but reappear on reload.
      if (lastError) throw lastError;
      throw new BackendError(
        'DELETE_FAILED',
        `Still in Firestore: ${remaining.join(', ')}. Deploy firestore.rules, then try again.`
      );
    },
    async signOut() {
      try { await window.firebase.auth().signOut(); } catch (err) { /* ignore */ }
    },
    async getPushSubscription(profile) {
      if (!profile) return null;
      try {
        const snap = await pushSubRef(profile).get();
        return snap.exists ? snap.data() : null;
      } catch (err) {
        return null;
      }
    },
    async savePushSubscription(profile, prefs) {
      if (!profile) return null;
      const activeUid = await ensureUid();
      const key = readerKey(profile);
      const hour = Math.max(0, Math.min(23, Math.round(Number(prefs.reminderHour) || 7)));
      const payload = {
        roll: key,
        uid: activeUid,
        enabled: Boolean(prefs.enabled),
        token: String(prefs.token || '').slice(0, 512),
        lang: prefs.lang === 'ml' ? 'ml' : 'en',
        reminderHour: hour,
        streakSaver: prefs.streakSaver !== false,
        taskNudge: prefs.taskNudge !== false,
        announcements: prefs.announcements !== false,
        lastDayDone: String(prefs.lastDayDone || '').slice(0, 16),
        lastCounterDone: String(prefs.lastCounterDone || '').slice(0, 16),
        updatedAt: Date.now()
      };
      await pushSubRef(key).set(payload, { merge: true });
      return payload;
    },
    subscribeAnnouncements(cb) {
      return db.collection('announcements')
        .orderBy('createdAt', 'desc')
        .limit(10)
        .onSnapshot(
          (snap) => {
            const list = [];
            snap.forEach((doc) => list.push({ id: doc.id, ...doc.data() }));
            cb(list);
          },
          (err) => console.warn('announcements subscription error', err)
        );
    },
    async publishAnnouncement(data) {
      const ref = db.collection('announcements').doc();
      const doc = {
        title: String(data.title || '').trim().slice(0, 80),
        body: String(data.body || '').trim().slice(0, 300),
        titleMl: String(data.titleMl || '').trim().slice(0, 100),
        bodyMl: String(data.bodyMl || '').trim().slice(0, 360),
        audience: data.audience === 'incomplete-today' ? 'incomplete-today' : 'all',
        sentPush: false,
        sentCount: 0,
        createdAt: Date.now(),
        createdBy: String(data.createdBy || 'Organizer').slice(0, 80)
      };
      await ref.set(doc);
      return { id: ref.id, ...doc };
    },
    async deleteAnnouncement(id) {
      if (!id) return;
      await db.collection('announcements').doc(String(id)).delete();
    },
    subscribePushStats(cb) {
      return db.collection('pushSubscriptions').onSnapshot(
        (snap) => {
          const list = [];
          snap.forEach((doc) => list.push({ id: doc.id, ...doc.data() }));
          cb(list);
        },
        (err) => console.warn('pushSubscriptions subscription error', err)
      );
    }
  };
}
