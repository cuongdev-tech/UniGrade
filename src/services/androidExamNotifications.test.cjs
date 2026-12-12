require('@babel/register')({ presets: ['babel-preset-expo'] });

const assert = require('node:assert/strict');
const test = require('node:test');
const { EXAM_ACTION_CATEGORY, EXAM_CHANNEL_ID, getExamNotificationData, syncExamNotifications } = require('./androidExamNotifications');

test('ignores incomplete Android notification requests when reopening the app', () => {
  assert.equal(getExamNotificationData(null), null);
  assert.equal(getExamNotificationData({ identifier: null, content: {} }), null);
  assert.equal(getExamNotificationData({ identifier: 'unigrade:exam:old' }), null);
});

function makeReminder(alarmOffset = 20) {
  const dateTime = (minutes) => {
    const value = new Date(Date.now() + minutes * 60_000);
    const pad = (number) => String(number).padStart(2, '0');
    return [
      `${pad(value.getDate())}/${pad(value.getMonth() + 1)}/${value.getFullYear()}`,
      `${pad(value.getHours())}:${pad(value.getMinutes())}`,
    ];
  };
  const [alarmDate, alarmTime] = dateTime(alarmOffset);
  const [date, time] = dateTime(120);
  return { id: 'exam-1', courseName: 'Cơ sở dữ liệu', room: 'A204', type: 'final', alarmDate, alarmTime, date, time };
}

function setup() {
  const scheduled = new Map();
  const presented = new Map();
  const events = [];
  const api = {
    getAllScheduledNotificationsAsync: async () => [...scheduled.values()],
    getPresentedNotificationsAsync: async () => [...presented.values()].map((request) => ({ request })),
    scheduleNotificationAsync: async (request) => {
      events.push('schedule');
      scheduled.set(request.identifier, request);
    },
    cancelScheduledNotificationAsync: async (id) => {
      events.push('cancel');
      scheduled.delete(id);
    },
    dismissNotificationAsync: async (id) => { presented.delete(id); },
  };
  const sync = (reminders, options = {}) => syncExamNotifications(api, {
    uid: 'owner', ready: true, granted: true, isCurrent: () => true, reminders, ...options,
  });
  return { scheduled, presented, events, sync };
}

test('schedules on the Android channel at the alarm time and leaves an unchanged reminder alone', async () => {
  const { events, scheduled, sync } = setup();
  const reminder = makeReminder();
  await sync([reminder]);
  await sync([reminder]);
  const [request] = scheduled.values();
  assert.equal(request.trigger.channelId, EXAM_CHANNEL_ID);
  assert.equal(request.content.categoryIdentifier, EXAM_ACTION_CATEGORY);
  assert.equal(request.trigger.date.getTime(), request.content.data.alarmAt);
  assert.ok(request.content.data.alarmAt < request.content.data.examAt);
  assert.deepEqual(events, ['schedule']);
});

test('replaces future alarms saved before notification actions were added', async () => {
  const { events, scheduled, sync } = setup();
  const reminder = makeReminder();
  await sync([reminder]);
  const [previous] = scheduled.values();
  delete previous.content.categoryIdentifier;
  await sync([reminder]);
  assert.deepEqual(events, ['schedule', 'cancel', 'schedule']);
  assert.equal(scheduled.get(previous.identifier).content.categoryIdentifier, EXAM_ACTION_CATEGORY);
});

test('replaces the alarm after snooze and cancels it after acknowledgement', async () => {
  const { events, scheduled, presented, sync } = setup();
  const reminder = makeReminder();
  await sync([reminder]);
  const [initial] = scheduled.values();
  const later = makeReminder(30);
  const snoozed = { ...reminder, alarmDate: later.alarmDate, alarmTime: later.alarmTime };
  presented.set(initial.identifier, initial);
  await sync([snoozed]);
  assert.equal(presented.size, 0);
  assert.deepEqual(events, ['schedule', 'cancel', 'schedule']);
  await sync([{ ...snoozed, isAcknowledged: true }]);
  assert.equal(scheduled.size, 0);
});

test('keeps an existing alarm during workspace loading and removes it on account switch or reminder removal', async () => {
  const { scheduled, sync } = setup();
  const reminder = makeReminder();
  await sync([reminder]);
  await sync([], { ready: false, granted: false });
  assert.equal(scheduled.size, 1);
  await sync([], { uid: 'another-user', ready: false, granted: false });
  assert.equal(scheduled.size, 0);
  await sync([reminder]);
  await sync([]);
  assert.equal(scheduled.size, 0);
});

test('skips past alarms, denied permissions and superseded syncs', async () => {
  const { events, sync } = setup();
  await sync([makeReminder(-10)]);
  await sync([makeReminder()], { granted: false });
  await sync([makeReminder()], { isCurrent: () => false });
  assert.deepEqual(events, []);
});

test('removes a deleted alarm and allows scheduling the same exam again', async () => {
  const { scheduled, events, sync } = setup();
  await sync([makeReminder()]);
  await sync([]);
  assert.equal(scheduled.size, 0);
  await sync([makeReminder(30)]);
  assert.equal(scheduled.size, 1);
  assert.deepEqual(events, ['schedule', 'cancel', 'schedule']);
});

test('replaces notification content when exam details change at the same alarm time', async () => {
  const { scheduled, events, sync } = setup();
  const reminder = makeReminder();
  await sync([reminder]);
  await sync([{ ...reminder, type: 'mid', room: 'B202' }]);
  assert.equal(scheduled.size, 1);
  assert.match([...scheduled.values()][0].content.body, /B202/);
  assert.deepEqual(events, ['schedule', 'cancel', 'schedule']);
});

test('keeps a valid alarm if Android has delayed its delivery past the scheduled time', async (t) => {
  const { events, scheduled, sync } = setup();
  const reminder = makeReminder();
  await sync([reminder]);
  const [request] = scheduled.values();
  t.mock.method(Date, 'now', () => request.content.data.alarmAt + 60_000);
  await sync([reminder]);
  assert.deepEqual(events, ['schedule']);
});
