# Christmas 2026 · 25 Days of the Word

A private Advent reading companion for **Jesus Youth · Pazhassi Raja College**.
One door opens each day from **December 1 to December 25, 2026** (IST). Read the
day's passage, keep a streak, and compare streaks and points with the college.

- Scripture: **Catholic Public Domain Version (CPDV)**, bundled offline.
- The 25 readings follow the **life of Jesus** through all four Gospels, from
  the Word made flesh to the Great Commission, ending at the manger on Christmas Day.
- No build step. Plain HTML, CSS, and ES modules.
- Works offline. Syncs through Firebase when configured.

---

## Quick start

Open `index.html` directly, or serve the folder:

```powershell
cd bible-notes
npx --yes http-server . -p 8080 -c-1
# then visit http://localhost:8080
```

Out of the box the app starts in **production mode** and requires Firebase. Fill in
`firebase-config.js` and deploy the Firestore rules before opening the app, or it
will show “Not connected” and registration will be unavailable.

> A service worker is registered when served over HTTP(S). It is skipped when the
> page is opened as a `file://` URL.

---

## Install it as an app

The site is a full PWA. It installs to a home screen or desktop with its own icon,
runs full screen without browser chrome, and opens offline. Installation needs
HTTPS (or `localhost`) and the deployed site — not a `file://` page.

| Platform | How |
| --- | --- |
| Android (Chrome, Edge) | Tap **Install app** in the app header or **Settings → Install the app**, or use the browser's *Install app* menu. |
| iPhone / iPad (Safari) | Tap **Share**, then **Add to Home Screen**. iOS does not show an in-page install prompt. |
| Windows / macOS (Chrome, Edge) | Click the install icon in the address bar, or **Settings → Install the app**. |
| Firefox | Use the browser menu's **Add to Home Screen** / **Install** entry. |

Once installed, long-press or right-click the icon for shortcuts to **Today**
and **Together**. The browser can also install straight from the web
manifest, so no app store or build step is involved.

---

## Firebase setup (required)

1. Create a Firebase project at <https://console.firebase.google.com>.
2. **Authentication → Sign-in method → Anonymous → Enable.**
3. **Firestore Database → Create database** (production mode is fine).
4. **Project settings → Your apps → Web app** and copy the config.
5. Paste it into `firebase-config.js`:

   ```js
   window.FIREBASE_CONFIG = {
     apiKey: 'AIza...',
     authDomain: 'your-project.firebaseapp.com',
     projectId: 'your-project',
     storageBucket: 'your-project.appspot.com',
     messagingSenderId: '123456789012',
     appId: '1:123456789012:web:abcdef123456'
   };
   ```

6. Deploy the security rules:

   ```powershell
   npm install -g firebase-tools
   firebase login
   firebase use your-project
   firebase deploy --only firestore:rules
   ```

7. Deploy the site (optional):

   ```powershell
   firebase deploy --only hosting
   ```

The web API key is public by design. `firestore.rules` is what protects data.

If the config is missing or still contains placeholders, the app will not fall
back to local storage. It shows **Not connected** and registration stays
unavailable until a real Firebase project is configured.

---

## What is public, what is private

| Data | Where | Who can read it |
| --- | --- | --- |
| Roll, name, gender, department, year, program, streak, points | `board/{roll}` | Everyone signed in |
| Roll, phone, reading history | `readers/{roll}` and its `days` subcollection | Owner only |
| Last-seen presence stamp | `presence/{roll}` | Organizers only |

Reading history is **never** included in the leaderboard. The public board is a
separate projection, so the phone number and private entries stay out of it.

Pages also load Google Analytics (`G-4NRB5PFSQ4`) for aggregate usage statistics
such as visits and page views. It does not receive reader names, roll numbers,
phone numbers, or reading history.

The app signs each browser in anonymously only so it can reach Firestore. That
session is not the student's identity and is never shown. A student's entry is
opened by their **roll number** plus the **phone number, department, and year**
they registered with. Entering the same details on another device transfers the
private entry to that device, so streaks follow the student.

Staff register from the same **New registration** tab by choosing **Staff**. They
do not have a roll number. A staff entry needs only a full name and phone number;
teachers also choose a department, while non-teaching staff do not. The staff
entry is keyed by a generated `STAFF-…` ID derived from the phone number, so a
staff member can restore it on another device with the phone number alone.

---

## First visit

A first-time visitor gets a short spotlight tour on the landing page: today's
preview, the 25-day calendar, the reading card, streaks, extra reading, the
leaderboard, and registration. **Next** and **Back** move through it, **Skip**
closes it, and **Esc** exits at any time.

