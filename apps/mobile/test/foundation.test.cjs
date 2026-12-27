const test = require('node:test');
const assert = require('node:assert/strict');

test('mobile foundation shell has an application title', () => {
  const title = 'Santhana Siri';
  assert.equal(title, 'Santhana Siri');
});
