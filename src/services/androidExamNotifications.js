import { parseDateTimeInput } from './reminderService';
import { getReminderTypeLabel } from '../constants/config';

export const EXAM_CHANNEL_ID = 'unigrade-exam-reminders';
export const EXAM_ACTION_CATEGORY = 'unigrade-exam-actions';
export const OPEN_EXAM_ACTION = 'open-exam';
export const SNOOZE_EXAM_ACTION = 'snooze-exam';
const PREFIX = 'unigrade:exam:';

export function getExamNotificationData(request) {
  const identifier = request?.identifier;
  if (typeof identifier !== 'string' || !identifier.startsWith(PREFIX)) return null;
  return request.content?.data ?? null;
}

function buildExamNotification(uid, reminder) {
  const alarm = parseDateTimeInput(reminder.alarmDate, reminder.alarmTime);
  const exam = parseDateTimeInput(reminder.date, reminder.time);
  if (reminder.isAcknowledged || !alarm || !exam || alarm >= exam) return null;

  return {
    identifier: `${PREFIX}${uid}:${reminder.id}:${alarm.getTime()}`,
    content: {
      title: `Nhắc thi: ${reminder.courseName}`,
      body: [getReminderTypeLabel(reminder.type), `${reminder.date} ${reminder.time}`, reminder.room]
        .filter(Boolean).join(' • '),
      data: { uid, reminderId: reminder.id, alarmAt: alarm.getTime(), examAt: exam.getTime() },
      categoryIdentifier: EXAM_ACTION_CATEGORY,
      sound: 'default',
    },
    trigger: { date: alarm, channelId: EXAM_CHANNEL_ID },
  };
}

function matchesSchedule(request, desired) {
  const data = getExamNotificationData(request);
  return desired && data?.alarmAt === desired.content.data.alarmAt
    && data?.examAt === desired.content.data.examAt
    && request.content.title === desired.content.title
    && request.content.body === desired.content.body;
}

export async function syncExamNotifications(notifications, { uid, ready, reminders, granted, isCurrent }) {
  const now = Date.now();
  const desired = new Map();
  if (uid && ready) {
    for (const reminder of reminders) {
      const request = buildExamNotification(uid, reminder);
      if (request && request.content.data.examAt > now) desired.set(request.identifier, request);
    }
  }

  const [scheduled, presented] = await Promise.all([
    notifications.getAllScheduledNotificationsAsync(),
    notifications.getPresentedNotificationsAsync(),
  ]);
  const scheduledIds = new Set();
  for (const request of scheduled) {
    if (!isCurrent()) return;
    const data = getExamNotificationData(request);
    if (!data || (!ready && data.uid === uid)) continue;
    const next = desired.get(request.identifier);
    if (granted && request.content.categoryIdentifier === EXAM_ACTION_CATEGORY && matchesSchedule(request, next)) {
      scheduledIds.add(request.identifier);
    } else {
      await notifications.cancelScheduledNotificationAsync(request.identifier);
    }
  }
  for (const { request } of presented) {
    if (!isCurrent()) return;
    const data = getExamNotificationData(request);
    if (!data || (!ready && data.uid === uid)) continue;
    if (!matchesSchedule(request, desired.get(request.identifier))) {
      await notifications.dismissNotificationAsync(request.identifier);
    }
  }
  if (!granted) return;
  for (const request of desired.values()) {
    if (!isCurrent()) return;
    if (!scheduledIds.has(request.identifier) && request.content.data.alarmAt > Date.now()) {
      await notifications.scheduleNotificationAsync(request);
    }
  }
}
