/* Fetch the public-domain Catholic Public Domain Version (CPDV) from
   sacredbible.org and generate js/plan.js.

   The source pages are windows-1252. We decode them explicitly, strip the
   HTML, and pull the verses we need. Run: node tools/fetch-cpdv.mjs
*/
import { writeFile } from 'node:fs/promises';

const BASE = 'https://sacredbible.org/catholic/';

const BOOK_FILES = {
  Matthew: 'NT-01_Matthew.htm',
  Mark: 'NT-02_Mark.htm',
  Luke: 'NT-03_Luke.htm',
  John: 'NT-04_John.htm'
};

/* A walk through the life of Jesus, in Gospel order, from the Word made
   flesh to the Great Commission. Day 25 returns to the manger as the
   Christmas Day celebration. */
const PLAN = [
  { day: 1, theme: 'Hope', title: 'The Word Made Flesh', ref: 'John 1:1-14', prompt: 'Where is the Word asking to be born in your life this Advent?' },
  { day: 2, theme: 'Promise', title: 'The Annunciation', ref: 'Luke 1:26-38', prompt: 'What is your "yes" to God this Christmas?' },
  { day: 3, theme: 'Praise', title: 'The Visitation', ref: 'Luke 1:39-56', prompt: 'What has God done for you that makes your soul magnify him?' },
  { day: 4, theme: 'Trust', title: "Joseph's Dream", ref: 'Matthew 1:18-25', prompt: 'Where is God asking you to trust him with a difficult decision?' },
  { day: 5, theme: 'Birth', title: 'The Birth of Jesus', ref: 'Luke 2:1-7', prompt: 'Make room in the inn of your heart. What needs to move?' },
  { day: 6, theme: 'Witness', title: 'The Shepherds', ref: 'Luke 2:8-20', prompt: 'Who will you tell about the good news this Christmas?' },
  { day: 7, theme: 'Offering', title: 'The Presentation', ref: 'Luke 2:22-40', prompt: 'What are you bringing to offer at Christmas?' },
  { day: 8, theme: 'Worship', title: 'The Magi', ref: 'Matthew 2:1-12', prompt: 'What gift do you bring to the child this year?' },
  { day: 9, theme: 'Wisdom', title: 'The Boy in the Temple', ref: 'Luke 2:41-52', prompt: 'Where is God inviting you to grow in wisdom and grace?' },
  { day: 10, theme: 'Beloved', title: 'The Baptism of Jesus', ref: 'Matthew 3:13-17', prompt: 'What would it mean to hear God say, "You are my beloved"?' },
  { day: 11, theme: 'Trial', title: 'The Temptation', ref: 'Matthew 4:1-11', prompt: 'Which temptation is loudest in your life right now?' },
  { day: 12, theme: 'Call', title: 'The First Disciples', ref: 'Luke 5:1-11', prompt: 'What is Jesus asking you to leave behind and follow him?' },
  { day: 13, theme: 'Sign', title: 'The Wedding at Cana', ref: 'John 2:1-11', prompt: 'Where do you need Jesus to turn scarcity into abundance?' },
  { day: 14, theme: 'Kingdom', title: 'The Beatitudes', ref: 'Matthew 5:1-12', prompt: 'Which beatitude do you most need to live this week?' },
  { day: 15, theme: 'Prayer', title: "The Lord's Prayer", ref: 'Matthew 6:9-13', prompt: 'What do you most need to bring to God in prayer today?' },
  { day: 16, theme: 'Peace', title: 'Calming the Storm', ref: 'Mark 4:35-40', prompt: 'What storm in your life needs the words, "Peace, be still"?' },
  { day: 17, theme: 'Bread', title: 'The Bread of Life', ref: 'John 6:1-14', prompt: 'Where are you hungry for the bread that lasts?' },
  { day: 18, theme: 'Rock', title: "Peter's Confession", ref: 'Matthew 16:13-20', prompt: 'Who do you say that Jesus is?' },
  { day: 19, theme: 'Glory', title: 'The Transfiguration', ref: 'Luke 9:28-36', prompt: 'Where is God asking you to listen to his Son?' },
  { day: 20, theme: 'Life', title: 'The Raising of Lazarus', ref: 'John 11:1-44', prompt: 'Where do you need Jesus to call you out of the tomb?' },
  { day: 21, theme: 'Covenant', title: 'The Last Supper', ref: 'Luke 22:14-20', prompt: 'What would it mean to receive his body and blood with a grateful heart?' },
  { day: 22, theme: 'Love', title: 'The Crucifixion', ref: 'Luke 23:33-46', prompt: 'What does the cross say to you about God\'s love?' },
  { day: 23, theme: 'Risen', title: 'The Resurrection', ref: 'Luke 24:1-12', prompt: 'Where is the risen Jesus meeting you this Christmas?' },
  { day: 24, theme: 'Send', title: 'The Great Commission', ref: 'Matthew 28:16-20', prompt: 'To whom is Jesus sending you this season?' },
  { day: 25, theme: 'Christmas', title: 'Glory to God', ref: 'Luke 2:1-20', prompt: 'On Christmas Day, what do you want to give the child in the manger?' }
];

