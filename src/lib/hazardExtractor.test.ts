import test from 'node:test';
import assert from 'node:assert/strict';
import { extractHazardRuleBased } from './hazardExtractor';

test('extractHazardRuleBased identifies Blocked Ramp and location phrase', () => {
  const res = extractHazardRuleBased('There is a blocked ramp near Market Street and 7th');
  assert.equal(res.category, 'Blocked Ramp');
  assert.equal(res.estimatedSeverity, 'critical');
  assert.ok(res.locationPhrase.toLowerCase().includes('market street'));
  assert.equal(res.source, 'rule-based');
});

test('extractHazardRuleBased asks clarifying question on short ambiguous input', () => {
  const res = extractHazardRuleBased('issue here');
  assert.ok(res.confidence < 0.55);
  assert.ok(res.clarifyingQuestion.length > 10);
});

test('extractHazardRuleBased identifies Broken Footpath and severity modifier', () => {
  const res = extractHazardRuleBased('Small cracked sidewalk outside Civic Library');
  assert.equal(res.category, 'Broken Footpath');
  assert.equal(res.estimatedSeverity, 'low');
  assert.ok(res.locationPhrase.toLowerCase().includes('civic library'));
});
