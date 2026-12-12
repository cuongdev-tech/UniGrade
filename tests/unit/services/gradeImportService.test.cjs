require('../../babel-register.cjs');

const assert = require('node:assert/strict');
const test = require('node:test');
const { calcSemesterStats } = require('../../../src/services/gradeService');
const {
  applyImportedGrades,
  buildCourseFromImportRow,
  parseGradeSheet,
  readGradeImportRows,
  parseSemesterLabel,
  parseGradeFormula,
} = require('../../../src/services/gradeImportService');

test('UT-IMP-001: imports a UniGrade CSV with a UTF-8 BOM and escaped Vietnamese course names', () => {
  const csv = [
    '\uFEFFKỳ/Năm học,Tên môn học,Số TC,Công thức điểm,CC,GK,CK,Thang 10,Thang 4,Chữ',
    '"Học kỳ 2 (2025-2026)","Đọc, ghi ""dữ liệu""","2","[CK]*1","","","8.5","8.50","3.7","A"',
  ].join('\r\n');
  const result = parseGradeSheet(readGradeImportRows(csv, 'string'), []);

  assert.deepEqual(result.invalidRows, []);
  assert.equal(result.newCourses.length, 1);
  const [course] = result.newCourses;
  assert.equal(course.name, 'Đọc, ghi "dữ liệu"');
  assert.deepEqual(course.weights, { cc: '0', gk: '0', ck: '100' });
  assert.equal(course.total10, 8.5);
});

test('UT-IMP-002: validates semicolon-separated CSV and accepts a comma decimal score', () => {
  const csv = [
    'Học kỳ;Tên môn;Số TC;Trọng số;CK',
    'HK2 (2025-2026);Cơ sở dữ liệu;3;[CK]*1;8,5',
    'HK2 (2025-2026);Mạng máy tính;3;[CK]*1;8abc',
  ].join('\n');
  const result = parseGradeSheet(readGradeImportRows(csv, 'string'), []);

  assert.equal(result.newCourses.length, 1);
  assert.equal(result.newCourses[0].ck, '8.5');
  assert.deepEqual(result.invalidRows, [{ rowNumber: 3, fields: ['CK'] }]);
});

const existingCourse = {
  id: 'course-1',
  name: 'Cơ sở dữ liệu',
  semester: 'Học kỳ 1 (2025-2026)',
  sem: 'sem_hk1_2526',
  credits: 3,
  weights: { cc: '10', gk: '30', ck: '60' },
  cc: 'Chưa nhập',
  gk: 'Chưa nhập',
  ck: 'Chưa nhập',
  total: '--',
  status: 'pending',
  badge: 'Chờ nhập điểm',
};

// File hợp lệ phải có đủ 5 cột: Học kỳ, Tên môn, Số TC, Trọng số, Điểm.
const HEADER_5 = ['Học kỳ', 'Tên môn học', 'Số TC', 'Trọng số', 'Điểm'];
const headerWith = (gradeHeader) => ['Học kỳ', 'Tên môn học', 'Số TC', 'Trọng số', gradeHeader];
const FORMULA = '[CC]*0.1+[GK]*0.3+[CK]*0.6';

test('UT-IMP-003: derives the 10-point total from an imported 4-point grade', () => {
  const result = parseGradeSheet(
    [headerWith('Thang 4'), ['Học kỳ 1 (2025 - 2026)', 'Cơ sở dữ liệu', '3', FORMULA, '3.7']],
    [existingCourse]
  );
  assert.notEqual(result.headerRowIndex, -1);
  const [updated] = applyImportedGrades([existingCourse], result);

  assert.equal(updated.total, '8.50');
  assert.equal(updated.status, 'passed');
  assert.ok(Math.abs(calcSemesterStats([updated]).gpa - 3.7) < 1e-9);
});