const DAILY_REFS = [
  'John 1:14', 'Luke 1:38', 'Luke 1:46-47', 'Luke 1:37', 'Matthew 1:21', 'Luke 2:10-11',
  'Luke 2:14', 'Matthew 2:2', 'Luke 2:52', 'Matthew 3:17', 'Matthew 4:4', 'Matthew 4:19',
  'John 2:11', 'Matthew 5:14', 'Matthew 6:33', 'Mark 4:39', 'John 6:35', 'Matthew 16:16',
  'Luke 9:35', 'John 11:25', 'Luke 22:19', 'Luke 23:34', 'Luke 24:6', 'Matthew 28:19-20',
  'John 3:16', 'John 8:12', 'John 14:6', 'Luke 2:11'
];

const CP1252_FIX = {
  '\u0080': '\u20AC', '\u0082': '\u201A', '\u0083': '\u0192', '\u0084': '\u201E',
  '\u0085': '\u2026', '\u0086': '\u2020', '\u0087': '\u2021', '\u0088': '\u02C6',
  '\u0089': '\u2030', '\u008A': '\u0160', '\u008B': '\u2039', '\u008C': '\u0152',
  '\u008E': '\u017D', '\u0091': '\u2018', '\u0092': '\u2019', '\u0093': '\u201C',
  '\u0094': '\u201D', '\u0095': '\u2022', '\u0096': '\u2013', '\u0097': '\u2014',
  '\u0098': '\u02DC', '\u0099': '\u2122', '\u009A': '\u0161', '\u009B': '\u203A',
  '\u009C': '\u0153', '\u009E': '\u017E', '\u009F': '\u0178', '\u00A0': ' '
};

function fixCp1252(text) {
  return text.replace(/[\u0080-\u009F\u00A0]/g, (ch) => CP1252_FIX[ch] || '');
}

function decodeEntities(text) {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&mdash;/gi, '\u2014')
    .replace(/&ndash;/gi, '\u2013')
    .replace(/&hellip;/gi, '\u2026')
    .replace(/&rsquo;/gi, '\u2019')
    .replace(/&lsquo;/gi, '\u2018')
    .replace(/&ldquo;/gi, '\u201C')
    .replace(/&rdquo;/gi, '\u201D');
}

