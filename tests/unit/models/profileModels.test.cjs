require('../../babel-register.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const userModel = require('../../../src/models/userModel');
const academicProfileModel = require('../../../src/models/academicProfileModel');

test('UT-PROFILE-001: derives avatar initials from the first and last name', () => {
  assert.equal(userModel.getInitials('Nguyễn Văn An'), 'NA');
  assert.equal(userModel.getInitials('An'), 'AN');
  assert.equal(userModel.getInitials(''), 'SV');
});

test('UT-PROFILE-002: reads canonical academic profile fields with legacy fallback', () => {
  const user = userModel.fromFirestore({ data: () => ({ full_name: 'Nguyen Van A', target_gpa: 3.1 }) });
  assert.equal(user.fullName, 'Nguyen Van A');
  assert.equal(user.targetGpa, 3.1);
  const canonical = userModel.fromFirestore(
    { data: () => ({ full_name: 'Nguyen Van A', total_credits: 120, target_gpa: 2.8 }) },
    { total_program_credits: 135, target_gpa_4: 3.6 }
  );
  assert.equal(canonical.totalProgramCredits, 135);
  assert.equal(canonical.targetGpa, 3.6);
});

test('UT-PROFILE-003: serializes academic profile updates using the model field names', () => {
  const update = academicProfileModel.toProfileUpdate({ totalProgramCredits: '140', targetGpa: '3.4' });
  assert.equal(update.total_program_credits, 140);
  assert.equal(update.target_gpa_4, 3.4);
  assert.ok(update.updated_at);
});


test('UT-PROFILE-004: falls back to safe defaults for malformed numeric profile fields', () => {
  const profile = academicProfileModel.fromFirestore({ data: () => ({
    total_program_credits: 'not-a-number',
    total_program_semesters: 'NaN',
    target_gpa_4: 'Infinity',
  }) });
  assert.deepEqual(profile, { totalProgramCredits: 130, totalProgramSemesters: 8, targetGpa: 3.2 });
});
