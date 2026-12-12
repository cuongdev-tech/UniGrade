// Tầng Service: dự báo điểm thành phần còn thiếu (What-if).
import { getCourseWeightTotal, parseDecimalValue, parseGradeValue } from './gradeService';

export const getRemainingFinalWeight = (weights = {}) =>
  Math.max(0, 100 - (parseDecimalValue(weights.cc) ?? 0) - (parseDecimalValue(weights.gk) ?? 0));

export const getForecastComponents = (course) => {
  const weights = { ...course.weights };
  // Dữ liệu cũ có thể chỉ lưu trọng số CC và GK.
  if (String(weights.ck ?? '').trim() === '') weights.ck = getRemainingFinalWeight(weights);
  if (getCourseWeightTotal(weights) !== 100) return [];

  return ['cc', 'gk', 'ck'].map((field) => ({
    field,
    weight: parseDecimalValue(weights[field]) ?? 0,
    score: parseGradeValue(course[field]),
  }));
};

const isMissingComponent = ({ weight, score }) => weight > 0 && score === null;

export const getForecastEligibleCourses = (courses, semesters) => {
  const openSemesterIds = new Set(semesters.filter((semester) => semester.status !== 'Hoàn thành').map((semester) => semester.id));
  return courses.filter((course) =>
    openSemesterIds.has(course.sem) && course.status === 'pending' &&
    parseGradeValue(course.total) === null && getForecastComponents(course).some(isMissingComponent)
  );
};

export const getWhatIfForecast = ({ targetTen, ...course }) => {
  const components = getForecastComponents(course);
  const missingComponents = components.filter(isMissingComponent);
  const missingComponent = missingComponents.length === 1 ? missingComponents[0] : null;
  const target = parseGradeValue(targetTen);
  const knownScore = components.reduce((sum, { score, weight }) => sum + (score ?? 0) * weight, 0);
  const requiredScore = missingComponent && target !== null
    ? (target * 100 - knownScore) / missingComponent.weight
    : null;

  return {
    ckWeight: components[2]?.weight ?? 0,
    missingComponents,
    missingComponent,
    hasEnoughComponents: missingComponent !== null,
    requiredScore,
    isFeasible: requiredScore !== null && Number.isFinite(requiredScore) && requiredScore <= 10,
    isAlreadyEnough: requiredScore !== null && Number.isFinite(requiredScore) && requiredScore < 0,
  };
};
