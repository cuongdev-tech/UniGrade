import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../constants/theme';
import { getImportRowGradePreview } from '../services/gradeImportService';

const fields = ['Tên môn', 'Mã môn', 'Học kỳ', 'Số TC', 'Trọng số', 'Trọng số CC', 'Trọng số GK', 'Trọng số CK', 'CC', 'GK', 'CK', 'Thang 10', 'Thang 4', 'Điểm chữ'];

function Option({ label, onPress, selected = false, disabled = false }) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.option, selected && styles.selected, disabled && styles.disabled]}
    >
      <Text style={styles.optionText}>{label}</Text>
    </TouchableOpacity>
  );
}

function ColumnMapping({ rows, onMap }) {
  const [columns, setColumns] = useState({});
  const [skipHeader, setSkipHeader] = useState(false);
  const [editingColumn, setEditingColumn] = useState(null);
  const sample = rows.filter((row) => row.some((value) => String(value ?? '').trim())).slice(0, 3);
  const indices = [...new Set(sample.flatMap((row) => row.flatMap((value, index) =>
    String(value ?? '').trim() ? [index] : []
  )))].sort((a, b) => a - b);
  return (
    <View style={styles.section}>
      <Text style={styles.hint}>Chọn ý nghĩa của từng cột bạn muốn nhập. Cột để “Bỏ qua” sẽ không được lưu.</Text>
      <Option label="Bỏ qua hàng đầu tiên (tiêu đề)" selected={skipHeader} onPress={() => setSkipHeader(!skipHeader)} />
      <ScrollView keyboardShouldPersistTaps="handled">
        {indices.map((index) => (
          <View key={index} style={styles.row}>
            <Text style={styles.label}>Cột {index + 1}</Text>
            <Text style={styles.hint}>{sample.map((row) => row[index]).filter((value) => value !== '' && value != null).join('  •  ')}</Text>
            <Option label={columns[index] || 'Bỏ qua'} onPress={() => setEditingColumn(editingColumn === index ? null : index)} />
            {editingColumn === index && (
              <View style={styles.options}>
                {['', ...fields].map((field) => (
                  <Option
                    key={field}
                    label={field || 'Bỏ qua'}
                    selected={(columns[index] || '') === field}
                    disabled={!!field && Object.entries(columns).some(([column, value]) => Number(column) !== index && value === field)}
                    onPress={() => {
                      setColumns({ ...columns, [index]: field });
                      setEditingColumn(null);
                    }}
                  />
                ))}
              </View>
            )}
          </View>
        ))}
      </ScrollView>
      <TouchableOpacity
        accessibilityRole="button"
        style={[styles.primary, !Object.values(columns).some(Boolean) && styles.disabled]}
        disabled={!Object.values(columns).some(Boolean)}
        onPress={() => onMap(columns, skipHeader)}
      >
        <Text style={styles.primaryText}>Tiếp tục</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function GradeImportPreview({ preview, onClose, onMap, busy }) {
  return (
    <ImportDialog title="Chọn cột bảng điểm" onClose={onClose} busy={busy}>
      <ColumnMapping rows={preview.rows} onMap={onMap} />
    </ImportDialog>
  );
}

function ImportDialog({ title, children, onClose, busy }) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.dialog} accessibilityViewIsModal>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <Option label="Đóng" onPress={onClose} disabled={busy} />
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

export function ImportDraftCard({ draft, onEdit }) {
  const semester = draft.semesterInfo;
  const { total, grade } = getImportRowGradePreview(draft);
  return (
    <View style={[styles.row, styles.draft]}>
      <View style={styles.header}>
        <Text style={styles.label}>{draft.name || 'Chưa đặt tên môn'}</Text>
        <Text style={styles.badge}>Chưa đủ thông tin</Text>
      </View>
      <Text style={styles.hint}>
        {[semester ? `Học kỳ ${semester.term} (${semester.year})` : 'Chưa có học kỳ',
          draft.credits ? `${draft.credits} tín chỉ` : 'Chưa có tín chỉ',
          draft.weights ? Object.values(draft.weights).map((value) => `${value}%`).join(' – ') : 'Chưa có trọng số'
        ].join(' · ')}
      </Text>
      <View style={styles.scores}>
        {['cc', 'gk', 'ck'].map((key) => (
          <View key={key} style={styles.score}>
            <Text style={styles.hint}>{key.toUpperCase()}</Text>
            <Text style={styles.label}>{draft.grades[key] ?? 'Chưa nhập'}</Text>
          </View>
        ))}
        <View style={styles.score}>
          <Text style={styles.hint}>Tổng</Text>
          <Text style={styles.label}>{total === null ? '—' : total.toFixed(2)}</Text>
        </View>
      </View>
      {grade && (
        <Text style={styles.hint}>
          Điểm hệ 4 {grade.point.toFixed(2)} / 4.00 ({grade.letter})
        </Text>
      )}
      <TouchableOpacity accessibilityRole="button" style={styles.primary} onPress={onEdit}>
        <Text style={styles.primaryText}>Sửa học phần &amp; Sửa điểm</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#0F172A88', justifyContent: 'center', padding: 14 },
  dialog: { width: '100%', maxWidth: 520, maxHeight: '88%', alignSelf: 'center', backgroundColor: COLORS.white, borderRadius: 18, padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 10 },
  title: { flex: 1, fontSize: 20, fontWeight: '700', color: COLORS.textDark },
  section: { flexShrink: 1, gap: 8 },
  scroll: { flexShrink: 1 },
  row: { marginTop: 10, borderColor: COLORS.border, borderWidth: 1, backgroundColor: COLORS.bg, borderRadius: 10, padding: 10, gap: 6 },
  label: { color: COLORS.textDark, fontWeight: '700', fontSize: 14 },
  hint: { color: COLORS.textMuted, fontSize: 13, lineHeight: 18 },
  error: { color: COLORS.danger, fontSize: 13 },
  input: { backgroundColor: COLORS.white, borderColor: COLORS.border, borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14, color: COLORS.textDark },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  option: { backgroundColor: COLORS.white, borderColor: COLORS.border, borderWidth: 1, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 7, alignSelf: 'flex-start' },
  selected: { backgroundColor: COLORS.purpleLight, borderColor: COLORS.purple },
  optionText: { color: COLORS.purple, fontSize: 13, fontWeight: '600' },
  primary: { alignItems: 'center', paddingVertical: 11, borderRadius: 9, backgroundColor: COLORS.purple },
  primaryText: { color: COLORS.white, fontWeight: '700', fontSize: 14 },
  disabled: { opacity: 0.5 },
  draft: { backgroundColor: COLORS.white, marginBottom: 12 },
  badge: { color: COLORS.amber, backgroundColor: COLORS.amberLight, fontSize: 11, padding: 6, borderRadius: 8 },
  scores: { flexDirection: 'row', gap: 5, marginVertical: 7, paddingVertical: 5, backgroundColor: COLORS.bg, borderRadius: 8 },
  score: { flex: 1, alignItems: 'center', gap: 4 },
});
