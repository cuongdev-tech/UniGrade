require('@babel/register')({ presets: ['babel-preset-expo'] });

const assert = require('node:assert/strict');
const test = require('node:test');
const { getForecastEligibleCourses, getWhatIfForecast } = require('./forecastService');

test('includes an older open semester even if the newest semester has all final grades', () => {
  const semesters = [
    { id: 'hk1', status: 'Đang học' },
    { id: 'hk2', status: 'Đang học' },
    { id: 'locked', status: 'Hoàn thành' },
  ];
  const base = { status: 'pending', weights: { cc: 20, gk: 20, ck: 60 }, cc: 10, gk: 8.5, ck: null, total: null };
  const eligible = getForecastEligibleCourses([
    { ...base, id: 'gtkt', sem: 'hk1' },
    { ...base, id: 'missing-cc', sem: 'hk1', cc: null },
    { ...base, id: 'graded', sem: 'hk2', status: 'passed', ck: 9, total: 9 },
    { ...base, id: 'locked-course', sem: 'locked' },
    { ...base, id: 'no-final', sem: 'hk1', weights: { cc: 50, gk: 50, ck: 0 } },
  ], semesters);
  assert.deepEqual(eligible.map(({ id }) => id), ['gtkt', 'missing-cc']);
  assert.equal(getWhatIfForecast({ ...eligible[1], targetTen: 8 }).requiredScore, null);
  assert.ok(Number.isFinite(getWhatIfForecast({ ...eligible[0], targetTen: 8 }).requiredScore));
});
