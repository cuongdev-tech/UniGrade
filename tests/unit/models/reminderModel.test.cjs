require('../../babel-register.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const { fromFirestore, toFirestore, formatDateForUi, formatDateForDatabase } = require('../../../src/models/reminderModel');

test('UT-REMINDER-MODEL-001: converts dates between database and UI formats', () => {
  assert.equal(formatDateForUi('2026-11-23'), '23/11/2026');
  assert.equal(formatDateForDatabase('23/11/2026'), '2026-11-23');
});

test('UT-REMINDER-MODEL-002: reads legacy course_id and reminder field aliases', () => {
  const reminder = fromFirestore({ id: 'rem-1', data: () => ({ course_id: 'enroll-1', type: 'midterm', date: '2026-11-23', time: '09:00', room: 'A1', acknowledged: true }) });
  assert.equal(reminder.courseId, 'enroll-1');
  assert.equal(reminder.type, 'mid');
  assert.equal(reminder.date, '23/11/2026');
  assert.equal(reminder.isAcknowledged, true);
});

test('UT-REMINDER-MODEL-003: serializes reminders with canonical enrollment and exam fields', () => {
  const saved = toFirestore('rem-1', 'user-1', { courseId: 'enroll-1', type: 'final', date: '23/11/2026', time: '13:30', room: 'B2', note: '', advance: '1d', alarmDate: '', alarmTime: '', isAcknowledged: false });
  assert.equal(saved.enrollment_id, 'enroll-1');
  assert.equal(saved.reminder_type, 'ck');
  assert.equal(saved.exam_date, '2026-11-23');
  assert.equal(saved.note, null);
});