test('UT-IMP-004: derives a failing total from an imported letter grade', () => {
  const result = parseGradeSheet(
    [headerWith('Điểm chữ'), ['Học kỳ 1 (2025 - 2026)', 'Cơ sở dữ liệu', '3', FORMULA, 'F']],
    [existingCourse]
  );
  assert.notEqual(result.headerRowIndex, -1);
  const [updated] = applyImportedGrades([existingCourse], result);

  assert.equal(updated.total, '0.00');
  assert.equal(updated.status, 'failed');
  assert.equal(calcSemesterStats([updated]).gpa, 0);
});

test('UT-IMP-005: derives the 10-point total for a newly imported course with a 4-point grade', () => {
  const result = parseGradeSheet(
    [headerWith('Thang 4'), ['Học kỳ 1 (2025 - 2026)', 'Môn mới', '3', FORMULA, '3.5']],
    []
  );
  assert.notEqual(result.headerRowIndex, -1);
  const imported = buildCourseFromImportRow(result.newCourses[0], {
    id: 'sem_hk1_2526',
    rawName: 'Học kỳ 1',
    year: '2025 - 2026',
    status: 'Đang học',
  });

  assert.equal(imported.total, '8.00');
  assert.equal(imported.status, 'passed');
  assert.ok(Math.abs(calcSemesterStats([imported]).gpa - 3.5) < 1e-9);
});

test('UT-IMP-006: prefers weighted component grades over conflicting imported totals and letters', () => {
  const result = {
    gradesBySubject: new Map([['course-1', { cc: '8', gk: '9', ck: '5.4' }]]),
    weightsBySubject: new Map([['course-1', { cc: '20', gk: '20', ck: '60' }]]),
    total10BySubject: new Map([['course-1', 8.1]]),
    total4BySubject: new Map([['course-1', 3.5]]),
    letterBySubject: new Map([['course-1', 'B+']]),
  };
  const [updated] = applyImportedGrades([existingCourse], result);

  assert.equal(updated.total, '6.64');
  assert.equal(updated.badge, 'C+ (2.5)');
  assert.equal(updated.status, 'passed');
});

test('UT-IMP-007: calculates a new course total from components when imported totals conflict', () => {
  const imported = buildCourseFromImportRow({
    name: 'Môn mới',
    credits: 3,
    weights: { cc: '20', gk: '20', ck: '60' },
    cc: '8',
    gk: '9',
    ck: '5.4',
    total10: 8.1,
    total4: 3.5,
    letter: 'B+',
  }, {
    id: 'sem_hk1_2526',
    rawName: 'Học kỳ 1',
    year: '2025 - 2026',
    status: 'Đang học',
  });

  assert.equal(imported.total, '6.64');
  assert.equal(imported.badge, 'C+ (2.5)');
  assert.equal(imported.status, 'passed');
});

test('UT-IMP-008: corrects reversed GK and CK columns when the swapped scores match Excel total', () => {
  const rows = [
    ['Kỳ/Năm học', 'Tên môn học', 'Số TC', 'Công thức điểm', 'BT', 'QT', 'GK', 'CK', 'Thang 10', 'Thang 4', 'Chữ'],
    ['2/2025-2026', 'Công nghệ Web', '2', '[GK]*0.20+[BT]*0.20+[CK]*0.60', '8', '', '9', '5.4', '8.1', '3.5', 'B+'],
  ];
  const result = parseGradeSheet(rows, []);
  const imported = buildCourseFromImportRow(result.newCourses[0], {
    id: 'sem_hk2_2526',
    rawName: 'Học kỳ 2',
    year: '2025 - 2026',
    status: 'Đang học',
  });

  assert.equal(imported.gk, '5.4');
  assert.equal(imported.ck, '9.0');
  assert.equal(imported.total, '8.08');
  assert.equal(imported.badge, 'B+ (3.5)');
});

