import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { QUIZZES, QUIZ_REWARDS } from '../js/quiz.js';
import { QUIZZES_ML } from '../js/quiz-ml.js';
import { COUNTER_ACTIVITIES } from '../js/config.js';
import { COUNTER_ACTIVITIES_ML } from '../js/counter-ml.js';
import { PLAN } from '../js/plan.js';
import { normalizeReads } from '../js/store.js';

const days = Object.keys(QUIZZES).map(Number).sort((a, b) => a - b);
const mlDays = Object.keys(QUIZZES_ML).map(Number).sort((a, b) => a - b);

test('every day in the plan has a quiz', () => {
  assert.equal(PLAN.length, 25);
  for (const entry of PLAN) {
    assert.ok(days.includes(entry.day), `Day ${entry.day} is missing an EN quiz`);
    assert.ok(mlDays.includes(entry.day), `Day ${entry.day} is missing an ML quiz`);
  }
});

test('each quiz has three well-formed questions', () => {
  for (const [label, bank] of [['EN', QUIZZES], ['ML', QUIZZES_ML]]) {
    for (const entry of PLAN) {
      const questions = bank[entry.day];
      assert.ok(Array.isArray(questions) && questions.length === 3, `${label} Day ${entry.day} needs 3 questions`);
      for (const item of questions) {
        assert.ok(item.q, `${label} Day ${entry.day}: question text is empty`);
        assert.ok(item.answer, `${label} Day ${entry.day}: answer is empty`);
        assert.equal(item.options.length, 4, `${label} Day ${entry.day}: "${item.q}" needs 4 options`);
        assert.equal(new Set(item.options).size, 4, `${label} Day ${entry.day}: "${item.q}" has duplicate options`);
        assert.ok(item.options.includes(item.answer), `${label} Day ${entry.day}: answer is not one of the options`);
      }
    }
  }
});

test('quiz rewards match the correct-answer count, including participation', () => {
  assert.deepEqual(QUIZ_REWARDS, [1, 3, 5, 10]);
});

test('counter activities exist in English and Malayalam for every day', () => {
  for (const [label, bank] of [['EN', COUNTER_ACTIVITIES], ['ML', COUNTER_ACTIVITIES_ML]]) {
    assert.equal(bank.length, 25, `${label} counter activities need one per day`);
    for (const [index, activity] of bank.entries()) {
      assert.ok(activity.title, `${label} counter activity ${index + 1}: title is empty`);
      assert.ok(activity.detail, `${label} counter activity ${index + 1}: detail is empty`);
    }
  }
});

test('mobile quiz provides question navigation and shows one question at a time', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');

  assert.match(html, /class="quiz-mobile-nav"/);
  for (const id of ['quizPrev', 'quizProgress', 'quizNext']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(css, /\.quiz-sheet:not\(\[open\]\)\s*\{\s*display:\s*none;/);
  assert.match(css, /@media\s*\(max-width:\s*640px\)\s*\{[\s\S]*?\.quiz-sheet\s*\{[\s\S]*?width:\s*100%;[\s\S]*?max-width:\s*100%;/);
  assert.match(css, /@media\s*\(max-width:\s*640px\)\s*\{[\s\S]*?\.quiz-mobile-nav\s*\{[\s\S]*?display:\s*flex;/);
  assert.match(css, /\.quiz-question:not\(\.is-active\)\s*\{\s*display:\s*none;/);
  assert.match(css, /\.quiz-questions\s*\{\s*flex:\s*0 1 auto;[\s\S]*?max-height:\s*min\(48dvh, 400px\);/);
  assert.match(css, /\.quiz-options\s*\{\s*grid-template-columns:\s*1fr;/);
  assert.match(css, /#quizSubmit:disabled\s*\{\s*display:\s*none;/);
});

test('answers are checked immediately and locked after selection', async () => {
  const app = await readFile(new URL('../js/app.js', import.meta.url), 'utf8');

  assert.doesNotMatch(app, /el\(['"]legend['"]/);
  assert.match(app, /fieldset\.setAttribute\('role',\s*'radiogroup'\)/);
  assert.match(app, /quizQuestions\.addEventListener\('change',\s*checkQuizAnswer\)/);
  assert.match(app, /quizState\.checked\[index\]\s*=\s*true/);
  assert.match(app, /fieldset\.querySelectorAll\('input'\)\.forEach\(\(option\)\s*=>\s*\{\s*option\.disabled\s*=\s*true;/);
  assert.match(app, /answeredCount === quizState\.questions\.length[\s\S]*?finishQuiz\(\)/);
  assert.match(app, /quizAdvanceTimer = window\.setTimeout\(\(\) => \{[\s\S]*?showQuizQuestion\(nextIndex\);[\s\S]*?\}, 800\)/);
});

test('quiz completion survives normalization and older records default to incomplete', () => {
  const reads = normalizeReads({
    '2026-12-01': { planRead: true, quizDone: true, quizPoints: 10 },
    '2026-12-02': { planRead: true }
  });

  assert.equal(reads['2026-12-01'].quizDone, true);
  assert.equal(reads['2026-12-01'].quizPoints, 10);
  assert.equal(reads['2026-12-02'].quizDone, false);
  assert.equal(reads['2026-12-02'].quizPoints, null);
});

test('normalizeReads preserves activity timings and quiz accuracy counts', () => {
  const reads = normalizeReads({
    '2026-12-03': {
      planRead: true,
      planReadAt: 1796264000000,
      extraReads: 2,
      refs: ['Psalm 23', 'Romans 8'],
      extraReadsAt: [1796264200000, 1796264500000],
      counterDone: true,
      counterAt: 1796264100000,
      quizDone: true,
      quizPoints: 5,
      quizCorrect: 2,
      quizTotal: 3,
      quizAt: 1796264050000,
      updatedAt: 1796264500000
    }
  });

  const day = reads['2026-12-03'];
  assert.equal(day.planReadAt, 1796264000000);
  assert.equal(day.quizAt, 1796264050000);
  assert.equal(day.quizCorrect, 2);
  assert.equal(day.quizTotal, 3);
  assert.equal(day.counterAt, 1796264100000);
  assert.deepEqual(day.extraReadsAt, [1796264200000, 1796264500000]);
  assert.equal(day.updatedAt, 1796264500000);
});
