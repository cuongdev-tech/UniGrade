require('../../babel-register.cjs');

const assert = require('node:assert/strict');
const test = require('node:test');
const { createAuthHarness } = require('../../helpers/viewModelHarness.cjs');

function prepareSemesterForm(h, { name = 'Học kỳ 1', year = '2026 - 2027', semesters = [], profile = {} } = {}) {
  let vm = h.render();
  vm.setFirebaseUser({ uid: 'test-user' });
  vm.setSemesters(semesters);
  vm.setProfile(profile);
  vm.setNewSemesterName(name);
  vm.setNewSemesterYear(year);
  return h.render();
}

test('UT-SEM-VM-001: rejects a semester year whose end year is not the following year', async () => {
  const h = createAuthHarness();
  const vm = prepareSemesterForm(h, { year: '2025 - 2027' });
  await vm.createSemester();
  assert.equal(h.calls.createSemesterRecord.length, 0);
  assert.match(h.render().semesterFormError, /YYYY - YYYY/);
});

test('UT-SEM-VM-002: blocks a duplicate semester name and academic year', async () => {
  const h = createAuthHarness();
  const vm = prepareSemesterForm(h, {
    name: 'học kỳ 1',
    year: '2026-2027',
    semesters: [{ id: 'existing', rawName: 'Học kỳ 1', year: '2026 - 2027' }],
  });
  await vm.createSemester();
  assert.equal(h.calls.createSemesterRecord.length, 0);
  assert.equal(h.render().semesterFormError, 'Học kỳ này đã tồn tại trong danh sách.');
});

test('UT-SEM-VM-003: enforces the configured maximum number of semesters', async () => {
  const h = createAuthHarness();
  const vm = prepareSemesterForm(h, {
    name: 'Học kỳ 2',
    year: '2027 - 2028',
    semesters: [{ id: 'existing', rawName: 'Học kỳ 1', year: '2026 - 2027' }],
    profile: { totalProgramSemesters: 1 },
  });
  await vm.createSemester();
  assert.equal(h.calls.createSemesterRecord.length, 0);
  assert.equal(h.render().semesterFormError, 'Chương trình đã đủ 1 học kỳ.');
});
