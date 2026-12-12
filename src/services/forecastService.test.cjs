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

test('calculates the required score for the only missing weighted component', () => {
  const weights = { cc: 10, gk: 40, ck: 50 };
  const cases = [
    { grades: { cc: null, gk: 9, ck: 9 }, field: 'cc', weight: 10, score: 9 },
    { grades: { cc: 8.5, gk: null, ck: 9.5 }, field: 'gk', weight: 40, score: 8.5 },
    { grades: { cc: 8.5, gk: 9, ck: null }, field: 'ck', weight: 50, score: 9.1 },
  ];
  for (const { grades, field, weight, score } of cases) {
    const forecast = getWhatIfForecast({ ...grades, weights, targetTen: 9 });
    assert.deepEqual(forecast.missingComponent, { field, weight, score: null });
    assert.equal(forecast.requiredScore, score);
    assert.equal(forecast.isFeasible, true);
  }
});

test('offers courses with any weighted score missing and ignores empty zero-weight columns', () => {
  const base = { sem: 'hk1', status: 'pending', total: null };
  const weights = { cc: 0, gk: 100, ck: 0 };
  const courses = [
    { ...base, id: 'only-gk', weights },
    { ...base, id: 'two-missing', weights: { cc: 20, gk: 40, ck: 40 }, cc: 8 },
    { ...base, id: 'complete', weights, gk: 0 },
    { ...base, id: 'invalid-weights', weights: { cc: 10, gk: 40, ck: 30 } },
  ];
  const eligible = getForecastEligibleCourses(courses, [{ id: 'hk1', status: 'Đang học' }]);
  assert.deepEqual(eligible.map(({ id }) => id), ['only-gk', 'two-missing']);
  assert.equal(getWhatIfForecast({ ...eligible[0], targetTen: 9 }).requiredScore, 9);
  const incomplete = getWhatIfForecast({ ...eligible[1], targetTen: 9 });
  assert.deepEqual(incomplete.missingComponents.map(({ field }) => field), ['gk', 'ck']);
  assert.equal(incomplete.requiredScore, null);
});
