require('../../babel-register.cjs');

const assert = require('node:assert/strict');
const test = require('node:test');
const { getCourseImportBlocker, getCpaCourses, getCourseAttempts, getCourseNameKey, getNextAttemptNo, getAddCoursePreview } = require('../../../src/services/retakeService');
const { calcSemesterStats } = require('../../../src/services/gradeService');

const course = (id, sem, status) => ({
  id,
  name: 'Công nghệ Web',
  sem,
  semester: `Học kỳ ${sem}`,
  status,
  badge: status === 'passed' ? 'A (3.7)' : status === 'failed' ? 'F (0.0)' : 'Chờ điểm',
});

test('UT-RET-001: rejects the whole Excel import when the same course is already passed or pending', () => {
  const imported = [course('excel-1', 'sem_hk1_2627', 'pending')];

  for (const status of ['passed', 'pending']) {
    const blocker = getCourseImportBlocker(
      [course('existing', 'sem_hk1_2526', status)],
      imported
    );

    assert.ok(blocker);
    assert.equal(blocker.preview.kind, 'blocked');
  }
});

test('UT-RET-002: allows an F course to be retaken but rejects another duplicate attempt in the same import', () => {
  const failed = course('failed-attempt', 'sem_hk1_2526', 'failed');
  const retake = course('excel-1', 'sem_hk1_2627', 'pending');
  const duplicateRetake = course('excel-2', 'sem_hk2_2627', 'pending');

  assert.equal(getCourseImportBlocker([failed], [retake]), null);

  const blocker = getCourseImportBlocker([failed], [retake, duplicateRetake]);
  assert.ok(blocker);
  assert.equal(blocker.preview.reason, 'studying');
});

test('UT-RET-003: keeps the earlier result in CPA until the retake has a final grade', () => {
  const failed = { ...course('first', 'sem_hk1_2526', 'failed'), credits: 3, total: '3.50' };
  const retake = { ...course('second', 'sem_hk1_2627', 'pending'), credits: 3, retakeOf: failed.id, total: '--' };
  const other = { id: 'another', credits: 3, total: '9.00', status: 'passed' };
  assert.deepEqual(getCpaCourses([failed, retake, other]), [failed, other]);
  assert.equal(calcSemesterStats(getCpaCourses([failed, retake, other])).gpa, 2);
  assert.deepEqual(getCpaCourses([failed, { ...retake, status: 'passed' }]), [failed]);

  const gradedRetake = { ...retake, status: 'passed', total: '8.00' };
  assert.deepEqual(getCpaCourses([failed, gradedRetake, other]), [gradedRetake, other]);
  assert.equal(calcSemesterStats(getCpaCourses([failed, gradedRetake, other])).gpa, 3.75);
});


test('UT-RET-004: matches course attempts regardless of Vietnamese diacritics and letter case', () => {
  const attempts = [
    course('old', 'sem_hk1_2526', 'failed'),
    { ...course('new', 'sem_hk1_2627', 'failed'), name: 'CONG NGHE WEB', attemptNo: 2 },
  ];
  assert.equal(getCourseNameKey(' Công nghệ   Web '), 'cong nghe web');
  assert.deepEqual(getCourseAttempts(attempts, 'Công nghệ Web').map((item) => item.id), ['new', 'old']);
});

test('UT-RET-005: increments attempt number after the highest existing attempt', () => {
  const attempts = [
    { ...course('attempt-1', 'sem_hk1_2526', 'failed'), attemptNo: 1 },
    { ...course('attempt-2', 'sem_hk2_2526', 'failed'), attemptNo: 2 },
    { ...course('attempt-3', 'sem_hk1_2627', 'failed'), attemptNo: 3 },
  ];
  assert.equal(getNextAttemptNo(attempts, 'Công nghệ Web'), 4);
});

test('UT-RET-006: offers the next retake attempt after the latest failed attempt', () => {
  const attempts = [
    { ...course('attempt-1', 'sem_hk1_2526', 'failed'), attemptNo: 1 },
    { ...course('attempt-2', 'sem_hk2_2526', 'failed'), attemptNo: 2 },
  ];
  const preview = getAddCoursePreview({ courses: attempts, name: 'Công nghệ Web', semesterId: 'sem_hk1_2627' });
  assert.equal(preview.kind, 'retake');
  assert.equal(preview.attemptNo, 3);
  assert.equal(preview.latest.id, 'attempt-2');
});

test('UT-RET-007: a completed later retake replaces the full prior retake chain in CPA', () => {
  const first = { ...course('attempt-1', 'sem_hk1_2425', 'failed'), attemptNo: 1, credits: 3, total: '3.0' };
  const second = { ...course('attempt-2', 'sem_hk1_2526', 'failed'), attemptNo: 2, retakeOf: 'attempt-1', credits: 3, total: '3.5' };
  const third = { ...course('attempt-3', 'sem_hk1_2627', 'passed'), attemptNo: 3, retakeOf: 'attempt-2', credits: 3, total: '8.0' };
  assert.deepEqual(getCpaCourses([first, second, third]).map((item) => item.id), ['attempt-3']);
});


test('UT-RET-008: treats a course with no previous attempt as a new first attempt', () => {
  const preview = getAddCoursePreview({ courses: [], name: 'Công nghệ Web', semesterId: 'sem_hk1_2627' });
  assert.equal(preview.kind, 'new');
  assert.deepEqual(getCourseAttempts([], 'Công nghệ Web'), []);
});

test('UT-RET-009: blocks adding the same course again in the same semester', () => {
  const existing = course('existing', 'sem_hk1_2627', 'failed');
  const preview = getAddCoursePreview({ courses: [existing], name: 'Công nghệ Web', semesterId: 'sem_hk1_2627' });
  assert.equal(preview.kind, 'blocked');
  assert.equal(preview.reason, 'same-semester');
});
