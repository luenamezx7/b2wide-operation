import assert from 'node:assert/strict';
import { test } from 'node:test';
import { diagnose, diagnosisMessage, DIAGNOSTIC_QUESTIONS, DIAGNOSTIC_SOLUTIONS } from '../src/lib/diagnosis.ts';

const all = function* () { for (let i = 0; i < 1024; i++) yield [0, 1, 2, 3, 4].map(k => (i >> (2 * k)) & 3); };

test('five questions with four options each, in three languages', () => {
  assert.equal(DIAGNOSTIC_QUESTIONS.length, 5);
  for (const q of DIAGNOSTIC_QUESTIONS) { assert.equal(q.options.length, 4); for (const c of [q.title, q.short, ...q.options]) for (const l of ['pt', 'en', 'es']) assert.ok(c[l].trim()); }
  assert.equal(DIAGNOSTIC_QUESTIONS[0].title.pt, 'Que tipo de negócio é o seu?');
});

test('clear patterns pick the expected primary solution', () => {
  assert.equal(diagnose([0, 2, 0, 1, 2], 'pt').primary, 'menu');
  assert.equal(diagnose([0, 2, 0, 1, 2], 'pt').secondary, 'nfc');
  assert.equal(diagnose([3, 1, 2, 0, 0], 'pt').primary, 'gestao');
  assert.equal(diagnose([3, 2, 3, 2, 1], 'pt').primary, 'site');
  assert.equal(diagnose([1, 0, 0, 0, 2], 'pt').primary, 'nfc');
});

test('WideChat is never primary and is flagged as in development', () => {
  const r = diagnose([1, 3, 1, 1, 3], 'pt');
  assert.equal(r.primary, 'gestao');
  assert.equal(r.secondary, 'widechat');
  assert.equal(DIAGNOSTIC_SOLUTIONS.widechat.developing, true);
  for (const a of all()) assert.notEqual(diagnose(a, 'pt').primary, 'widechat');
});

test('every combination yields safe, personalised text in every language', () => {
  for (const a of all()) for (const l of ['pt', 'en', 'es']) {
    const r = diagnose(a, l);
    assert.ok(r.text.length > 60);
    assert.doesNotMatch(r.text, /R\$|\bprazo\b|\bpreço\b|\bprice\b|\bprecio\b|garant/i);
    assert.ok(r.text.includes(DIAGNOSTIC_SOLUTIONS[r.primary].name[l]));
    assert.notEqual(r.secondary, r.primary);
  }
  assert.notEqual(diagnose([0, 2, 0, 1, 2], 'pt').text, diagnose([3, 2, 0, 1, 2], 'pt').text); // business type changes the text
});

test('the WhatsApp message carries the diagnosis and all five answers', () => {
  const a = [0, 2, 0, 1, 2];
  const m = diagnosisMessage(a, 'pt');
  assert.ok(m.startsWith('Olá! Fiz o diagnóstico no site da B2WIDE.'));
  assert.ok(m.includes(diagnose(a, 'pt').text));
  DIAGNOSTIC_QUESTIONS.forEach((q, i) => assert.ok(m.includes(`${i + 1}. ${q.short.pt}: ${q.options[a[i]].pt}`)));
  assert.ok(diagnosisMessage(a, 'en').startsWith('Hi! I took the diagnosis on the B2WIDE website.'));
});