test('UT-IMP-009: calculates existing-course totals from components when Excel has no total scale columns', () => {
  const rows = [
    ['Kỳ/Năm học', 'Tên môn học', 'Số TC', 'Công thức điểm', 'BT', 'GK', 'CK'],
    ['1/2025-2026', 'Cơ sở dữ liệu', '3', '[BT]*0.10+[GK]*0.30+[CK]*0.60', '9', '8', '7'],
  ];
  const result = parseGradeSheet(rows, [existingCourse]);
  const [updated] = applyImportedGrades([existingCourse], result);

  assert.equal(result.total10BySubject.size, 0);
  assert.equal(result.total4BySubject.size, 0);
  assert.equal(updated.total, '7.50');
  assert.equal(updated.badge, 'B (3.0)');
});

test('UT-IMP-010: calculates new-course totals from components when Excel has no total scale columns', () => {
  const rows = [
    ['Kỳ/Năm học', 'Tên môn học', 'Số TC', 'Công thức điểm', 'BT', 'GK', 'CK'],
    ['1/2025-2026', 'Môn mới', '3', '[BT]*0.10+[GK]*0.30+[CK]*0.60', '9', '8', '7'],
  ];
  const result = parseGradeSheet(rows, []);
  const imported = buildCourseFromImportRow(result.newCourses[0], {
    id: 'sem_hk1_2526',
    rawName: 'Học kỳ 1',
    year: '2025 - 2026',
    status: 'Đang học',
  });

  assert.equal(imported.total, '7.50');
  assert.equal(imported.badge, 'B (3.0)');
});

// ---------- Chấp nhận thiếu cột; chỉ xử lý/gán môn khi đủ thông tin cần thiết ----------
test('UT-IMP-011: accepts a sheet without the Học kỳ column and infers semester from the matched course', () => {
  const result = parseGradeSheet(
    [['Tên môn học', 'Số TC', 'Trọng số', 'Điểm'], ['Cơ sở dữ liệu', '3', FORMULA, '8']],
    [existingCourse]
  );

  assert.equal(result.headerRowIndex, 0);
  assert.deepEqual(result.invalidRows, []);
  assert.deepEqual(result.rowsToAssign, []);
  assert.equal(result.creditsBySubject.get(existingCourse.id), 3);
  assert.equal(result.total10BySubject.get(existingCourse.id), 8);

  const [updated] = applyImportedGrades([existingCourse], result);
  assert.equal(updated.total, '8.00');
});

test('UT-IMP-012: accepts a sheet without the Tên môn column and matches an existing course by course code', () => {
  const courseWithCode = { ...existingCourse, courseCode: 'DB01' };
  const result = parseGradeSheet(
    [['Học kỳ', 'Mã môn', 'Số TC', 'Trọng số', 'Điểm'],
      ['Học kỳ 1 (2025 - 2026)', 'DB01', '3', FORMULA, '8']],
    [courseWithCode]
  );

  assert.equal(result.headerRowIndex, 0);
  assert.deepEqual(result.invalidRows, []);
  assert.deepEqual(result.rowsToAssign, []);
  assert.equal(result.total10BySubject.get(courseWithCode.id), 8);

  const [updated] = applyImportedGrades([courseWithCode], result);
  assert.equal(updated.total, '8.00');
});

test('UT-IMP-013: accepts a sheet without the Số TC column and preserves existing credits', () => {
  const result = parseGradeSheet(
    [['Học kỳ', 'Tên môn học', 'Trọng số', 'Điểm'],
      ['Học kỳ 1 (2025 - 2026)', 'Cơ sở dữ liệu', FORMULA, '8']],
    [existingCourse]
  );

  assert.equal(result.headerRowIndex, 0);
  assert.deepEqual(result.invalidRows, []);
  assert.equal(result.creditsBySubject.has(existingCourse.id), false);
  assert.equal(result.total10BySubject.get(existingCourse.id), 8);

  const [updated] = applyImportedGrades([existingCourse], result);
  assert.equal(updated.credits, existingCourse.credits);
  assert.equal(updated.total, '8.00');
});

