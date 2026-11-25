require('../../babel-register.cjs');

const assert = require('node:assert/strict');
const test = require('node:test');
const {
  calcCourseTotal,
  calcSemesterStats,
  clearZeroWeightGrades,
  getGradeLetter,
  isGradeValueInvalid,
  parseCourseCredits,
  parseTargetGpa,
  reconcileGkCkOrder,
} = require('../../../src/services/gradeService');

test('UT-GRADE-001: clears scores for zero-weight components while retaining enabled component grades', () => {
  const grades = { cc: '9', gk: '8', ck: '7' };
  const weights = { cc: '0', gk: '30', ck: '70' };

  assert.deepEqual(clearZeroWeightGrades(grades, weights), { cc: '', gk: '8', ck: '7' });
  assert.equal(calcCourseTotal(clearZeroWeightGrades(grades, weights), weights), 7.3);
});

test('UT-GRADE-002: keeps entered scores when all component weights are positive', () => {
  const grades = { cc: '9', gk: '8', ck: '7' };
  const weights = { cc: '10', gk: '30', ck: '60' };

  assert.deepEqual(clearZeroWeightGrades(grades, weights), grades);
});

test('UT-GRADE-003: swaps GK and CK only when the swapped total matches the official total', () => {
  const result = reconcileGkCkOrder(
    { cc: '8', gk: '9', ck: '5.4' },
    { cc: '20', gk: '20', ck: '60' },
    '8.1'
  );

  assert.equal(result.swapped, true);
  assert.deepEqual(result.grades, { cc: '8', gk: '5.4', ck: '9' });
  assert.ok(Math.abs(result.total - 8.08) < 1e-9);
});

test('UT-GRADE-004: preserves GK and CK when the current total already matches', () => {
  const grades = { cc: '8', gk: '5.4', ck: '9' };
  const result = reconcileGkCkOrder(grades, { cc: '20', gk: '20', ck: '60' }, '8.1');

  assert.equal(result.swapped, false);
  assert.equal(result.grades, grades);
});

test('UT-GRADE-005: uses the rounded 10-point score for the letter, GPA, and earned credits', () => {
  const total = calcCourseTotal({ cc: '3,995' }, { cc: 100, gk: 0, ck: 0 });
  assert.equal(total, 4);
  assert.equal(getGradeLetter(total).letter, 'D');
  assert.equal(getGradeLetter('8.495').letter, 'A');
  assert.equal(getGradeLetter('3.994').status, 'failed');
  const stats = calcSemesterStats([{ total: '3.995', status: 'failed', credits: 3 }]);
  assert.equal(stats.gpa, 1);
  assert.equal(stats.avg10, 4);
  assert.equal(stats.earnedCredits, 3);
  assert.equal(stats.failedCredits, 0);
});

test('UT-GRADE-006: rejects invalid input without coercing it into a grade, course credit, or GPA', () => {
  for (const grade of ['-2', '10.001', '8abc', '8..5', 'Infinity']) {
    assert.equal(isGradeValueInvalid(grade), true);
  }
  assert.equal(isGradeValueInvalid(''), false);
  assert.equal(isGradeValueInvalid('8,5'), false);
  for (const credits of ['', '-2', '99', '20.1', '3abc', '0']) {
    assert.equal(parseCourseCredits(credits), null);
  }
  assert.equal(parseCourseCredits('1'), 1);
  assert.equal(parseCourseCredits('20'), 20);
  for (const gpa of ['', ' ', '0', '-2', '4.01', '3.2abc']) {
    assert.equal(parseTargetGpa(gpa), null);
  }
  assert.equal(parseTargetGpa('4.0'), 4);
  assert.equal(parseTargetGpa('3,25'), 3.25);
});


test('UT-GRADE-007: accepts the minimum and maximum valid 10-point scores', () => {
  const { parseGradeValue } = require('../../../src/services/gradeService');
  assert.equal(parseGradeValue('0'), 0);
  assert.equal(parseGradeValue('10'), 10);
  assert.equal(parseGradeValue('8,5'), 8.5);
});

test('UT-GRADE-008: rejects scores below zero, above ten, and malformed numeric text', () => {
  const { parseGradeValue } = require('../../../src/services/gradeService');
  for (const value of ['-0.01', '10.01', '8abc', '8..5', 'Infinity']) {
    assert.equal(parseGradeValue(value), null, `Expected ${value} to be rejected`);
  }
});

test('UT-GRADE-009: treats a blank score as not entered rather than zero', () => {
  const { parseGradeValue } = require('../../../src/services/gradeService');
  assert.equal(parseGradeValue(''), null);
  assert.equal(isGradeValueInvalid(''), false);
});

test('UT-GRADE-010: rejects component weights whose total is not exactly one hundred', () => {
  const grades = { cc: '8', gk: '7', ck: '9' };
  assert.equal(calcCourseTotal(grades, { cc: 10, gk: 30, ck: 59.99 }), null);
  assert.equal(calcCourseTotal(grades, { cc: 10, gk: 30, ck: 60.01 }), null);
});

test('UT-GRADE-011: rejects negative or over-one-hundred component weights', () => {
  const grades = { cc: '8', gk: '7', ck: '9' };
  assert.equal(calcCourseTotal(grades, { cc: -1, gk: 31, ck: 70 }), null);
  assert.equal(calcCourseTotal(grades, { cc: 10, gk: 30, ck: 101 }), null);
});

test('UT-GRADE-012: calculates a course whose only enabled component has one-hundred-percent weight', () => {
  assert.equal(
    calcCourseTotal({ cc: '', gk: '', ck: '8.25' }, { cc: 0, gk: 0, ck: 100 }),
    8.25
  );
});

test('UT-GRADE-013: calculates a weighted total from CC, GK, and CK', () => {
  assert.equal(
    calcCourseTotal({ cc: '9', gk: '8', ck: '7' }, { cc: 10, gk: 30, ck: 60 }),
    7.5
  );
});

test('UT-GRADE-014: calculates GPA by credit weighting and separates earned and failed credits', () => {
  const stats = calcSemesterStats([
    { status: 'passed', total: '8.5', credits: 3 },
    { status: 'failed', total: '3.5', credits: 1 },
  ]);
  assert.ok(Math.abs(stats.gpa - 2.775) < 1e-12);
  assert.equal(stats.avg10, 7.25);
  assert.equal(stats.earnedCredits, 3);
  assert.equal(stats.failedCredits, 1);
  assert.equal(stats.totalCredits, 4);
});

test('UT-GRADE-015: returns zero averages when no course has a final grade', () => {
  const stats = calcSemesterStats([{ status: 'pending', total: '--', credits: 3 }]);
  assert.equal(stats.gpa, 0);
  assert.equal(stats.avg10, 0);
  assert.equal(stats.gradedCount, 0);
  assert.equal(require('../../../src/services/gradeService').hasFinalSemesterGpa(stats), false);
});
