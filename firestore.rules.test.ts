import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesText = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));

test('firestore.rules enforces default-deny, rules_version 2, verified Google users, and covers all blueprint collections', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2'/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);

  // Every blueprint path has a corresponding match block
  assert.ok(blueprint.firestore['/users/{userId}']);
  assert.ok(blueprint.firestore['/users/{userId}/profiles/{profileId}']);
  assert.ok(blueprint.firestore['/users/{userId}/profiles/{profileId}/sections/{sectionId}']);
  assert.ok(blueprint.firestore['/users/{userId}/profiles/{profileId}/days/{dayId}']);

  assert.match(rulesText, /match \/users\/\{userId\}/);
  assert.match(rulesText, /match \/profiles\/\{profileId\}/);
  assert.match(rulesText, /match \/sections\/\{sectionId\}/);
  assert.match(rulesText, /match \/days\/\{dayId\}/);
});

test('Dirty Dozen security invariants: PII isolation, Master Gate, strict keys, server timestamps, and no blanket list reads', () => {
  // 1-4: No open reads/writes, no /users list enumeration
  assert.equal(/allow\s+(read|write|get|list)\s*:\s*if\s+true\s*;/.test(rulesText), false);
  assert.match(rulesText, /match \/users\/\{userId\}[\s\S]*?allow list: if false;/);

  // 5-6: Strict keys hasAll + hasOnly on every entity blueprint
  for (const helper of [
    'isValidUserAccount',
    'isValidGrimorioProfile',
    'isValidProfileSection',
    'isValidProfileDayLog',
  ]) {
    assert.ok(rulesText.includes(`function ${helper}`), `Missing validation blueprint ${helper}`);
  }
  const hasOnlyMatches = rulesText.match(/\.keys\(\)\.hasOnly\(/g) || [];
  assert.ok(hasOnlyMatches.length >= 4, 'Every entity must guard against shadow fields with hasOnly');

  // 7: Master Gate relational checks exist for child collections
  assert.match(rulesText, /function parentUserOwned\(userId\)/);
  assert.match(rulesText, /function parentProfileOwned\(userId, profileId\)/);

  // 8-9: Immutable fields + server timestamp enforcement
  assert.match(rulesText, /incoming\(\)\.ownerId == existing\(\)\.ownerId/);
  assert.match(rulesText, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);

  // 10-12: ID poisoning, section partition allowlist, and ISO day key regex
  assert.match(rulesText, /id\.size\(\) <= 128 && id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/);
  assert.match(rulesText, /sectionId in \['core', 'med', 'mes', 'tbl'\]/);
  assert.match(rulesText, /dayId\.matches\('\^\[0-9\]\{4\}-\[0-9\]\{2\}-\[0-9\]\{2\}\$'\)/);

  // Pillar 8: No get() or exists() inside allow list blocks
  const listBlocks = rulesText.match(/allow list:[\s\S]*?;/g) || [];
  assert.ok(listBlocks.length >= 4);
  for (const blk of listBlocks) {
    assert.equal(/\b(get|exists)\(/.test(blk), false, `allow list must not call get/exists: ${blk}`);
  }
});
