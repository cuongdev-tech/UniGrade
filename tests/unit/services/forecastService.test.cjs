require('../../babel-register.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const { getRemainingFinalWeight, getWhatIfForecast } = require('../../../src/services/forecastService');

test('UT-FC-001: calculates remaining final-exam weight from CC and GK', () => {
  assert.equal(getRemainingFinalWeight({ cc: '20', gk: '30' }), 50);
  assert.equal(getRemainingFinalWeight({ cc: '0', gk: '0' }), 100);
});

test('UT-FC-002: calculates the required final score for a target total', () => {
  const result = getWhatIfForecast({ cc: '8', gk: '7', weights: { cc: '20', gk: '30' }, targetTen: 8 });
  assert.equal(result.ckWeight, 50);
  assert.equal(result.hasEnoughComponents, true);
  assert.equal(result.requiredScore, 8.6);
  assert.equal(result.isFeasible, true);
});

test('UT-FC-003: supports zero-weight components without requiring their scores', () => {
  const result = getWhatIfForecast({ cc: '', gk: '7', weights: { cc: '0', gk: '50' }, targetTen: 8 });
  assert.equal(result.hasEnoughComponents, true);
  assert.equal(result.requiredScore, 9);
});

test('UT-FC-004: marks impossible targets when required final score exceeds ten', () => {
  const result = getWhatIfForecast({ cc: '2', gk: '3', weights: { cc: '30', gk: '30' }, targetTen: 9 });
  assert.equal(result.requiredScore > 10, true);
  assert.equal(result.isFeasible, false);
});

test('UT-FC-005: returns insufficient data when a weighted component score is missing', () => {
  const result = getWhatIfForecast({ cc: '', gk: '7', weights: { cc: '20', gk: '30' }, targetTen: 8 });
  assert.equal(result.hasEnoughComponents, false);
  assert.equal(result.requiredScore, null);
});


test('UT-FC-006: does not calculate a CK forecast when the remaining CK weight is zero', () => {
  const result = getWhatIfForecast({ cc: '8', gk: '7', weights: { cc: 50, gk: 50 }, targetTen: 8 });
  assert.equal(result.ckWeight, 0);
  assert.equal(result.hasEnoughComponents, false);
  assert.equal(result.requiredScore, null);
  assert.equal(result.isFeasible, false);
});

test('UT-FC-007: treats a required CK score of exactly ten as feasible', () => {
  const result = getWhatIfForecast({ cc: '10', gk: '10', weights: { cc: 20, gk: 30 }, targetTen: 10 });
  assert.equal(result.requiredScore, 10);
  assert.equal(result.isFeasible, true);
});

test('UT-FC-008: identifies a target already achieved before the final exam', () => {
  const result = getWhatIfForecast({ cc: '10', gk: '10', weights: { cc: 40, gk: 40 }, targetTen: 4 });
  assert.equal(result.requiredScore, -20);
  assert.equal(result.isAlreadyEnough, true);
  assert.equal(result.isFeasible, true);
});
