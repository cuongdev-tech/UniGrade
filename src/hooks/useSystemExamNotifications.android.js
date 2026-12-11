import { useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';
import * as Notifications from 'expo-notifications';
import { EXAM_CHANNEL_ID, getExamNotificationData, syncExamNotifications } from '../services/androidExamNotifications';
import { parseDateTimeInput } from '../services/reminderService';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: false }),
});

function createExamChannel() {
  return Notifications.setNotificationChannelAsync(EXAM_CHANNEL_ID, {
    name: 'Nhắc lịch thi',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
  });
}

export function useSystemExamNotifications({ uid, authResolved, ready, reminders, onOpen }) {
  const [revision, setRevision] = useState(0);
  const [systemEnabled, setSystemEnabled] = useState(false);
  const [notificationNotice, setNotificationNotice] = useState('');
  const queue = useRef(Promise.resolve());
  const permissionRequest = useRef(null);
  const lastResponse = Notifications.useLastNotificationResponse();
  const consumedResponse = useRef(null);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setRevision((value) => value + 1);
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!authResolved) return undefined;
    let current = true;
    queue.current = queue.current.then(async () => {
      if (!current) return;
      try {
        const permission = uid && ready ? await Notifications.getPermissionsAsync() : null;
        const granted = Boolean(permission?.granted);
        const channel = granted ? await createExamChannel() : null;
        const enabled = granted && channel?.importance !== Notifications.AndroidImportance.NONE;
        if (!current) return;
        await syncExamNotifications(Notifications, {
          uid, ready, reminders, granted: enabled, isCurrent: () => current,
        });
        if (!current) return;
        setSystemEnabled(enabled);
        setNotificationNotice(uid && ready && !enabled
          ? 'Chưa bật thông báo Android. UniGrade vẫn nhắc khi bạn mở ứng dụng.'
          : '');
      } catch {
        if (!current) return;
        setSystemEnabled(false);
        setNotificationNotice(uid ? 'Chưa thể đồng bộ lịch báo thức với Android. UniGrade vẫn nhắc trong ứng dụng.' : '');
      }
    });
    return () => { current = false; };
  }, [uid, authResolved, ready, reminders, revision]);

  useEffect(() => {
    if (!ready || !lastResponse || lastResponse === consumedResponse.current) return;
    const data = getExamNotificationData(lastResponse.notification?.request);
    if (!data) return;
    consumedResponse.current = lastResponse;
    void Notifications.clearLastNotificationResponseAsync().catch(() => {});
    const reminder = reminders.find((item) => item.id === data.reminderId);
    if (data.uid === uid && reminder && !reminder.isAcknowledged
        && parseDateTimeInput(reminder.alarmDate, reminder.alarmTime)?.getTime() === data.alarmAt
        && data.examAt > Date.now()) {
      onOpen(reminder);
    }
  }, [uid, ready, reminders, lastResponse, onOpen]);

  const requestSystemNotifications = (openSettingsIfBlocked = false) => {
    if (permissionRequest.current) return permissionRequest.current;
    permissionRequest.current = (async () => {
      try {
        const channel = await createExamChannel();
        let permission = await Notifications.getPermissionsAsync();
        if (!permission.granted && permission.canAskAgain) {
          permission = await Notifications.requestPermissionsAsync();
        }
        if (openSettingsIfBlocked
            && ((!permission.granted && !permission.canAskAgain) || channel?.importance === Notifications.AndroidImportance.NONE)) {
          await Linking.openSettings();
        }
        setRevision((value) => value + 1);
      } catch {
        setNotificationNotice('Không thể bật thông báo Android. Bạn có thể kiểm tra quyền trong cài đặt điện thoại.');
      } finally {
        permissionRequest.current = null;
      }
    })();
    return permissionRequest.current;
  };

  return { systemEnabled, notificationNotice, requestSystemNotifications };
}
