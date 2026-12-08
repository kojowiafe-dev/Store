import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UG_CODE_MAX_ATTEMPTS,
  generateUgCode,
  hashUgCode,
  normalizeUgEmail,
  pendingCodeState,
  ugCodeExpiry,
  ugCodeMatches,
} from '../src/lib/ug-verification.ts';

const SELLER = '00000000-0000-0000-0000-0000000000b1';

test('normalizeUgEmail accepts only plain @st.ug.edu.gh addresses', () => {
  assert.equal(normalizeUgEmail('  Kwame.Mensah@ST.UG.EDU.GH '), 'kwame.mensah@st.ug.edu.gh');
  assert.equal(normalizeUgEmail('kwame@gmail.com'), null);
  assert.equal(normalizeUgEmail('kwame@ug.edu.gh'), null);           // staff domain, not students
  assert.equal(normalizeUgEmail('kwame@st.ug.edu.gh.evil.com'), null);
  assert.equal(normalizeUgEmail('a b@st.ug.edu.gh'), null);
  assert.equal(normalizeUgEmail('x@y@st.ug.edu.gh'), null);
  assert.equal(normalizeUgEmail(''), null);
  assert.equal(normalizeUgEmail(undefined), null);
});

test('generateUgCode makes 6-digit codes, keeping leading zeros', () => {
  for (let i = 0; i < 200; i++) {
    const code = generateUgCode();
    assert.match(code, /^\d{6}$/);
  }
});

test('ugCodeMatches checks the code against a store-bound hash', () => {
  const hash = hashUgCode('004193', SELLER);
  assert.equal(ugCodeMatches('004193', SELLER, hash), true);
  assert.equal(ugCodeMatches(' 004 193 ', SELLER, hash), true);        // spaces typed by people
  assert.equal(ugCodeMatches('004194', SELLER, hash), false);
  assert.equal(ugCodeMatches('4193', SELLER, hash), false);            // too short
  assert.equal(ugCodeMatches('004193', '00000000-0000-0000-0000-0000000000b2', hash), false); // other store
  assert.equal(ugCodeMatches('004193', SELLER, 'not-a-hash'), false);
});

test('pendingCodeState expires after 15 minutes and locks after 5 tries', () => {
  const now = Date.parse('2026-12-07T12:00:00Z');
  const fresh = { expires_at: ugCodeExpiry(now), attempts: 0 };
  assert.equal(pendingCodeState(fresh, now), 'ok');
  assert.equal(pendingCodeState(fresh, now + 14 * 60_000), 'ok');
  assert.equal(pendingCodeState(fresh, now + 15 * 60_000), 'expired');
  assert.equal(pendingCodeState({ ...fresh, attempts: UG_CODE_MAX_ATTEMPTS }, now), 'locked');
});