The tour shows automatically only once. It can be replayed from the **?** button
on the landing page or **Settings → Help → Replay the tour**. Its seen flag is
stored locally, so it does not return after logout or clearing app data.

---

## Moving to a new device

Every student entry is keyed by the roll number and protected by the registration
details. On a new phone (or after clearing site data), open the app, tap
**Already registered? Restore my entry**, choose the roll number, and enter the
same phone number, department, and year. The streak and profile come
back. Staff choose **Staff** first and enter only their registered phone number.

The server checks all four values (roll, phone, department, year) before it
transfers the entry. If any of them is different, the transfer is refused, so a
student cannot accidentally create a second entry or take over someone else's.
An organizer can correct a stored value in Firestore at `readers/{ROLL}` after
verifying the student in person. No device ID is needed anywhere.

---

## Wild card join

Organizers can share a single **wild card** link or QR code (for example
`index.html?wild=1`) from the admin portal's **Wild Card** tab. Anyone who
registers through it — or opens it while registered — is given **full access to
every already-passed day** for **5 days** from the moment they join. After that
window the past days lock back to normal and no points can be backfilled.

The grant is written to the reader's own `board/{roll}` row as a `wildcardUntil`
timestamp. The security rules allow it **once per entry** and only a few days
ahead, so the link cannot be used to extend past access indefinitely. The admin
portal shows how many readers are currently on a wild card and marks them with a
**Wild** badge in the participants directory.

---

## Organizer & Admin Portal (`admin.html`)

An organizer portal is included at `admin.html` (with a PIN lock, default: `JYPRC2026`).

Features:
- **College Analytics & Overview**: Live total readers, readers currently in the app, active streaks, points, top records, department breakdown bars (all 10 departments), and milestone unlock trackers.
- **Participants Directory**: Search and filter by roll number, department, year level, live presence, and streak status (active vs broken) with multi-column sorting. A green **Live** badge marks readers whose app sent a presence heartbeat in the last few minutes. Organizers can grant a reader reading-only access to passed days with the **Past** toggle.
- **Export & Notice Board Reports**: One-click export for Participants CSV, Full JSON snapshot, and high-contrast printable notice board sheets.

`readers/{ROLL}` also holds the profile and aggregate stats; `board/{ROLL}` is the
public copy. Presence heartbeats write only `lastSeen` to `presence/{ROLL}`, which
only organizers can read. Update the profile in `readers/{ROLL}` if a roll was
typed wrong, and the app refreshes `board/{ROLL}` on next open.

---

## Reading flow and the daily quiz

Each open door has three steps: read the passage, answer a short multiple-choice
quiz on it, then finish the day's counter activity. The **Take the quiz** button
unlocks after 15 seconds of reading. Each answer is checked immediately and
locked to prevent retries. After all three are answered, the result is recorded
and the counter activity unlocks. Quiz questions live in `js/quiz.js`, with
three questions per day and four options each. Options are shuffled every time;
a quiz can only earn points once, based on the number of correct answers.

---

## 25-day memory book

After December 25 the app opens a **memory book** once on the next visit (`phase === 'after'`). It can be reopened any time from the cover, Today, or Journey.

The memory book plays as five cinematic scenes — opening, season in numbers, the 25-door mosaic, the day-by-day recap (five days per chapter), and a finale for the reader's reflection. Use **Next / Back**, the progress dots, keyboard arrows, or swipe left/right; on phones it fills the screen scene by scene instead of making the reader scroll a long sheet.

Readers can type their own reflection in **Write your experience**; the note is saved per profile on the device (and included in backup exports). From the finale they can download a PNG memory card or share it with the native share sheet (with a copied caption fallback on desktop).

Past doors also stay readable after the event for quiet re-reading, without adding points or changing streaks.

Organizers can test the memory book before the event ends from **Admin → Event Configuration → Open memory book test** (uses the student account saved on that browser), or from a participant’s profile with **Test memory today**. The student app opens with `?memory=test` or `?memory=preview` and shows the memory book immediately without marking it as seen or changing real progress.

---

## Streaks and points

One reading per day keeps the streak. Any reading counts: the day's Advent
passage, or any passage the student chooses.

- Plan or first reading of the day: **+10**
- Each extra reading: **+5**, with no daily limit on the number of extras
- Reading and extra points have no daily cap
- Quiz bonus, added after reading points: **+10** for 3 correct, **+5** for 2,
  **+3** for 1, or **+1** for participation
