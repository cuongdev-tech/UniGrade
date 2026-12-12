require('../../babel-register.cjs');

const assert = require('node:assert/strict');
const test = require('node:test');
const {
  compareSemesters,
  canConfirmSemester,
  getSemesterDisplayStatus,
  toFirestore,
  toStatusUpdate,
  toSemesterSummaryUpdate,
  fromFirestore,
} = require('../../../src/models/semesterModel');

test('UT-SEM-001: orders semesters by academic year and then HK1, HK2, and summer', () => {
  const semesters = [
    { id: 'summer', rawName: 'Học kỳ Hè', year: '2025 - 2026', status: 'Đang học' },
    { id: 'next-year', rawName: 'Học kỳ 1', year: '2026 - 2027', status: 'Đang học' },
    { id: 'term-2', rawName: 'Học kỳ 2', year: '2025 - 2026', status: 'Đang học' },
    { id: 'term-1', rawName: 'Học kỳ 1', year: '2025 - 2026', status: 'Đang học' },
  ];

  assert.deepEqual(
    semesters.sort(compareSemesters).map((semester) => semester.id),
    ['term-1', 'term-2', 'summer', 'next-year']
  );
});

test('UT-SEM-002: marks earlier semesters in the same year as unconfirmed', () => {
  const semesters = [
    { rawName: 'Học kỳ 1', year: '2025 - 2026', status: 'Đang học' },
    { rawName: 'Học kỳ 2', year: '2025 - 2026', status: 'Đang học' },
    { rawName: 'Học kỳ Hè', year: '2025 - 2026', status: 'Đang học' },
  ];

  assert.equal(
    getSemesterDisplayStatus('Đang học', '2025 - 2026', semesters, 'Học kỳ 1'),
    'Chưa xác nhận'
  );
  assert.equal(
    getSemesterDisplayStatus('Đang học', '2025 - 2026', semesters, 'Học kỳ 2'),
    'Chưa xác nhận'
  );
  assert.equal(
    getSemesterDisplayStatus('Đang học', '2025 - 2026', semesters, 'Học kỳ Hè'),
    'Đang học'
  );
});

test('UT-SEM-003: confirms only semesters where every course has a completed status and valid result', () => {
  const failed = { status: 'failed', total: '0.00', credits: 3 };
  const scale4Only = { status: 'passed', total_4: 3.7, credits: 3 };
  assert.equal(canConfirmSemester('learning', [failed, scale4Only]), true);
  assert.equal(canConfirmSemester('completed', [failed, scale4Only]), false);
  assert.equal(canConfirmSemester('learning', []), false);
  for (const course of [
    { status: 'pending', total: '8.5' },
    { status: 'passed', total: '--' },
    { status: 'failed', total: '8abc' },
    { status: 'passed', total: '11' },
  ]) {
    assert.equal(canConfirmSemester('learning', [failed, course]), false);
  }
});


test('UT-SEM-004: serializes a new semester with its owner and initial summary values', () => {
  const saved = toFirestore('sem_hk1_2627', 'user-1', { rawName: 'Học kỳ 1', year: '2026-2027', status: 'Đang học' });
  assert.equal(saved.semester_id, 'sem_hk1_2627');
  assert.equal(saved.user_id, 'user-1');
  assert.equal(saved.academic_year, '2026-2027');
  assert.equal(saved.status, 'learning');
  assert.equal(saved.earned_credits, 0);
});

test('UT-SEM-005: maps legacy semester fields and normalizes display status', () => {
  const semester = fromFirestore({ id: 'legacy-sem', data: () => ({ name: 'HK2', year: '2025-2026', semester_status: 'completed' }) });
  assert.equal(semester.id, 'legacy-sem');
  assert.equal(semester.name, 'HK2 (2025 - 2026)');
  assert.equal(semester.status, 'Hoàn thành');
});

test('UT-SEM-006: refuses to persist semester GPA summary when grades are incomplete', () => {
  assert.throws(() => toSemesterSummaryUpdate({ count: 2, gradedCount: 1, gradedCredits: 3, gpa: 3, avg10: 8, earnedCredits: 3 }), /cần đủ điểm tổng kết/);
});

test('UT-SEM-007: requires at least one graded course and prevents confirming a completed semester', () => {
  assert.equal(canConfirmSemester('Đang học', []), false);
  assert.equal(canConfirmSemester('Hoàn thành', [{ status: 'passed', total: '8.0' }]), false);
});

test('UT-SEM-008: creates the completed status update explicitly', () => {
  assert.deepEqual(toStatusUpdate(), { status: 'completed' });
});