function stripHtml(html) {
  return decodeEntities(
    html
      .replace(/<BR\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
  )
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseBook(html, bookName) {
  // Chapter anchors look like <A NAME=2> or <A NAME="2">. Slice each chapter.
  const chapters = {};
  const chapterRe = /<A\s+NAME=["']?(\d+)["']?>/gi;
  const marks = [];
  let match;
  while ((match = chapterRe.exec(html))) {
    marks.push({ chapter: Number(match[1]), index: match.index, end: chapterRe.lastIndex });
  }

  for (let i = 0; i < marks.length; i += 1) {
    const { chapter, end } = marks[i];
    const next = i + 1 < marks.length ? marks[i + 1].index : html.length;
    const chunk = html.slice(end, next);
    const text = stripHtml(chunk);
    const verses = {};
    const verseRe = new RegExp(`\\{${chapter}:(\\d+)\\}\\s*([\\s\\S]*?)(?=\\{${chapter}:\\d+\\}|$)`, 'g');
    let vm;
    while ((vm = verseRe.exec(text))) {
      const v = Number(vm[1]);
      const t = vm[2].replace(/\s+/g, ' ').trim();
      if (t) verses[v] = t;
    }
    if (Object.keys(verses).length) chapters[chapter] = verses;
  }

  if (!Object.keys(chapters).length) {
    throw new Error(`Could not parse any chapters for ${bookName}`);
  }
  return chapters;
}

function parseRef(ref) {
  const m = ref.match(/^(.+?)\s+(\d+):([\d,\-\s]+)$/);
  if (!m) throw new Error(`Bad reference: ${ref}`);
  const book = m[1];
  const chapter = Number(m[2]);
  const parts = m[3].split(',').map((part) => part.trim()).filter(Boolean);
  const verseNumbers = [];
  for (const part of parts) {
    const range = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (range) {
      for (let v = Number(range[1]); v <= Number(range[2]); v += 1) verseNumbers.push(v);
    } else if (/^\d+$/.test(part)) {
      verseNumbers.push(Number(part));
    }
  }
  return { book, chapter, verseNumbers };
}

async function fetchBook(book) {
  const file = BOOK_FILES[book];
  if (!file) throw new Error(`No source file for ${book}`);
  const response = await fetch(BASE + file);
  if (!response.ok) throw new Error(`${book}: HTTP ${response.status}`);
  const buffer = await response.arrayBuffer();
  const html = fixCp1252(new TextDecoder('windows-1252').decode(buffer));
  return parseBook(html, book);
}

function extract(books, ref) {
  const { book, chapter, verseNumbers } = parseRef(ref);
  const chapterVerses = books[book] && books[book][chapter];
  if (!chapterVerses) throw new Error(`Missing ${book} ${chapter} for ${ref}`);
  const verses = [];
  for (const v of verseNumbers) {
    if (!chapterVerses[v]) throw new Error(`Missing ${ref} verse ${v}`);
    verses.push({ v, t: chapterVerses[v] });
  }
  return verses;
}

function formatRef(ref) {
  return ref.replace(/-/g, '\u2013');
}

const books = {};
for (const book of Object.keys(BOOK_FILES)) {
  process.stdout.write(`Fetching ${book}... `);
  books[book] = await fetchBook(book);
  process.stdout.write(`${Object.keys(books[book]).length} chapters\n`);
}

const plan = PLAN.map((entry) => ({
  ...entry,
  ref: formatRef(entry.ref),
  verses: extract(books, entry.ref)
}));

const dailyVerses = DAILY_REFS.map((ref) => {
  const verses = extract(books, ref);
  return {
    ref: formatRef(ref),
    text: verses.map((v) => v.t).join(' ')
  };
});

const output = `/* Generated by tools/fetch-cpdv.mjs — do not edit by hand.
   Text: Catholic Public Domain Version (CPDV), translated by Ronald L. Conte Jr.
   Public domain. Source: https://sacredbible.org/catholic/
*/
export const EDITION = {
  name: 'Catholic Public Domain Version',
  short: 'CPDV',
  license: 'Public domain',
  source: 'https://sacredbible.org/catholic/'
};

export const PLAN = ${JSON.stringify(plan, null, 2)};

export const DAILY_VERSES = ${JSON.stringify(dailyVerses, null, 2)};
`;

await writeFile(new URL('../js/plan.js', import.meta.url), output, 'utf8');
console.log(`\nWrote js/plan.js — ${plan.length} days, ${dailyVerses.length} daily verses.`);
