require('../../babel-register.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeCourseName, buildCourseCode, buildCourseId, buildCatalogId, buildForecastId, buildSemesterDocumentId, buildReminderId, compactDocumentId } = require('../../../src/services/courseIdService');

test('UT-ID-001: normalizes Vietnamese course names without diacritics', () => {
  assert.equal(normalizeCourseName('Công nghệ Web'), 'Cong nghe Web');
  assert.equal(buildCourseCode('Công nghệ Web'), 'cnw');
});

test('UT-ID-002: preserves uppercase one-word course codes', () => {
  assert.equal(buildCourseCode('PBL'), 'PBL');
  assert.equal(buildCourseCode('Cơ sở dữ liệu'), 'csdl');
});

test('UT-ID-003: creates course, catalog, semester, forecast and reminder IDs', () => {
  assert.equal(buildCourseId('Công nghệ Web', 'sem_hk2_2526'), 'crs_cnw_2526');
  assert.equal(buildCatalogId('Công nghệ Web'), 'cat_cnw');
  assert.equal(buildSemesterDocumentId('Học kỳ 1', '2026 - 2027'), 'sem_hk1_2627');
  assert.equal(buildForecastId('crs_cnw_2627'), 'fc_crs_cnw_2627');
  assert.equal(buildReminderId('crs_cnw_2627', 'final'), 'rem_cnw_2627_ck');
});

test('UT-ID-004: compacts legacy enrollment IDs', () => {
  assert.equal(compactDocumentId('u_old~copy_1234567890abcdef12345678_crs_cnw_2627'), 'crs_cnw_2627');
});