test('UT-IMP-014: accepts a sheet without the Trọng số column and preserves existing weights', () => {
  const result = parseGradeSheet(
    [['Học kỳ', 'Tên môn học', 'Số TC', 'Điểm'],
      ['Học kỳ 1 (2025 - 2026)', 'Cơ sở dữ liệu', '3', '8']],
    [existingCourse]
  );

  assert.equal(result.headerRowIndex, 0);
  assert.deepEqual(result.invalidRows, []);
  assert.equal(result.weightsBySubject.has(existingCourse.id), false);
  assert.equal(result.total10BySubject.get(existingCourse.id), 8);

  const [updated] = applyImportedGrades([existingCourse], result);
  assert.deepEqual(updated.weights, existingCourse.weights);
  assert.equal(updated.total, '8.00');
});

test('UT-IMP-015: accepts a sheet without grade columns and does not replace existing grades with blanks', () => {
  const result = parseGradeSheet(
    [['Học kỳ', 'Tên môn học', 'Số TC', 'Trọng số'],
      ['Học kỳ 1 (2025 - 2026)', 'Cơ sở dữ liệu', '3', FORMULA]],
    [existingCourse]
  );

  assert.equal(result.headerRowIndex, 0);
  assert.deepEqual(result.invalidRows, []);
  assert.deepEqual(result.gradesBySubject.get(existingCourse.id) || {}, {});
  assert.equal(result.weightsBySubject.has(existingCourse.id), true);

  const [updated] = applyImportedGrades([existingCourse], result);
  assert.equal(updated.cc, 'Chưa nhập');
  assert.equal(updated.gk, 'Chưa nhập');
  assert.equal(updated.ck, 'Chưa nhập');
  assert.equal(updated.credits, existingCourse.credits);
});

test('UT-IMP-016: accepts rows missing both semester and course name and queues them for course assignment', () => {
  const result = parseGradeSheet(
    [['Số TC', 'Trọng số', 'Điểm'], ['3', FORMULA, '8']],
    [],
    { fallbackSemester: 'Học kỳ 1 (2025 - 2026)' }
  );

  assert.equal(result.headerRowIndex, 0);
  assert.deepEqual(result.invalidRows, []);
  assert.equal(result.newCourses.length, 0);
  assert.equal(result.rowsToAssign.length, 1);
  assert.equal(result.rowsToAssign[0].name, '');
  assert.equal(result.rowsToAssign[0].needsCourse, true);
  assert.equal(result.rowsToAssign[0].credits, 3);
  assert.deepEqual(result.rowsToAssign[0].weights, { cc: '10', gk: '30', ck: '60' });
  assert.equal(result.rowsToAssign[0].total10, 8);
  assert.equal(result.rowsToAssign[0].semesterInfo.canonical, 'hocky120252026');
});

test('UT-IMP-017: returns an empty parse result when no recognized header is present', () => {
  const result = parseGradeSheet(
    [['Cột không hợp lệ', 'Thông tin khác'], ['Giá trị 1', 'Giá trị 2']],
    [existingCourse]
  );

  assert.equal(result.headerRowIndex, -1);
  assert.deepEqual(result.newCourses, []);
  assert.deepEqual(result.rowsToAssign, []);
  assert.deepEqual(result.invalidRows, []);
  assert.equal(result.skippedRows, 0);
});

