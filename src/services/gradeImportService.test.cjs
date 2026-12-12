require('@babel/register')({ presets: ['babel-preset-expo'] });

const assert = require('node:assert/strict');
const test = require('node:test');
const { calcSemesterStats } = require('./gradeService');
const {
  applyImportedGrades,
  buildCourseFromImportRow,
  parseGradeSheet,
  readGradeImportRows,
  getImportedSubjectIds,
  getImportRowGradePreview,
} = require('./gradeImportService');

test('imports a UniGrade CSV with a UTF-8 BOM and escaped Vietnamese course names', () => {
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

test('validates semicolon-separated CSV and accepts a comma decimal score', () => {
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

const HEADER_5 = ['Học kỳ', 'Tên môn học', 'Số TC', 'Trọng số', 'Điểm'];
const headerWith = (gradeHeader) => ['Học kỳ', 'Tên môn học', 'Số TC', 'Trọng số', gradeHeader];
const FORMULA = '[CC]*0.1+[GK]*0.3+[CK]*0.6';

test('derives the 10-point total from an imported 4-point grade', () => {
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

test('derives a failing total from an imported letter grade', () => {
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

test('derives the 10-point total for a newly imported course with a 4-point grade', () => {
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

test('prefers weighted component grades over conflicting imported totals and letters', () => {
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

test('calculates a new course total from components when imported totals conflict', () => {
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

test('corrects reversed GK and CK columns when the swapped scores match Excel total', () => {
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

test('calculates existing-course totals from components when Excel has no total scale columns', () => {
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

test('calculates new-course totals from components when Excel has no total scale columns', () => {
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

test('updates only present scores for a name or course code that uniquely identifies a course', () => {
  const original = { ...existingCourse, courseCode: 'CSDL-01', cc: '7.2', ck: '9' };
  const result = parseGradeSheet([
    ['Tên môn học', 'GK', 'Giảng viên', 'CK'],
    [original.name, '8,5', 'Bỏ qua cột này', ''],
    ['', '', 'Hàng không chứa dữ liệu UniGrade'],
  ], [original]);
  const [updated] = applyImportedGrades([original], result);
  assert.equal(updated.cc, '7.2');
  assert.equal(updated.gk, '8.5');
  assert.equal(updated.ck, '9');
  assert.equal(updated.credits, 3);
  assert.deepEqual(result.rowsToAssign, []);

  const codeOnly = parseGradeSheet([['Mã môn học', 'GK'], ['CSDL-01', '0']], [original]);
  assert.deepEqual(codeOnly.gradesBySubject.get(original.id), { gk: '0.0' });
});

test('creates a pending course from a name only once a semester is supplied', () => {
  const rows = [['Tên môn', 'Ghi chú'], ['Môn mới', 'Bỏ qua']];
  const initial = parseGradeSheet(rows, []);
  assert.equal(initial.rowsToAssign[0].rowNumber, 2);
  assert.equal(initial.rowsToAssign[0].needsCourse, false);
  const [row] = parseGradeSheet(rows, [], { fallbackSemester: 'HK2 (2025–2026)' }).newCourses;
  const course = buildCourseFromImportRow(row, { id: 'sem_hk2_2526', rawName: 'Học kỳ 2', year: '2025-2026' });
  assert.equal(course.name, 'Môn mới');
  assert.equal(course.credits, 0);
  assert.equal(course.status, 'pending');
  assert.equal(course.ck, 'Chưa nhập');
});

test('allows selecting an existing course or naming a new one for score-only rows', () => {
  const rows = [['CC', 'GK', 'CK'], [8, 9, 7], [], [2, '', 5], [7, 8, 9], [3, '8abc', 8]];
  const initial = parseGradeSheet(rows, [existingCourse]);
  assert.deepEqual(initial.rowsToAssign.map((row) => row.rowNumber), [2, 4, 5]);
  const result = parseGradeSheet(rows, [existingCourse], {
    fallbackSemester: 'HK1 (2025-2026)',
    assignments: { 2: { subjectId: existingCourse.id }, 4: { name: 'Môn thứ hai' } },
  });
  assert.deepEqual(result.gradesBySubject.get(existingCourse.id), { cc: '8.0', gk: '9.0', ck: '7.0' });
  assert.equal(result.newCourses[0].name, 'Môn thứ hai');
  assert.deepEqual(result.rowsToAssign.map((row) => row.rowNumber), [5]);
  assert.deepEqual(result.invalidRows, [{ rowNumber: 6, fields: ['GK'] }]);
});

test('only uses a fallback semester for the rows that needed assignment', () => {
  const rows = [['Tên môn', 'CK'], [existingCourse.name, 8], ['Môn mới', 6]];
  const result = parseGradeSheet(rows, [existingCourse], {
    fallbackSemester: 'HK2 (2025-2026)',
    fallbackRowNumbers: new Set([3]),
  });
  assert.deepEqual(result.gradesBySubject.get(existingCourse.id), { ck: '8.0' });
  assert.equal(result.newCourses[0].semesterInfo.term, '2');
});

test('applies a recognized weight formula even when no score is present in the file', () => {
  const result = parseGradeSheet([['Tên môn', 'Trọng số'], [existingCourse.name, '[CK]*1']], [existingCourse]);
  assert.ok(getImportedSubjectIds(result).has(existingCourse.id));
  assert.deepEqual(applyImportedGrades([existingCourse], result)[0].weights, { cc: '0', gk: '0', ck: '100' });
});

test('reads merged cells in XLS and XLSX with a blank row and no credit column', () => {
  const { utils, write } = require('xlsx');
  for (const bookType of ['xls', 'xlsx']) {
    const sheet = utils.aoa_to_sheet([
      ['Danh sách'],
      ['Học kỳ', 'Tên môn', '', 'GK'],
      ['HK2 (2025-2026)', 'Môn gộp ô', '', 7.5],
      [],
      ['HK2 (2025-2026)', 'Môn khác'],
    ]);
    sheet['!merges'] = [utils.decode_range('B2:C2'), utils.decode_range('B3:C3')];
    const workbook = utils.book_new();
    utils.book_append_sheet(workbook, sheet, 'Điểm');
    const rows = readGradeImportRows(write(workbook, { type: 'buffer', bookType }), 'buffer');
    const result = parseGradeSheet(rows, []);
    assert.deepEqual(result.newCourses.map(({ name, gk }) => [name, gk]), [
      ['Môn gộp ô', '7.5'], ['Môn khác', null],
    ]);
  }
});

test('uses manually assigned column headings and preserves row numbers for a headerless file', () => {
  const rows = [['CC', 'GK', 'CK'], [8, 9, 7], [7, '', 6]];
  const result = parseGradeSheet(rows, [], { rowOffset: 1, headerOverride: 0 });
  assert.deepEqual(result.rowsToAssign.map(({ rowNumber }) => rowNumber), [1, 2]);
});

test('accepts the original template', () => {
  const result = parseGradeSheet(
    [HEADER_5, ['Học kỳ 1 (2025 - 2026)', existingCourse.name, '3', FORMULA, '8']],
    [existingCourse]
  );
  assert.equal(result.headerRowIndex, 0);
  assert.equal(result.total10BySubject.get(existingCourse.id), 8);
});

test('rejects every field in a malformed row before it can overwrite an earlier valid row', () => {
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

test('preserves component precision and derives outcome consistently from the rounded 10-point total', () => {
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

test('shows an imported course result only once explicit weights are available', () => {
  const headers = ['Tên môn', 'Học kỳ', 'CC', 'GK', 'CK'];
  const values = ['Lý thuyết nhiệt', '2/2025-2026', 8, 8.5, 9];
  const gradeOnly = parseGradeSheet([headers, values], []);
  assert.equal(gradeOnly.newCourses.length, 0);
  assert.equal(getImportRowGradePreview(gradeOnly.rowsToAssign[0]).total, null);

  const weighted = parseGradeSheet([
    ['CC', 'GK', 'CK', 'Trọng số CC', 'Trọng số GK', 'Trọng số CK'],
    [8, 8.5, 9, '20%', '20%', '60%'],
  ], []);
  const preview = getImportRowGradePreview(weighted.rowsToAssign[0]);
  assert.equal(preview.total, 8.7);
  assert.equal(preview.grade.point, 3.7);
});
