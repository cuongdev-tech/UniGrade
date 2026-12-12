import React, { useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { COLORS } from '../constants/theme';
import { styles } from '../constants/styles';
import { parseDateTimeInput } from '../services/reminderService';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const startOfDay = () => new Date().setHours(0, 0, 0, 0);
const formatDate = (date) => [
  String(date.getDate()).padStart(2, '0'),
  String(date.getMonth() + 1).padStart(2, '0'),
  date.getFullYear(),
].join('/');

export default function ReminderDatePicker({ label, value, onChange, disabled }) {
  const [month, setMonth] = useState(null);
  const today = new Date(startOfDay());
  const earliestMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const close = () => setMonth(null);
  const open = () => {
    const selected = parseDateTimeInput(value, '00:00');
    const initial = selected && selected >= today ? selected : today;
    setMonth(new Date(initial.getFullYear(), initial.getMonth(), 1));
  };

  const year = month?.getFullYear();
  const monthIndex = month?.getMonth();
  const firstWeekday = month ? (month.getDay() + 6) % 7 : 0;
  const daysInMonth = month ? new Date(year, monthIndex + 1, 0).getDate() : 0;
  const weekCount = Math.ceil((firstWeekday + daysInMonth) / 7);
  const canGoBack = month > earliestMonth;

  return (
    <>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={value ? `Chọn ${label}, ${value}` : `Chọn ${label}`}
        disabled={disabled}
        onPress={open}
        style={[styles.input, calendar.field]}
      >
        <Text numberOfLines={1} style={[calendar.fieldText, !value && calendar.placeholder]}>
          {value || 'Chọn ngày'}
        </Text>
        <Ionicons name="calendar-outline" size={16} color={COLORS.green} />
      </TouchableOpacity>
      {month && (
        <Modal transparent animationType="fade" onRequestClose={close}>
          <View style={styles.deleteDialogBackdrop}>
            <View accessibilityViewIsModal style={styles.deleteDialog}>
              <Text style={styles.deleteDialogTitle}>Chọn {label}</Text>
              <View style={calendar.header}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Tháng trước"
                  disabled={!canGoBack}
                  style={[calendar.arrow, !canGoBack && calendar.disabled]}
                  onPress={() => setMonth(new Date(year, monthIndex - 1, 1))}
                >
                  <Ionicons name="chevron-back" size={18} color={COLORS.textDark} />
                </TouchableOpacity>
                <Text accessibilityLiveRegion="polite" style={calendar.month}>Tháng {monthIndex + 1}/{year}</Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Tháng sau"
                  style={calendar.arrow}
                  onPress={() => setMonth(new Date(year, monthIndex + 1, 1))}
                >
                  <Ionicons name="chevron-forward" size={18} color={COLORS.textDark} />
                </TouchableOpacity>
              </View>
              <View style={calendar.row}>
                {WEEKDAYS.map((day) => <Text key={day} style={calendar.weekday}>{day}</Text>)}
              </View>
              {Array.from({ length: weekCount }, (_, week) => (
                <View key={week} style={calendar.row}>
                  {WEEKDAYS.map((weekday, column) => {
                    const day = week * 7 + column - firstWeekday + 1;
                    if (day < 1 || day > daysInMonth) return <View key={weekday} style={calendar.day} />;
                    const date = new Date(year, monthIndex, day);
                    const formatted = formatDate(date);
                    const isPast = date < today;
                    const isSelected = formatted === value;
                    return (
                      <TouchableOpacity
                        key={weekday}
                        accessibilityRole="button"
                        accessibilityLabel={formatted}
                        accessibilityState={{ selected: isSelected, disabled: isPast }}
                        disabled={isPast}
                        style={[calendar.day, isSelected && calendar.selected, isPast && calendar.disabled]}
                        onPress={() => {
                          if (date.getTime() < startOfDay()) return;
                          onChange(formatted);
                          close();
                        }}
                      >
                        <Text style={calendar.dayText}>{day}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
              <View style={styles.deleteDialogActions}>
                <TouchableOpacity accessibilityRole="button" style={styles.deleteCancelButton} onPress={close}>
                  <Text style={styles.deleteCancelButtonText}>Hủy</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </>
  );
}

const calendar = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  fieldText: { flexShrink: 1, color: COLORS.textDark, fontSize: 13 },
  placeholder: { color: COLORS.textMuted },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  arrow: { padding: 10 },
  month: { color: COLORS.textDark, fontWeight: '700' },
  row: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', color: COLORS.textMuted, fontSize: 12, paddingVertical: 6 },
  day: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  dayText: { color: COLORS.textDark, fontSize: 14 },
  selected: { backgroundColor: COLORS.greenLight, borderColor: COLORS.green, borderWidth: 1 },
  disabled: { opacity: 0.35 },
});