test('UT-IMP-018: rejects every field in a malformed row before it can overwrite an earlier valid row', () => {
  const term = 'HK1 (2025-2026)';
  const name = existingCourse.name;
  const result = parseGradeSheet([
    ['Học kỳ', 'Tên môn học', 'Số TC', 'Trọng số', 'CC', 'QT', 'GK', 'CK', 'Thang 10', 'Thang 4', 'Chữ'],
    [term, name, '3', FORMULA, '8'],
    [term, name, '4', FORMULA, '9', '', '20'],
    [term, name, '3abc', FORMULA, '9'],
    [term, name, '4', FORMULA, '8abc'],
    [term, name, '4', FORMULA, '9', '8xyz'],
    ['HK1 (2026-2035)', name, '4', FORMULA, '9'],
    [term, name, '4', '[CK]*1+garbage', '9'],
    [term, name, '4', FORMULA, '9', '', '', '', '8abc', '4abc', 'A xyz'],
    [term, name, '21', FORMULA, '9'],
  ], [existingCourse]);

  assert.equal(result.skippedRows, 8);
  assert.deepEqual(result.invalidRows.map(({ fields }) => fields), [
    ['GK'], ['Số TC'], ['CC/QT/BT'], ['CC/QT/BT'], ['Học kỳ'],
    ['Trọng số'], ['Điểm chữ', 'Thang 10', 'Thang 4'], ['Số TC'],
  ]);
  assert.equal(result.newCourses.length, 0);
  assert.equal(result.creditsBySubject.get(existingCourse.id), 3);
  assert.deepEqual(result.gradesBySubject.get(existingCourse.id), { cc: '8.0' });
  assert.equal(existingCourse.cc, 'Chưa nhập');
});

test('UT-IMP-019: preserves component precision and derives outcome consistently from the rounded 10-point total', () => {
  const [existing] = applyImportedGrades([existingCourse], parseGradeSheet([
    ['Học kỳ', 'Tên môn học', 'Số TC', 'Trọng số', 'Điểm', 'Thang 4', 'Chữ'],
    ['HK1 (2025-2026)', existingCourse.name, '3', FORMULA, '3,995', '3.7', 'A'],
  ], [existingCourse]));
  assert.equal(existing.total, '4.00');
  assert.equal(existing.badge, 'D (1.0)');
  assert.equal(existing.status, 'passed');
  assert.equal(calcSemesterStats([existing]).gpa, 1);

  const [component] = applyImportedGrades([existingCourse], parseGradeSheet([
    headerWith('CC'),
    ['HK1 (2025-2026)', existingCourse.name, '3', '[CC]*100%', '8.49'],
  ], [existingCourse]));
  assert.equal(component.cc, '8.49');
  assert.equal(component.total, '8.49');
  assert.equal(component.badge, 'B+ (3.5)');
});


test('UT-IMP-020: rejects malformed academic-year ranges and unsupported semester numbers', () => {
  assert.equal(parseSemesterLabel('HK1 (2025-2027)'), null);
  assert.equal(parseSemesterLabel('HK0 (2025-2026)'), null);
  assert.equal(parseSemesterLabel('HK1 (2025-2026)').year, '2025-2026');
});

test('UT-IMP-021: rejects unknown formula tokens and accepts supported CC aliases', () => {
  assert.equal(parseGradeFormula('[GK]*0.2+[UNKNOWN]*0.2+[CK]*0.6'), null);
  assert.deepEqual(parseGradeFormula('[GK]*0.2+[BT]*0.2+[CK]*0.6'), {
    weights: { cc: '20', gk: '20', ck: '60' },
    ccTokens: ['bt'],
  });
});

test('UT-IMP-022: returns an empty parse result for an empty sheet or a header-only sheet', () => {
  const empty = parseGradeSheet([], []);
  assert.equal(empty.headerRowIndex, -1);
  assert.deepEqual(empty.newCourses, []);
  const headerOnly = parseGradeSheet([HEADER_5], []);
  assert.equal(headerOnly.headerRowIndex, 0);
  assert.deepEqual(headerOnly.newCourses, []);
  assert.deepEqual(headerOnly.invalidRows, []);
});


test('UT-IMP-023: parses percentage-form formulas into normalized component weights', () => {
  assert.deepEqual(parseGradeFormula('[CC]*10%+[GK]*30%+[CK]*60%'), {
    weights: { cc: '10', gk: '30', ck: '60' },
    ccTokens: ['cc'],
  });
});
