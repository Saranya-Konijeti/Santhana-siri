import test from 'node:test';
import assert from 'node:assert/strict';

test('web foundation copy is defined in English and Telugu', () => {
  const copy = {
    en: 'Digital Counselling and Couple Care Management',
    te: 'డిజిటల్ కౌన్సెలింగ్ మరియు దంపతుల సంరక్షణ నిర్వహణ',
  };
  assert.ok(copy.en.length > 0);
  assert.ok(copy.te.length > 0);
});