- Milestones, based on the **longest** streak:
  - 3 days → **+10**
  - 7 days → **+25**
  - 14 days → **+50**
  - 25 days → **+100**

Base score from the 25-day plan plus quizzes and milestones: **25 × (25 + 10) + 185 = 1,060**, with unlimited extra-reading points added on top.

The streak is **strict**: a missed IST day resets the current streak to zero at
midnight. The longest streak and its milestone points are kept.

A door can only be completed on its own IST day. Past doors stay open for
reading, but they can no longer be marked, so a latecomer cannot
backfill missed days and claim their streak. Past doors are closed to readers by
default; an organizer can reopen them for one reader with the **Past** button in
the participants directory. The button asks whether the grant is **read only**
(the reader can open and read the day, but not complete it) or **full access**
(the past day behaves like a normal day, including the quiz, points, and
streak). Grants created before the mode existed are treated as full access.

Two separate boards:

- **Streaks** — ranked by current streak, points break ties.
- **Points** — ranked by points, streak breaks ties.

---

## Editing the event

Everything lives in `js/config.js`:

- organization, college, title, dates, timezone
- points and milestones
- departments, years, programs
- note limits and board cache time

The 25 readings are in `js/plan.js`. To change them, edit the `PLAN` array in
`tools/fetch-cpdv.mjs` and regenerate:

```powershell
node tools/fetch-cpdv.mjs
```

The script downloads the public-domain CPDV text from
<https://sacredbible.org/catholic/>, extracts the passages, and writes
`js/plan.js`.

---

## File map

```
index.html                  App shell and dialogs
admin.html                  Organizer & admin dashboard portal
admin.css                   Admin dashboard styling & responsive layout
styles.css                  Evergreen / cream / gold theme, daylight + candle
firebase-config.js          Your Firebase web config (placeholders by default)
firebase-config.example.js  Copy of the config shape
firestore.rules             Security rules (deploy these)
firebase.json               Hosting + rules config
manifest.webmanifest        Installable app metadata, icons, and shortcuts
icon.svg                    App icon (vector source)
icon.png                    1024px brand image used in the UI
icon-1024.png               1024px install icon
icon-192.png                Android install icon
icon-512.png                High-resolution install icon
icon-maskable-512.png       Maskable icon with safe-zone padding
apple-touch-icon.png        iOS home-screen icon (opaque, 180px)
sw.js                       Offline shell cache
js/pwa.js                   Install prompt, standalone mode, shortcuts
js/admin.js                 Admin portal controller, analytics, and reports
js/config.js                Event, points, departments
js/plan.js                  Generated CPDV passages (25 days + daily verses)
js/plan-ml.js               Generated Malayalam (POC) passages
js/quiz.js                  Daily multiple-choice quiz questions
js/refs.js                  Bible book list, reference parsing, roll normalization
js/streak.js                Pure date, streak, and points functions
js/store.js                 localStorage, migration, backup, theme
js/backend.js               Firestore production backend
js/tour.js                  First-visit spotlight tour engine
js/app.js                   UI controller
tools/fetch-cpdv.mjs        Regenerates js/plan.js from sacredbible.org
tools/fetch-malayalam.mjs   Regenerates js/plan-ml.js from pocbible.com
tests/streak.test.mjs       Date, streak, and points tests
tests/quiz.test.mjs         Quiz shape and coverage tests
tests/pwa.test.mjs          Manifest, icon, and offline-shell checks
```

### Migrating the old notes app

The original app stored notes under `bible-notes.notes.v1`. Those notes are no
longer part of this app, and any copies left in local storage are deleted on the
next load. Only the old theme preference is migrated.

---

## Tests

```powershell
npm test
```

Covers the IST midnight boundary, month/year rollover, the 25-day window, strict
streak resets, milestone bonuses, unlimited extra reading and points, and door
states. It also checks quiz coverage, reward tiers, saved quiz scores, and
offline availability of the quiz module.

---

## Notes on the text

The Catholic Public Domain Version was translated by Ronald L. Conte Jr. and
released into the public domain. Source pages:
<https://sacredbible.org/catholic/>. The generated `js/plan.js` is bundled so the
app works with no network.

Other Catholic editions (NRSV-CE, NABRE, RSV-CE) are copyrighted and are **not**
included.

---

## Browser support

Modern Chrome, Edge, Firefox, and Safari. Requires ES modules, `dialog`, and
`localStorage`. Firestore offline persistence is used when available; the app
still works if the browser blocks IndexedDB.

---

Made for the students of Pazhassi Raja College.
*Come, Lord Jesus.*
