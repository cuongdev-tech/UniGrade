

import React from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import GradeImportPreview, { ImportDraftCard } from './src/components/GradeImportPreview';
import NotificationShade from './src/components/NotificationShade';
import ReminderDatePicker from './src/components/ReminderDatePicker';
import ExamCountdownText from './src/components/ExamCountdownText';
import LiveClock from './src/components/LiveClock';
import { COLORS } from './src/constants/theme';
import { styles } from './src/constants/styles';
import { useUniGradeViewModel } from './src/viewmodels/useUniGradeViewModel';
import {
  REMINDER_TYPES,
  getReminderTypeLabel,
  getReminderAdvanceLabel,
  TARGET_GRADE_OPTIONS,
} from './src/constants/config';
import {
  parseGradeValue,
  parseCourseCredits,
  parseDecimalValue,
  isGradeValueInvalid,
  getGradeLetter,
  getRankByGPA,
  calcCourseTotal,
  calcSemesterStats,
  hasFinalSemesterGpa,
  formatComponentScore,
} from './src/services/gradeService';
import { normalizeImportHeader, parseSemesterLabel } from './src/services/gradeImportService';
import { getInitials } from './src/models/userModel';
import { getExamPeriodLabel, getReminderAlarmStatus, getReminderTypeSummary, REMINDER_GRADE_FIELDS } from './src/services/reminderService';

// Tự động nhúng font Inter chuẩn như trên Figma khi chạy trên trình duyệt Web (VS Code)
const FONT_FAMILY = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const FORECAST_SCORE_LABELS = {
  cc: 'Điểm Chuyên cần',
  gk: 'Điểm thi Giữa kỳ',
  ck: 'Điểm thi Cuối kỳ',
};
if (typeof document !== 'undefined') {
  const linkId = 'unigrade-inter-font';
  if (!document.getElementById(linkId)) {
    const link = document.createElement('link');
    link.id = linkId;
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap';
    document.head.appendChild(link);
  }
  const styleId = 'unigrade-font-Wait';
  if (!document.getElementById(styleId)) {
    const style = document.createElement('style');
    style.id = styleId;
    style.innerHTML = `body, input, textarea, select, button { font-family: ${FONT_FAMILY}; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }`;
    document.head.appendChild(style);
  }
}
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Platform,
  Modal,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';

// 1. BẢNG MÀU CHUẨN DESIGN SYSTEM
// Đã chuyển sang src/constants/theme.js (dùng chung với styles.js).


// 2. DỮ LIỆU MẪU TĨNH (STATIC MOCK DATA CHO TUẦN 2)
const SEMESTERS_DATA = [
  { id: 'hk1', name: 'Học kỳ 1 (2026 - 2027)', rawName: 'Học kỳ 1', year: '2026 - 2027', status: 'Đang học' },
  { id: 'hk2', name: 'Học kỳ 2 (2025 - 2026)', rawName: 'Học kỳ 2', year: '2025 - 2026', status: 'Hoàn thành' },
];

const SUBJECTS_LIST_DATA = [
  // ----- HỌC KỲ 1 (2026 - 2027) - 5 học phần / 15 TC -----
  {
    id: 's1',
    name: 'Kiểm thử Phần mềm',
    credits: 3,
    semester: 'HK1 (2026-2027)',
    sem: 'hk1',
    weights: { cc: '10', gk: '30', ck: '60' },
    status: 'pending',
    badge: 'Chờ nhập CK',
    cc: '9.0',
    gk: '8.0',
    ck: 'Chưa nhập',
    total: '--',
    canEdit: true,
  },
  {
    id: 's2',
    name: 'Lập trình Di động',
    credits: 3,
    semester: 'HK1 (2026-2027)',
    sem: 'hk1',
    weights: { cc: '10', gk: '30', ck: '60' },
    status: 'passed',
    badge: 'A (3.7)',
    cc: '9.0',
    gk: '8.5',
    ck: '9.0',
    total: '8.85',
    canEdit: true,
  },
  {
    id: 's3',
    name: 'Cơ sở Dữ liệu',
    credits: 4,
    semester: 'HK1 (2026-2027)',
    sem: 'hk1',
    weights: { cc: '20', gk: '30', ck: '50' },
    status: 'passed',
    badge: 'B+ (3.5)',
    cc: '8.5',
    gk: '8.0',
    ck: '8.0',
    total: '8.10',
    canEdit: true,
  },
  {
    id: 's4',
    name: 'Công nghệ Phần mềm',
    credits: 3,
    semester: 'HK1 (2026-2027)',
    sem: 'hk1',
    weights: { cc: '10', gk: '30', ck: '60' },
    status: 'pending',
    badge: 'Chờ nhập CK',
    cc: '9.0',
    gk: '8.5',
    ck: 'Chưa nhập',
    total: '--',
    canEdit: true,
  },
  {
    id: 's5',
    name: 'Mạng Máy tính',
    credits: 2,
    semester: 'HK1 (2026-2027)',
    sem: 'hk1',
    weights: { cc: '10', gk: '30', ck: '60' },
    status: 'pending',
    badge: 'Chờ nhập CK',
    cc: '8.0',
    gk: '7.5',
    ck: 'Chưa nhập',
    total: '--',
    canEdit: true,
  },

  // ----- HỌC KỲ 2 (2025 - 2026) - 6 học phần / 18 TC (đã kết thúc, không sửa) -----
  {
    id: 's6',
    name: 'Giải tích 1 (Trượt - Học lại)',
    credits: 3,
    semester: 'HK2 (2025-2026)',
    sem: 'hk2',
    weights: { cc: '10', gk: '30', ck: '60' },
    status: 'failed',
    badge: 'F (0.0)',
    cc: '5.0',
    gk: '3.5',
    ck: '3.0',
    total: '3.35',
    canEdit: false,
  },
  {
    id: 's7',
    name: 'Vật lý Đại cương',
    credits: 3,
    semester: 'HK2 (2025-2026)',
    sem: 'hk2',
    weights: { cc: '10', gk: '30', ck: '60' },
    status: 'passed',
    badge: 'B (3.0)',
    cc: '8.0',
    gk: '7.5',
    ck: '7.5',
    total: '7.55',
    canEdit: false,
  },
  {
    id: 's8',
    name: 'Tiếng Anh B1',
    credits: 3,
    semester: 'HK2 (2025-2026)',
    sem: 'hk2',
    weights: { cc: '10', gk: '30', ck: '60' },
    status: 'passed',
    badge: 'A (3.7)',
    cc: '9.0',
    gk: '8.5',
    ck: '8.5',
    total: '8.55',
    canEdit: false,
  },
  {
    id: 's9',
    name: 'Kỹ năng mềm',
    credits: 2,
    semester: 'HK2 (2025-2026)',
    sem: 'hk2',
    weights: { cc: '10', gk: '30', ck: '60' },
    status: 'passed',
    badge: 'A+ (4.0)',
    cc: '9.0',
    gk: '9.0',
    ck: '9.0',
    total: '9.00',
    canEdit: false,
  },
  {
    id: 's10',
    name: 'Toán Rời rạc',
    credits: 4,
    semester: 'HK2 (2025-2026)',
    sem: 'hk2',
    weights: { cc: '20', gk: '30', ck: '50' },
    status: 'passed',
    badge: 'B+ (3.5)',
    cc: '8.5',
    gk: '8.0',
    ck: '8.0',
    total: '8.10',
    canEdit: false,
  },
  {
    id: 's11',
    name: 'Lập trình Hướng đối tượng',
    credits: 3,
    semester: 'HK2 (2025-2026)',
    sem: 'hk2',
    weights: { cc: '10', gk: '30', ck: '60' },
    status: 'passed',
    badge: 'B+ (3.5)',
    cc: '8.0',
    gk: '8.0',
    ck: '8.0',
    total: '8.00',
    canEdit: false,
  },
];

// 3. CẤU HÌNH NHẮC THI & THÔNG BÁO LỖI
// Đã chuyển sang src/constants/config.js (dùng chung với ViewModel).

export default function App() {
  const { width, fontScale } = useWindowDimensions();
  const compactNativeLayout = Platform.OS !== 'web' && width / Math.max(fontScale, 1) < 350;
  const useNativeSemesterPicker = Platform.OS !== 'web';
  const renderNativeSemesterPicker = (visible, title, close, options, selectedId, select) => (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <View style={styles.deleteDialogBackdrop}>
        <View accessibilityViewIsModal style={styles.deleteDialog}>
          <Text style={styles.deleteDialogTitle}>{title}</Text>
          <ScrollView style={{ maxHeight: 280 }} keyboardShouldPersistTaps="handled">
            {options.map(({ id, name }) => (
              <TouchableOpacity
                key={id}
                accessibilityRole="button"
                accessibilityState={{ selected: selectedId === id }}
                style={[styles.semesterDropdownOption, selectedId === id && styles.semesterDropdownOptionSelected]}
                onPress={() => {
                  select(id);
                  close();
                }}
              >
                <Text style={styles.semesterDropdownOptionText}>{name}</Text>
              </TouchableOpacity>
            ))}
            {!options.length && <Text style={styles.itemSub}>Chưa có học kỳ mở.</Text>}
          </ScrollView>
          <TouchableOpacity style={[styles.deleteCancelButton, { alignSelf: 'flex-end', marginTop: 10 }]} onPress={close}>
            <Text style={styles.deleteCancelButtonText}>Đóng</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
  const showDesktopStatusBar = Platform.OS === 'web'
    && typeof navigator !== 'undefined'
    && !/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
    // iPadOS can report a desktop Mac user agent.
    && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  // Quản lý luồng di chuyển giữa 12 màn hình chính + 2 màn phụ (Screen State)
  // 1: Đăng nhập | 2: Đăng ký | 3: Dashboard | 4: Quản lý Học kỳ | 5: Bảng điểm HK1
  // 6: Danh sách Môn | 7: Thêm Học phần mới | 8: Sửa Học phần & Sửa điểm
  // 9: Dự báo Điểm What-if | 10: Nhắc thi | 11: Thêm Lịch Nhắc Thi Mới | 12: Quên Mật Khẩu
  // 13 (phụ): Chi tiết thông báo nhắc thi (mở từ thông báo, quay lại Màn 10 - Nhắc thi)
  // Lưu ý: màn khóa + banner thông báo là UI của hệ điều hành, không phải màn hình trong app.
  const {
    currentScreen,
    setCurrentScreen,
    firebaseUser,
    setFirebaseUser,
    profile,
    setProfile,
    isWorkspaceLoading,
    connectionError,
    retryFirebaseConnection,
    isAuthBusy,
    setIsAuthBusy,
    authError,
    setAuthError,
    authNotice,
    setAuthNotice,
    operationError,
    setOperationError,
    pendingAuthSetup,
    loginEmail,
    setLoginEmail,
    loginPassword,
    setLoginPassword,
    rememberPassword,
    setRememberPassword,
    registerName,
    setRegisterName,
    registerEmail,
    setRegisterEmail,
    registerPassword,
    setRegisterPassword,
    confirmRegisterPassword,
    setConfirmRegisterPassword,
    registerCredits,
    setRegisterCredits,
    registerSemesters,
    setRegisterSemesters,
    registerTargetGpa,
    setRegisterTargetGpa,
    isRegisterConfirmationVisible,
    setIsRegisterConfirmationVisible,
    resetEmail,
    setResetEmail,
    isShadeOpen,
    hasDueAlarm,
    openReminderShade,
    shadeReminderId,
    shadeReminderError,
    closeShade,
    snoozeReminder10m,
    systemEnabled,
    notificationNotice,
    requestSystemNotifications,
    shadePanResponder,
    semesterYearQuery,
    setSemesterYearQuery,
    subjectSearchQuery,
    setSubjectSearchQuery,
    selectedSemesterFilter,
    setSelectedSemesterFilter,
    selectedStatusFilter,
    setSelectedStatusFilter,
    gradeImportMessage,
    gradeImportMessageType,
    setGradeImportMessage,
    courseActionNotice,
    setCourseActionNotice,
    courseActionNoticeTimer,
    semesters,
    setSemesters,
    newSemesterName,
    setNewSemesterName,
    newSemesterYear,
    setNewSemesterYear,
    semesterFormError,
    setSemesterFormError,
    isSemesterFilterExpanded,
    setIsSemesterFilterExpanded,
    semesterFilterButtonWidth,
    setSemesterFilterButtonWidth,
    selectedSemesterId,
    setSelectedSemesterId,
    isWhatIfDropdownOpen,
    setIsWhatIfDropdownOpen,
    isTargetGradeDropdownOpen,
    setIsTargetGradeDropdownOpen,
    selectedWhatIfIndex,
    setSelectedWhatIfIndex,
    selectedTargetGrade,
    setSelectedTargetGrade,
    isAddCourseSemesterOpen,
    setIsAddCourseSemesterOpen,
    selectedAddCourseSemester,
    setSelectedAddCourseSemester,
    addCourseName,
    setAddCourseName,
    addCourseCredits,
    setAddCourseCredits,
    addCourseError,
    setAddCourseError,
    addCoursePreview,
    courseSemesterOptions,
    addCourseWeights,
    setAddCourseWeights,
    editCourseWeights,
    setEditCourseWeights,
    addWeightTotal,
    editWeightTotal,
    subjects,
    setSubjects,
    selectedCourseId,
    setSelectedCourseId,
    editCourseName,
    setEditCourseName,
    editCourseCredits,
    setEditCourseCredits,
    editCourseGrades,
    setEditCourseGrades,
    isDeleteCourseDialogVisible,
    setIsDeleteCourseDialogVisible,
    isConfirmSemesterDialogVisible,
    isConfirmingSemester,
    openConfirmSemesterDialog,
    closeConfirmSemesterDialog,
    confirmSemesterGrades,
    activeReminders,
    selectedReminderId,
    setSelectedReminderId,
    isReminderCourseOpen,
    setIsReminderCourseOpen,
    newReminder,
    setNewReminder,
    reminderFormError,
    reminderEdit,
    setReminderEdit,
    editingReminder,
    reminderEditAvailability,
    openReminderEdit,
    saveReminderEdit,
    setReminderFormError,
    isSavingReminder,
    profileNotice,
    setProfileNotice,
    isProfileEditOpen,
    setIsProfileEditOpen,
    profileTargetGpa,
    setProfileTargetGpa,
    profileTotalCredits,
    setProfileTotalCredits,
    profileEditError,
    setProfileEditError,
    isSavingProfile,
    openProfileEdit,
    closeProfileEdit,
    saveProfileSettings,
    handleLogin,
    handleRegister,
    confirmRegister,
    handlePasswordReset,
    handleLogout,
    acknowledgeReminder,
    formatCourseMeta,
    TOTAL_PROGRAM_CREDITS,
    TOTAL_PROGRAM_SEMESTERS,
    formatSemesterGpa,
    formatSemesterAverage,
    isSemesterGpaProvisional,
    semesterStats,
    overallStats,
    remainingCredits,
    overallRank,
    hasOverallGpa,
    overallGpaText,
    overallAverageText,
    emptySemesterStats,
    currentSemesterStats,
    previousSemesterStats,
    gpaDelta,
    editingCourse,
    editedCourseTotal,
    showCourseActionNotice,
    dismissCourseActionNotice,
    openEditCourse,
    saveEditCourse,
    createSemester,
    deleteEditingCourse,
    createCourse,
    reminderCourseOptions,
    whatIfCourses,
    forecast: whatIfForecast,
    projectedGpa,
    openReminderDetail,
    saveNewReminder,
    exportGradeData,
    importGradesFromFile,
    gradeImportPreview,
    isGradeImportBusy,
    isGradeExportBusy,
    closeGradeImportPreview,
    importDrafts,
    editingImportDraft,
    draftSemester,
    draftSemesterLockError,
    setDraftSemester,
    importDraftError,
    openImportDraft,
    closeImportDraft,
    saveImportDraft,
    discardImportDraft,
    mapGradeImportColumns,
  } = useUniGradeViewModel();

  // Trạng thái UI cục bộ: modal Hồ sơ cá nhân mở từ avatar ở trang Tổng quan.
  const [showDraftSemesters, setShowDraftSemesters] = React.useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = React.useState(false);
  const whatIfSelectorRef = React.useRef(null);
  const [whatIfMenuAnchor, setWhatIfMenuAnchor] = React.useState(null);
  const { height: windowHeight } = useWindowDimensions();
  const profileName = profile?.fullName || firebaseUser?.displayName || 'Sinh viên';
  const avatarInitials = String(profile?.avatarInitials ?? '').trim() || getInitials(profileName);

  const shadeReminder = activeReminders.find((reminder) => reminder.id === shadeReminderId);
  const targetGpa = Number(profile?.targetGpa ?? 3.2);
  const isGpaBelowTarget = hasOverallGpa && overallStats.gpa < targetGpa;

  const closeProfileModal = () => {
    setIsProfileModalOpen(false);
    closeProfileEdit();
  };

  const handleSaveProfile = async () => {
    const saved = await saveProfileSettings();
    if (saved) setIsProfileModalOpen(false);
  };

  // ==========================================================================
  // MÀN HÌNH 1: ĐĂNG NHẬP (THÀNH VIÊN 3 - MÀU XANH LÁ)
  // ==========================================================================
  const renderScreen1Login = () => (
    <ScrollView contentContainerStyle={styles.authScroll}>
      <View style={styles.logoBox}>
        <Text style={styles.logoText}>U</Text>
      </View>
      <Text style={styles.authTitle}>Đăng Nhập UniGrade</Text>
      <Text style={styles.authSub}>Quản lý điểm số, tín chỉ & dự báo GPA đại học</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Email sinh viên</Text>
        <TextInput
          style={styles.input}
          value={loginEmail}
          onChangeText={setLoginEmail}
          placeholder="email@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="username"
          textContentType="username"
        />

        <Text style={styles.label}>Mật khẩu</Text>
        <TextInput
          style={styles.input}
          value={loginPassword}
          onChangeText={setLoginPassword}
          placeholder="Nhập mật khẩu"
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
        />

        <View style={styles.rowBetween}>
          <TouchableOpacity
            style={styles.rememberPasswordOption}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: rememberPassword }}
            onPress={() => setRememberPassword((checked) => !checked)}
          >
            <View style={[styles.rememberPasswordCheckbox, rememberPassword && styles.rememberPasswordCheckboxChecked]}>
              {rememberPassword && <Ionicons name="checkmark" size={13} color={COLORS.white} />}
            </View>
            <Text style={styles.rememberPasswordText}>Nhớ email</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setCurrentScreen(12)}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: COLORS.blue, textDecorationLine: 'underline' }}>Quên mật khẩu?</Text>
          </TouchableOpacity>
        </View>

        {!!authError && (
          <Text style={{ color: COLORS.danger, fontSize: 12, fontWeight: '600', marginTop: 10 }}>
            {authError}
          </Text>
        )}
        {isWorkspaceLoading && (
          <Text style={{ color: COLORS.textMuted, fontSize: 12, marginTop: 10 }}>
            {firebaseUser ? 'Đang tải bảng điểm từ Firestore...' : 'Đang kiểm tra phiên đăng nhập...'}
          </Text>
        )}
        {!!connectionError && (
          <View style={{ marginTop: 10 }}>
            <Text style={{ color: COLORS.danger, fontSize: 12, fontWeight: '600' }}>
              {connectionError}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              disabled={isAuthBusy || isWorkspaceLoading}
              onPress={retryFirebaseConnection}
            >
              <Text style={{ color: COLORS.blue, fontSize: 13, fontWeight: '600', paddingVertical: 8 }}>
                Thử kết nối lại
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: COLORS.green, marginTop: 14, opacity: isAuthBusy || isWorkspaceLoading ? 0.6 : 1 }]}
          onPress={handleLogin}
          disabled={isAuthBusy || isWorkspaceLoading}
        >
          <Text style={styles.primaryBtnText}>{isAuthBusy ? 'Đang đăng nhập...' : 'Đăng nhập vào bảng điểm'}</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.cardCenter} onPress={() => setCurrentScreen(2)}>
        <Text style={{ fontSize: 13, color: COLORS.textMuted }}>
          Chưa có tài khoản? <Text style={{ color: COLORS.green, fontWeight: '600', textDecorationLine: 'underline' }}>Đăng ký ngay <Ionicons name="arrow-forward" size={12} color={COLORS.green} /></Text>
        </Text>
      </TouchableOpacity>

      <View style={styles.offlineBanner}>
        <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.green }}>
          <Ionicons name="shield-checkmark-outline" size={13} color={COLORS.green} /> Phiên đăng nhập an toàn
        </Text>
        <Text style={{ fontSize: 11, color: COLORS.textMuted, marginTop: 2 }}>
          Ứng dụng ghi nhớ phiên đăng nhập trên thiết bị. Cần có mạng để đồng bộ dữ liệu.
        </Text>
      </View>
    </ScrollView>
  );

  // ==========================================================================
  // MÀN HÌNH 2: ĐĂNG KÝ TÀI KHOẢN (THÀNH VIÊN 3 - MÀU XANH LÁ)
  // ==========================================================================
  const renderScreen2Register = () => (
    <ScrollView contentContainerStyle={styles.authScroll}>
      <View style={[styles.rowBetween, { gap: 8 }]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.screenTitle, { fontSize: 22 }]}>Đăng Ký Tài Khoản</Text>
          <Text style={{ fontSize: 12, color: COLORS.textMuted, marginTop: -10, marginBottom: 12 }}>
            Tạo tài khoản sinh viên mới trên UniGrade
          </Text>
        </View>
        <View style={[styles.logoBoxSmall, { backgroundColor: COLORS.green }]}>
          <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 16 }}>U</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Họ và tên sinh viên *</Text>
        <TextInput
          style={styles.input}
          value={registerName}
          onChangeText={setRegisterName}
          placeholder="Nguyễn Văn A"
          autoComplete="name"
        />

        <Text style={styles.label}>Email sinh viên *</Text>
        <TextInput
          style={styles.input}
          value={registerEmail}
          onChangeText={setRegisterEmail}
          placeholder="email@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />

        <View style={styles.rowGap}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Mật khẩu *</Text>
            <TextInput
              style={styles.input}
              value={registerPassword}
              onChangeText={setRegisterPassword}
              placeholder="Ít nhất 6 ký tự"
              secureTextEntry
              autoComplete="new-password"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Nhập lại MK *</Text>
            <TextInput
              style={styles.input}
              value={confirmRegisterPassword}
              onChangeText={setConfirmRegisterPassword}
              placeholder="Nhập lại mật khẩu"
              secureTextEntry
              autoComplete="new-password"
            />
          </View>
        </View>

        {/* Yêu cầu bổ sung: Nhập tổng số tín chỉ chương trình đào tạo & số học kỳ */}
        <View style={[styles.rowGap, { backgroundColor: COLORS.greenLight, padding: 10, borderRadius: 12, marginBottom: 12 }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: COLORS.green }]}>Tổng TC chương trình *</Text>
            <TextInput
              style={[styles.input, { marginBottom: 0, backgroundColor: COLORS.white }]}
              value={registerCredits}
              onChangeText={setRegisterCredits}
              placeholder="Ví dụ: 130"
              keyboardType="numeric"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: COLORS.green }]}>Tổng số học kỳ *</Text>
            <TextInput
              style={[styles.input, { marginBottom: 0, backgroundColor: COLORS.white }]}
              value={registerSemesters}
              onChangeText={setRegisterSemesters}
              placeholder="Ví dụ: 8"
              keyboardType="numeric"
            />
          </View>
        </View>

        <Text style={styles.label}>Mục tiêu GPA Toàn khóa (Hệ 4.0)</Text>
        <View style={styles.rowGap}>
          {[
            { value: '2.5', label: 'Khá (2.5)' },
            { value: '3.2', label: 'Giỏi (3.2)' },
            { value: '3.6', label: 'Xuất sắc (3.6)' },
          ].map((target) => (
            <TouchableOpacity
              key={target.value}
              style={registerTargetGpa === target.value ? [styles.chipActive, { backgroundColor: COLORS.green }] : styles.chipGray}
              onPress={() => setRegisterTargetGpa(target.value)}
            >
              <Text style={registerTargetGpa === target.value ? styles.chipActiveText : styles.chipGrayText}>
                {target.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: COLORS.green, marginTop: 14, opacity: isAuthBusy ? 0.6 : 1 }]}
          onPress={handleRegister}
          disabled={isAuthBusy}
        >
          <Text style={styles.primaryBtnText}>{isAuthBusy ? 'Đang tạo tài khoản...' : 'Đăng ký tài khoản'}</Text>
        </TouchableOpacity>
        {!!authError && (
          <Text style={{ color: COLORS.danger, fontSize: 12, fontWeight: '500', textAlign: 'center', marginTop: 8 }}>
            {authError}
          </Text>
        )}
      </View>

      <TouchableOpacity style={styles.cardCenter} onPress={() => setCurrentScreen(1)}>
        <Text style={{ fontSize: 13, color: COLORS.textMuted }}>
          Đã có tài khoản? <Text style={[styles.backLinkText, styles.backLinkGreen, { textDecorationLine: 'underline' }]}><Ionicons name="arrow-back" size={16} color={COLORS.green} /> Quay lại Đăng nhập</Text>
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );

  // ==========================================================================
  // MÀN HÌNH 3: TRANG CHỦ DASHBOARD (THÀNH VIÊN 1 - MÀU XANH DƯƠNG)
  // ==========================================================================
  const renderScreen3Dashboard = () => {
    const earnedPercent = Math.round((overallStats.earnedCredits / TOTAL_PROGRAM_CREDITS) * 100);
    const chartSemesters = semesterStats;
    const rankBadge = overallRank.tone === 'green' ? styles.badgeGreen : overallRank.tone === 'blue' ? styles.badgeBlue : overallRank.tone === 'amber' ? styles.badgeAmber : styles.badgeRed;
    const rankBadgeText = overallRank.tone === 'green' ? styles.badgeGreenText : overallRank.tone === 'blue' ? styles.badgeBlueText : overallRank.tone === 'amber' ? styles.badgeAmberText : styles.badgeRedText;

    return (
    <ScrollView contentContainerStyle={styles.bodyPadding}>
      {!!courseActionNotice && courseActionNotice.type === 'info' && (
        <View style={[styles.courseActionNotice, styles.courseActionNoticeInfo]}>
          <Text style={[styles.courseActionNoticeText, styles.courseActionNoticeInfoText]}>
            {courseActionNotice.message}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Đóng thông báo"
            onPress={dismissCourseActionNotice}
          >
            <Ionicons name="close" size={16} color={COLORS.blue} />
          </TouchableOpacity>
        </View>
      )}
      {!!profileNotice && (
        <View style={[styles.courseActionNotice, styles.courseActionNoticeSuccess]}>
          <Text style={[styles.courseActionNoticeText, styles.courseActionNoticeSuccessText]}>
            {profileNotice}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Đóng thông báo hồ sơ"
            onPress={() => setProfileNotice('')}
          >
            <Ionicons name="close" size={16} color={COLORS.green} />
          </TouchableOpacity>
        </View>
      )}
      <View style={[styles.rowBetween, { gap: 8 }]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ fontSize: 12, color: COLORS.textMuted }}>
            Xin chào, {profileName} <Ionicons name="hand-left-outline" size={13} color={COLORS.textMuted} />
          </Text>
          <Text style={styles.screenTitle}>Tổng quan Kết quả học tập</Text>
        </View>
        <View style={{ flexDirection: compactNativeLayout ? 'column-reverse' : 'row', alignItems: 'center', gap: 6 }}>
          <View style={hasOverallGpa ? rankBadge : styles.badgeGray}>
            <Text style={hasOverallGpa ? rankBadgeText : styles.badgeGrayText}>
              {hasOverallGpa ? overallRank.text : '--'}
            </Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Mở hồ sơ cá nhân"
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: COLORS.blue,
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onPress={() => setIsProfileModalOpen(true)}
          >
            <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: '700' }}>
              {avatarInitials}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Thẻ GPA Tích lũy */}
      <View style={styles.heroBlueCard}>
        <View style={[styles.rowBetween, styles.responsiveRow]}>
          <View style={styles.shrinkText}>
            <Text style={styles.heroSub}>GPA Tích lũy (Hệ 4)</Text>
            <Text style={styles.heroBig}>{overallGpaText} <Text style={{ fontSize: 16, fontWeight: '400' }}>/ 4.0</Text></Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.heroSub}>Điểm Hệ 10</Text>
            <Text style={{ color: COLORS.white, fontSize: 22, fontWeight: '600' }}>{overallAverageText}</Text>
          </View>
        </View>
        <View style={[styles.rowBetween, { marginTop: 8, gap: 8 }]}>
          <Text style={[styles.heroSub, styles.shrinkText]}>TC tích lũy: {overallStats.earnedCredits} / {TOTAL_PROGRAM_CREDITS} TC (Còn lại: {remainingCredits} TC)</Text>
          <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 12 }}>{earnedPercent}%</Text>
        </View>
        <Text style={{ color: '#FDE68A', fontSize: 11, marginTop: 4 }}>
          * Không tính học phần trượt (Điểm F &lt; 4.0) vào TC tích lũy
        </Text>
      </View>

      {/* Cảnh báo khi GPA tích lũy thấp hơn GPA mục tiêu trong hồ sơ */}
      {isGpaBelowTarget && (
        <View style={styles.gpaWarningCard}>
          <Ionicons name="warning-outline" size={20} color={COLORS.danger} />
          <View style={{ flex: 1 }}>
            <Text style={styles.gpaWarningTitle}>GPA đang dưới mục tiêu</Text>
            <Text style={styles.gpaWarningText}>
              GPA tích lũy hiện tại {overallGpaText} thấp hơn mục tiêu {targetGpa.toFixed(2)} ({(
                targetGpa - overallStats.gpa
              ).toFixed(2)} điểm). Hãy cải thiện điểm ở các học kỳ tiếp theo nhé!
            </Text>
          </View>
        </View>
      )}

      {/* Biểu đồ xu hướng GPA các kỳ */}
      <View style={styles.card}>
        <View style={[styles.rowBetween, styles.responsiveRow, { marginBottom: 8 }]}>
          <Text style={[styles.cardHeader, styles.shrinkText, { marginBottom: 0 }]}>Biểu đồ xu hướng GPA các kỳ</Text>
          <Text style={{ fontSize: 11, fontWeight: '600', color: hasFinalSemesterGpa(currentSemesterStats.stats) ? (gpaDelta >= 0 ? COLORS.green : COLORS.danger) : COLORS.textMuted }}>
            {hasFinalSemesterGpa(currentSemesterStats.stats) ? `${gpaDelta >= 0 ? '+' : ''}${gpaDelta.toFixed(2)} kỳ này` : '-- kỳ này'}
          </Text>
        </View>
        <ScrollView horizontal nestedScrollEnabled style={styles.chartBox} contentContainerStyle={styles.chartPlot}>
          {chartSemesters.map((sem, index) => {
            const isActive = index === chartSemesters.length - 1;
            const hasFinalGpa = hasFinalSemesterGpa(sem.stats);
            const isProvisionalGpa = isSemesterGpaProvisional(sem.stats);
            const h = (hasFinalGpa || isProvisionalGpa) ? Math.max(16, Math.round((sem.stats.gpa / 4) * 90)) : 16;
            return (
              <View key={sem.id} style={styles.chartColumn}>
                <Text style={{ fontSize: 11, fontWeight: '600', color: isActive ? COLORS.blue : COLORS.textMuted }}>
                  {formatSemesterGpa(sem.stats)}
                </Text>
                <View style={{ width: 34, height: h, backgroundColor: hasFinalGpa ? (isActive ? COLORS.blue : '#93C5FD') : isProvisionalGpa ? '#BFDBFE' : COLORS.border, borderRadius: 6, marginVertical: 4 }} />
                <Text style={{ fontSize: 11, color: isActive ? COLORS.blue : COLORS.textMuted, fontWeight: isActive ? '700' : '400' }}>
                  {sem.rawName.replace(/^Học kỳ\s*/, 'HK')}
                </Text>
                <Text style={styles.chartYear}>
                  {sem.year.replace(/\s*-\s*/, '-')}
                </Text>
              </View>
            );
          })}
        </ScrollView>
      </View>

      {/* Danh sách Học kỳ + Tìm kiếm Học kỳ theo Năm học */}
      <View style={[styles.rowBetween, { gap: 8, marginBottom: 8 }]}>
        <Text style={[styles.sectionTitle, { flex: 1 }]}>Danh sách Học kỳ ({semesterStats.length}/{TOTAL_PROGRAM_SEMESTERS} kỳ)</Text>
        <TouchableOpacity accessibilityLabel="Thêm kỳ mới" onPress={() => setCurrentScreen(4)}>
          <Text style={{ color: COLORS.blue, fontWeight: '600', fontSize: 13 }}>{compactNativeLayout ? '+ Thêm kỳ' : '+ Thêm kỳ mới'}</Text>
        </TouchableOpacity>
      </View>

      <View style={{ position: 'relative', justifyContent: 'center' }}>
        <TextInput
          style={[styles.searchBar, { paddingLeft: 34 }]}
          placeholder="Tìm học kỳ theo năm học (VD: 2026)..."
          value={semesterYearQuery}
          onChangeText={setSemesterYearQuery}
        />
        <Ionicons name="search" size={15} color={COLORS.textMuted} style={{ position: 'absolute', left: 12 }} />
      </View>

      {semesterStats.filter((item) =>
        item.name.toLowerCase().includes(semesterYearQuery.toLowerCase())
      ).reverse().map((sem) => (
        <TouchableOpacity
          key={sem.id}
          style={[styles.card, styles.rowBetween]}
          onPress={() => {
            setSelectedSemesterId(sem.id);
            setCurrentScreen(5);
          }}
        >
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={styles.itemTitle}>{sem.name}</Text>
            <Text style={styles.itemSub}>
              {sem.stats.count} học phần • Đạt {sem.stats.earnedCredits}/{sem.stats.totalCredits} TC
              {sem.stats.failedCredits > 0 ? ` (Trượt ${sem.stats.failedCredits} TC)` : ''}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <View style={[styles.badgeBlue, { width: 84, alignItems: 'center' }]}>
              <Text style={styles.badgeBlueText}>GPA: {formatSemesterGpa(sem.stats)}</Text>
            </View>
          </View>
        </TouchableOpacity>
      ))}
      {semesterStats.length === 0 && (
        <View style={styles.card}>
          <Text style={[styles.itemSub, { textAlign: 'center', marginBottom: 10 }]}>
            Tài khoản chưa có học kỳ. Hãy tạo học kỳ đầu tiên để bắt đầu nhập môn học.
          </Text>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: COLORS.blue }]}
            onPress={() => setCurrentScreen(4)}
          >
            <Text style={styles.primaryBtnText}>Tạo học kỳ đầu tiên</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
    );
  };

  // ==========================================================================
  // MÀN HÌNH 4: QUẢN LÝ HỌC KỲ (THÀNH VIÊN 1 - MÀU XANH DƯƠNG)
  // ==========================================================================
  const renderScreen4SemesterManage = () => (
    <ScrollView contentContainerStyle={styles.bodyPadding}>
      <TouchableOpacity style={styles.backLinkRow} onPress={() => setCurrentScreen(3)}>
        <Ionicons name="arrow-back" size={16} color={COLORS.blue} />
        <Text style={[styles.backLinkText, styles.backLinkBlue]}>Quay lại</Text>
      </TouchableOpacity>

      <View style={styles.rowBetween}>
        <Text style={styles.screenTitle}>Quản lý Học kỳ (CRUD)</Text>
      </View>

      {/* Dòng Số tín chỉ còn lại phải học */}
      <View style={[styles.card, { backgroundColor: COLORS.blueLight, borderColor: COLORS.blue }]}>
        <View style={[styles.rowBetween, styles.responsiveRow]}>
          <Text style={[styles.shrinkText, { fontSize: 13, fontWeight: '800', color: COLORS.blue }]}>
            <Ionicons name="pin" size={13} color={COLORS.blue} /> Số tín chỉ còn lại phải học:
          </Text>
          <Text style={styles.badgeBlueText}>{remainingCredits} / {TOTAL_PROGRAM_CREDITS} TC</Text>
        </View>
        <Text style={{ fontSize: 11, color: COLORS.textMuted, marginTop: 4 }}>
          Đã tích lũy: {overallStats.earnedCredits} TC (Không tính {overallStats.failedCredits} TC môn trượt) • Học kỳ: {semesterStats.length} / {TOTAL_PROGRAM_SEMESTERS} kỳ
        </Text>
      </View>

      {/* Form Thêm Học kỳ mới */}
      <View style={[styles.card, { borderColor: COLORS.blue, borderWidth: 1.5 }]}>
        <Text style={[styles.cardHeader, { color: COLORS.blue }]}>
          <Ionicons name="add-circle" size={14} color={COLORS.blue} /> Thêm Học kỳ mới
        </Text>
        <Text style={styles.label}>Tên học kỳ</Text>
        <TextInput
          style={styles.input}
          value={newSemesterName}
          onChangeText={(value) => {
            setNewSemesterName(value);
            setSemesterFormError('');
          }}
          placeholder="Ví dụ: Học kỳ 1"
        />
        <Text style={styles.label}>Năm học</Text>
        <TextInput
          style={styles.input}
          value={newSemesterYear}
          onChangeText={(value) => {
            setNewSemesterYear(value);
            setSemesterFormError('');
          }}
          placeholder="YYYY - YYYY"
        />
        {!!semesterFormError && (
          <Text style={{ color: COLORS.danger, fontSize: 12, fontWeight: '600', marginBottom: 10 }}>
            {semesterFormError}
          </Text>
        )}
        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: COLORS.blue }]}
          onPress={createSemester}
        >
          <Text style={styles.primaryBtnText}>Lưu Học kỳ</Text>
        </TouchableOpacity>
      </View>

      {/* Danh sách các học kỳ hiện có (Không cho sửa/xóa theo yêu cầu) */}
      <Text style={styles.sectionTitle}>Các học kỳ hiện có ({semesterStats.length})</Text>
      {semesterStats.map((sem) => (
        <View key={sem.id} style={[styles.card, styles.rowBetween]}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={styles.itemTitle}>{sem.rawName} • {sem.year}</Text>
            <Text style={styles.itemSub}>
              {sem.stats.totalCredits} Tín chỉ • GPA: {formatSemesterGpa(sem.stats)}
              {hasFinalSemesterGpa(sem.stats) ? ` (${getRankByGPA(sem.stats.gpa).text})` : ''}
            </Text>
          </View>
          <View style={sem.status === 'Đang học' ? styles.badgeGreen : sem.status === 'Chưa xác nhận' ? styles.badgeAmber : styles.badgeGray}>
            <Text style={sem.status === 'Đang học' ? styles.badgeGreenText : sem.status === 'Chưa xác nhận' ? styles.badgeAmberText : styles.badgeGrayText}>{sem.status}</Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );

  // ==========================================================================
  // MÀN HÌNH 5: BẢNG ĐIỂM HỌC KỲ 1 (CHỈ XEM - THÀNH VIÊN 1 - XANH DƯƠNG)
  // ==========================================================================
  const renderScreen5SemesterDetail = () => {
    const sem = semesterStats.find((item) => item.id === selectedSemesterId) || currentSemesterStats;
    const detailCourses = subjects.filter((item) => item.sem === sem.id);
    const hasFinalGpa = hasFinalSemesterGpa(sem.stats);
    const isProvisionalGpa = isSemesterGpaProvisional(sem.stats);
    const rank = getRankByGPA(sem.stats.gpa);
    const rankBadge = rank.tone === 'green' ? styles.badgeGreen : rank.tone === 'blue' ? styles.badgeBlue : rank.tone === 'amber' ? styles.badgeAmber : styles.badgeRed;
    const rankBadgeText = rank.tone === 'green' ? styles.badgeGreenText : rank.tone === 'blue' ? styles.badgeBlueText : rank.tone === 'amber' ? styles.badgeAmberText : styles.badgeRedText;

    return (
    <ScrollView contentContainerStyle={styles.bodyPadding}>
      <TouchableOpacity style={styles.backLinkRow} onPress={() => setCurrentScreen(3)}>
        <Ionicons name="arrow-back" size={16} color={COLORS.blue} />
        <Text style={[styles.backLinkText, styles.backLinkBlue]}>Quay lại Trang chủ</Text>
      </TouchableOpacity>

      <View style={[styles.rowBetween, styles.responsiveRow]}>
        <Text style={[styles.screenTitle, styles.shrinkText]}>{sem.name}</Text>
        {hasFinalGpa && <View style={rankBadge}><Text style={rankBadgeText}>{rank.text}</Text></View>}
      </View>

      <View style={styles.heroBlueCard}>
        <View style={[styles.rowBetween, { gap: 8, alignItems: 'flex-start' }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroSub}>{compactNativeLayout ? 'GPA hệ 4' : 'GPA Học kỳ (Hệ 4)'}</Text>
            <Text style={compactNativeLayout ? [styles.heroBig, { fontSize: 20 }] : styles.heroBig}>
              {formatSemesterGpa(sem.stats)}{!compactNativeLayout && <Text style={{ fontSize: 14 }}> / 4.0</Text>}
            </Text>
          </View>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={styles.heroSub}>TBC Hệ 10</Text>
            <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: '600' }}>{formatSemesterAverage(sem.stats)}</Text>
          </View>
          <View style={{ flex: 1, alignItems: 'flex-end' }}>
            <Text style={styles.heroSub}>Tín chỉ đạt</Text>
            <Text style={{ color: COLORS.white, fontSize: compactNativeLayout ? 17 : 20, fontWeight: '600', textAlign: 'right' }}>
              {compactNativeLayout ? `${sem.stats.earnedCredits}/${sem.stats.totalCredits}` : `${sem.stats.earnedCredits} / ${sem.stats.totalCredits} TC`}
            </Text>
          </View>
        </View>
        <Text style={[styles.heroSub, { marginTop: 8 }]}>
          Tổng {sem.stats.count} học phần trong kỳ • TC còn lại toàn khóa: {remainingCredits}/{TOTAL_PROGRAM_CREDITS} TC
        </Text>
        {isProvisionalGpa && (
          <Text style={[styles.heroSub, { marginTop: 4 }]}>
            * Tạm tính: đã có điểm {sem.stats.gradedCount}/{sem.stats.count} môn
          </Text>
        )}
      </View>

      <View style={[styles.rowBetween, { marginTop: 8, marginBottom: 8 }]}>
        <Text style={[styles.sectionTitle, { flex: 1, paddingRight: 8, marginVertical: 0 }]}>
          Điểm các môn trong Học kỳ ({detailCourses.length})
        </Text>
        {sem.isConfirmed && (
          <View style={styles.badgeGreen}>
            <Text style={styles.badgeGreenText}>Đã xác nhận</Text>
          </View>
        )}
        {sem.canConfirm && (
          <TouchableOpacity
            style={styles.confirmGradesButton}
            accessibilityRole="button"
            onPress={() => openConfirmSemesterDialog(sem.id)}
          >
            <Ionicons name="checkmark-circle" size={15} color={COLORS.white} />
            <Text style={styles.confirmGradesButtonText}>Xác nhận điểm</Text>
          </TouchableOpacity>
        )}
      </View>
      {sem.isConfirmed && (
        <Text style={styles.lockedSemesterNotice}>
          🔒 Học kỳ đã xác nhận điểm — không thể sửa hoặc xóa điểm.
        </Text>
      )}
      {!sem.isConfirmed && detailCourses.some((course) => !parseCourseCredits(course.credits)) && (
        <Text style={styles.lockedSemesterNotice}>Bổ sung số tín chỉ còn thiếu trước khi xác nhận học kỳ.</Text>
      )}
      {detailCourses.map((course, index) => {
        const isFailed = course.status === 'failed';
        const isPending = course.status === 'pending';
        const badgeStyle = isFailed ? styles.badgeRed : isPending ? styles.badgeAmber : styles.badgeGreen;
        const badgeTextStyle = isFailed ? styles.badgeRedText : isPending ? styles.badgeAmberText : styles.badgeGreenText;
        const badgeLabel = parseGradeValue(course.total) === null ? course.badge : `Tổng: ${course.total} • ${course.badge}`;

        return (
          <View key={course.id} style={[styles.card, isFailed && { borderColor: COLORS.danger }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.itemTitle, { flex: 1, paddingRight: 8 }]}>
                {index + 1}. {course.name} ({course.credits > 0 ? `${course.credits} TC` : 'Chưa có tín chỉ'})
              </Text>
              <View style={badgeStyle}>
                <Text style={badgeTextStyle}>{badgeLabel}</Text>
              </View>
            </View>
            <Text style={styles.itemSub}>
              CC: {formatComponentScore(course.cc, course.weights.cc)} ({course.weights.cc}%) • GK: {formatComponentScore(course.gk, course.weights.gk)} ({course.weights.gk}%) • CK: {formatComponentScore(course.ck, course.weights.ck)} ({course.weights.ck}%)
            </Text>
          </View>
        );
      })}

      <Modal
        visible={isConfirmSemesterDialogVisible}
        transparent
        animationType="fade"
        onRequestClose={closeConfirmSemesterDialog}
      >
        <View style={styles.deleteDialogBackdrop}>
          <View style={styles.deleteDialog}>
            <Text style={styles.deleteDialogTitle}>Xác nhận điểm học kỳ?</Text>
            <Text style={styles.deleteDialogMessage}>
              Bạn xác nhận đã hoàn thành “{sem.rawName} • {sem.year}”?
            </Text>
            <Text style={[styles.deleteDialogMessage, { marginTop: 8 }]}>
              Sau khi xác nhận, học kỳ sẽ chuyển sang <Text style={{ fontWeight: '700' }}>Hoàn thành</Text> và
              toàn bộ điểm của {detailCourses.length} môn sẽ bị khóa, không sửa hoặc xóa được nữa.
            </Text>
            <View style={styles.deleteDialogActions}>
              <TouchableOpacity
                style={styles.deleteCancelButton}
                disabled={isConfirmingSemester}
                onPress={closeConfirmSemesterDialog}
              >
                <Text style={styles.deleteCancelButtonText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmDialogButton, isConfirmingSemester && { opacity: 0.6 }]}
                disabled={isConfirmingSemester}
                onPress={() => confirmSemesterGrades(sem.id)}
              >
                <Text style={styles.confirmDialogButtonText}>
                  {isConfirmingSemester ? 'Đang xác nhận...' : 'Xác nhận điểm'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
    );
  };

  // ==========================================================================
  // MÀN HÌNH 6: DANH SÁCH MÔN & TÌM KIẾM (THÀNH VIÊN 2 - MÀU TÍM)
  // ==========================================================================
  const renderScreen6SubjectList = () => {
    const showIncompleteCourses = selectedStatusFilter === 'incomplete';
    const showAllSemesters = selectedSemesterFilter === 'all';
    const showImportDrafts = showAllSemesters && (showIncompleteCourses || selectedStatusFilter === 'all');
    const query = subjectSearchQuery.trim().toLocaleLowerCase();
    const visibleImportDrafts = showAllSemesters ? importDrafts.filter((draft) =>
      !query || (draft.name || 'Chưa đặt tên môn').toLocaleLowerCase().includes(query)
    ) : [];
    const semesterSubjects = subjects.filter((subject) => {
      const matchesQuery =
        !query ||
        subject.name.toLocaleLowerCase().includes(query) ||
        subject.semester.toLocaleLowerCase().includes(query);
      const matchesSemester =
        selectedSemesterFilter === 'all' || subject.sem === selectedSemesterFilter;

      return matchesQuery && matchesSemester;
    });
    const visibleSubjects = semesterSubjects
      .filter((subject) => selectedStatusFilter === 'all' || subject.status === selectedStatusFilter)
      .map((subject, index) => ({ subject, index }))
      .sort((a, b) => {
        const aHasNoFinalGrade = parseGradeValue(a.subject.total) === null;
        const bHasNoFinalGrade = parseGradeValue(b.subject.total) === null;
        return Number(bHasNoFinalGrade) - Number(aHasNoFinalGrade) || a.index - b.index;
      })
      .map(({ subject }) => subject);
    const selectedSemesterLabel =
      selectedSemesterFilter === 'all'
        ? 'Tất cả học kỳ'
        : semesters.find((semester) => semester.id === selectedSemesterFilter)?.name || 'Tất cả học kỳ';
    const selectSemesterFilter = (semesterId) => {
      setSelectedSemesterFilter(semesterId);
      if (semesterId !== 'all' && showIncompleteCourses) setSelectedStatusFilter('all');
    };
    const statusFilters = [
      { key: 'all', label: 'Tất cả', count: semesterSubjects.length + visibleImportDrafts.length },
      { key: 'passed', label: 'Đã đạt', count: semesterSubjects.filter((item) => item.status === 'passed').length },
      { key: 'pending', label: 'Chờ điểm', count: semesterSubjects.filter((item) => item.status === 'pending').length },
    ];
    if (showAllSemesters) {
      statusFilters.push({ key: 'incomplete', label: 'Chưa đủ thông tin', count: importDrafts.length });
    }
    const wrapStatusFilters = compactNativeLayout && showAllSemesters;

    return (
      <ScrollView contentContainerStyle={styles.subjectScreen}>
        <View style={styles.subjectHeader}>
          <Text style={styles.subjectTitle}>Môn học &amp; Bảng điểm</Text>
          <TouchableOpacity
            style={styles.addSubjectButton}
            accessibilityRole="button"
            onPress={() => setCurrentScreen(7)}
          >
            <Text style={styles.addSubjectButtonText}>+ Thêm môn</Text>
          </TouchableOpacity>
        </View>

        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          <TouchableOpacity
            style={[styles.importGradesButton, { flex: 1, alignItems: 'center' }]}
            accessibilityRole="button"
            accessibilityLabel="Nhập điểm từ file CSV hoặc Excel"
            disabled={isGradeImportBusy || isGradeExportBusy}
            onPress={importGradesFromFile}
          >
            <Text style={styles.importGradesButtonText}>{isGradeImportBusy ? 'Đang xử lý…' : '⇧ Nhập điểm'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.importGradesButton, { flex: 1, alignItems: 'center' }]}
            accessibilityRole="button"
            accessibilityLabel="Xuất bảng điểm ra file CSV"
            disabled={isGradeImportBusy || isGradeExportBusy}
            onPress={exportGradeData}
          >
            <Text style={styles.importGradesButtonText}>{isGradeExportBusy ? 'Đang xuất…' : '⇩ Xuất điểm'}</Text>
          </TouchableOpacity>
        </View>

        {!!profileNotice && (
          <Text style={{ fontSize: 11, fontWeight: '600', color: COLORS.green, marginBottom: 8 }}>
            {profileNotice}
          </Text>
        )}

        <View style={styles.subjectSearch}>
          <Ionicons name="search-outline" size={14} color={COLORS.textMuted} />
          <TextInput
            accessibilityLabel="Tìm kiếm môn học"
            style={styles.subjectSearchInput}
            placeholder="Tìm tên môn học (VD: Lập trình)..."
            value={subjectSearchQuery}
            onChangeText={setSubjectSearchQuery}
          />
        </View>

        <View style={[styles.semesterFilterContainer, isSemesterFilterExpanded && styles.semesterFilterContainerExpanded]}>
          <View style={styles.semesterFilterRow}>
            <Text style={styles.semesterFilterTitle}>{compactNativeLayout ? 'Học kỳ' : '🗓 Lọc theo Học kỳ:'}</Text>
            <View style={styles.semesterDropdownWrap}>
              <TouchableOpacity
                style={styles.semesterDropdownButton}
                onPress={() => setIsSemesterFilterExpanded((expanded) => !expanded)}
              >
                <Text style={styles.semesterDropdownText}>
                  {selectedSemesterLabel}
                </Text>
                <Ionicons
                  name={isSemesterFilterExpanded ? 'chevron-up' : 'chevron-down'}
                  size={15}
                  color={COLORS.purple}
                />
              </TouchableOpacity>

              {!useNativeSemesterPicker && isSemesterFilterExpanded && (
                <View style={styles.semesterDropdownMenu}>
                  {[{ id: 'all', name: 'Tất cả học kỳ' }, ...semesters].map((semester) => (
                    <TouchableOpacity
                      key={semester.id}
                      style={[
                        styles.semesterDropdownOption,
                        selectedSemesterFilter === semester.id && styles.semesterDropdownOptionSelected,
                      ]}
                      onPress={() => {
                        selectSemesterFilter(semester.id);
                        setIsSemesterFilterExpanded(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.semesterDropdownOptionText,
                          selectedSemesterFilter === semester.id && styles.semesterDropdownOptionTextSelected,
                        ]}
                      >
                        {semester.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          </View>
        </View>

        {useNativeSemesterPicker && renderNativeSemesterPicker(
          isSemesterFilterExpanded, 'Lọc theo học kỳ', () => setIsSemesterFilterExpanded(false),
          [{ id: 'all', name: 'Tất cả học kỳ' }, ...semesters], selectedSemesterFilter, selectSemesterFilter
        )}

        <View style={[styles.subjectStatusFilters, wrapStatusFilters && { flexWrap: 'wrap' }]}>
          {statusFilters.map((filter) => {
            const active = selectedStatusFilter === filter.key;
            return (
              <TouchableOpacity
                key={filter.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[
                  styles.subjectStatusChip,
                  wrapStatusFilters ? { flexBasis: '45%' } : filter.key === 'incomplete' && { flex: 1.6 },
                  active && styles.subjectStatusChipActive,
                ]}
                onPress={() => setSelectedStatusFilter(filter.key)}
              >
                <Text style={[styles.subjectStatusChipText, { textAlign: 'center' }, active && styles.subjectStatusChipTextActive]}>
                  {filter.label} ({filter.count})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {!!courseActionNotice && (
          <View
            accessibilityRole="alert"
            style={[
              styles.courseActionNotice,
              courseActionNotice.type === 'error'
                ? styles.courseActionNoticeError
                : styles.courseActionNoticeSuccess,
            ]}
          >
            <Text
              style={[
                styles.courseActionNoticeText,
                courseActionNotice.type === 'error'
                  ? styles.courseActionNoticeErrorText
                  : styles.courseActionNoticeSuccessText,
              ]}
            >
              {courseActionNotice.type === 'error' ? '🗑 ' : '✓ '}
              {courseActionNotice.message}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Đóng thông báo"
              onPress={dismissCourseActionNotice}
            >
              <Ionicons
                name="close"
                size={16}
                color={courseActionNotice.type === 'error' ? COLORS.danger : COLORS.green}
              />
            </TouchableOpacity>
          </View>
        )}

        <Text style={styles.importGradesHint}>
          Nhập CSV, XLS hoặc XLSX có các cột bạn cần. Bạn có thể bổ sung tên môn hoặc học kỳ sau khi nhập.
        </Text>
        {!!gradeImportMessage && (
          <Text style={[
            styles.importGradesMessage,
            gradeImportMessageType === 'error'
              ? styles.importGradesMessageError
              : styles.importGradesMessageSuccess,
          ]}>
            {gradeImportMessage}
          </Text>
        )}

        {showImportDrafts && (showIncompleteCourses || visibleImportDrafts.length > 0) && (
          <View>
            {!showIncompleteCourses && (
              <Text style={styles.sectionTitle}>Học phần chưa đủ thông tin ({visibleImportDrafts.length})</Text>
            )}
            <Text style={styles.importGradesHint}>
              {importDrafts.length
                ? 'Học phần chưa đủ thông tin chưa được tính vào GPA.'
                : 'Hiện không có học phần nhập từ file cần bổ sung thông tin.'}
            </Text>
            {visibleImportDrafts.map((draft) => (
              <ImportDraftCard key={draft.id} draft={draft} onEdit={() => { setShowDraftSemesters(false); openImportDraft(draft); }} />
            ))}
            {importDrafts.length > 0 && visibleImportDrafts.length === 0 && (
              <Text style={styles.itemSub}>Không tìm thấy học phần phù hợp.</Text>
            )}
          </View>
        )}
        {!showIncompleteCourses && visibleSubjects.map((subject, index) => {
          const isFailed = subject.status === 'failed';
          const isPending = subject.status === 'pending';
          const badgeStyle = isFailed
            ? styles.badgeRed
            : isPending
              ? styles.badgeAmber
              : styles.badgeGreen;
          const badgeTextStyle = isFailed
            ? styles.badgeRedText
            : isPending
              ? styles.badgeAmberText
              : styles.badgeGreenText;

          const gradeValues = [
            { label: 'CC', value: subject.cc, weight: subject.weights.cc },
            { label: 'GK', value: subject.gk, weight: subject.weights.gk },
            { label: 'CK', value: subject.ck, weight: subject.weights.ck },
            { label: 'Tổng', value: subject.total },
          ];

          return (
            <View key={subject.id} style={[styles.subjectCard, isFailed && styles.failedSubjectCard]}>
              <View style={styles.subjectCardHeading}>
                <View style={styles.subjectCardCopy}>
                  <Text style={styles.subjectCardTitle}>
                    {subject.name}{isFailed ? ' (Trượt - Học lại)' : subject.status === 'passed' ? ' (Đã đạt)' : ''}
                  </Text>
                  <Text style={[styles.subjectCardMeta, isFailed && styles.failedSubjectMeta]}>
                    {subject.courseCode ? `${subject.courseCode} • ` : ''}{subject.credits > 0 ? `${subject.credits} Tín chỉ` : 'Chưa có tín chỉ'} • {subject.semester} • {subject.weights.cc}%-{subject.weights.gk}%-{subject.weights.ck}%
                    {isFailed ? ' • Không tính vào TC tích lũy' : ''}
                  </Text>
                </View>
                <View style={[styles.subjectGradeBadge, isFailed ? styles.failedGradeBadge : isPending ? styles.pendingGradeBadge : styles.passedGradeBadge]}>
                  <Text style={badgeTextStyle}>{subject.badge}</Text>
                </View>
              </View>

              <View style={[styles.gradeGrid, isFailed && styles.failedGradeGrid]}>
                {gradeValues.map((grade) => {
                  const displayValue = grade.weight === undefined
                    ? grade.value
                    : formatComponentScore(grade.value, grade.weight);
                  return (
                    <View key={grade.label} style={styles.gradeCell}>
                      <Text style={styles.gradeCellLabel}>{grade.label}</Text>
                      <Text style={[styles.gradeCellValue, isFailed && styles.failedGradeValue, (grade.value === 'Chưa nhập' || displayValue === '--') && styles.pendingGradeValue]}>
                        {displayValue}
                      </Text>
                    </View>
                  );
                })}
              </View>

              {subject.canEdit && (
                <TouchableOpacity
                  style={styles.editSubjectButton}
                  onPress={() => openEditCourse(subject)}
                >
                  <Text style={styles.editSubjectButtonText}>✏️ Sửa học phần &amp; Sửa điểm</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}

        {!showIncompleteCourses && visibleSubjects.length === 0 && (!showImportDrafts || visibleImportDrafts.length === 0) && (
          <View style={styles.subjectCard}>
            <Text style={[styles.subjectCardMeta, { textAlign: 'center' }]}>
              Không tìm thấy môn học phù hợp.
            </Text>
          </View>
        )}
      </ScrollView>
    );
  };

  // ==========================================================================
  // MÀN HÌNH 7: THÊM HỌC PHẦN MỚI (THÀNH VIÊN 2 - MÀU TÍM)
  // ==========================================================================
  const renderScreen7AddCourse = () => (
    <ScrollView contentContainerStyle={styles.bodyPadding}>
      <TouchableOpacity style={styles.backLinkRow} onPress={() => setCurrentScreen(6)}>
        <Ionicons name="arrow-back" size={16} color={COLORS.purple} />
        <Text style={[styles.backLinkText, styles.backLinkPurple]}>Quay lại</Text>
      </TouchableOpacity>

      <View style={styles.rowBetween}>
        <Text style={styles.screenTitle}>Thêm Học Phần Mới</Text>
      </View>

      <View style={[
        styles.card,
        { borderColor: COLORS.purple, borderWidth: 1.5, minHeight: 430 },
        isAddCourseSemesterOpen && styles.openDropdownCard,
      ]}>
        <Text style={styles.label}>1. Tên học phần mới *</Text>
        <TextInput
          style={styles.input}
          value={addCourseName}
          placeholder="Nhập tên học phần"
          onChangeText={(value) => {
            setAddCourseName(value);
            setAddCourseError('');
          }}
        />

        {addCoursePreview.kind === 'retake' && (
          <View style={{
            backgroundColor: COLORS.amberLight,
            borderColor: COLORS.amber,
            borderWidth: 1,
            borderRadius: 12,
            padding: 10,
            marginTop: 8,
          }}>
            <Text style={{ color: COLORS.amber, fontSize: 11, fontWeight: '700' }}>
              <Ionicons name="repeat" size={12} color={COLORS.amber} /> Học lại lần {addCoursePreview.attemptNo}
            </Text>
            <Text style={{ color: COLORS.textDark, fontSize: 11, marginTop: 3, lineHeight: 16 }}>
              {addCoursePreview.message}
            </Text>
          </View>
        )}

        {addCoursePreview.kind === 'blocked' && (
          <View style={{
            backgroundColor: COLORS.dangerLight,
            borderColor: COLORS.danger,
            borderWidth: 1,
            borderRadius: 12,
            padding: 10,
            marginTop: 8,
          }}>
            <Text style={{ color: COLORS.danger, fontSize: 11, fontWeight: '600', lineHeight: 16 }}>
              <Ionicons name="alert-circle" size={12} color={COLORS.danger} /> {addCoursePreview.message}
            </Text>
          </View>
        )}

        <View style={[styles.rowGap, isAddCourseSemesterOpen && styles.openDropdownRow]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>2. Tín chỉ *</Text>
            <TextInput
              style={[styles.input, { minHeight: 44 }]}
              keyboardType="numeric"
              value={addCourseCredits}
              placeholder="1–20"
              onChangeText={(value) => {
                setAddCourseCredits(value);
                setAddCourseError('');
              }}
            />
          </View>
          <View style={[styles.semesterSelectWrap, { flex: 1 }, isAddCourseSemesterOpen && styles.openDropdownCard]}>
            <Text style={styles.label}>3. Học kỳ *</Text>
            <TouchableOpacity
              style={[styles.semesterSelectButton, { minHeight: 44, paddingHorizontal: 8 }]}
              onPress={() => setIsAddCourseSemesterOpen(!isAddCourseSemesterOpen)}
            >
              <Text style={[styles.semesterSelectText, styles.shrinkText]}>{selectedAddCourseSemester}</Text>
              <Text style={styles.semesterSelectArrow}>
                {isAddCourseSemesterOpen ? <Ionicons name="chevron-up" size={12} color={COLORS.purple} /> : <Ionicons name="chevron-down" size={12} color={COLORS.purple} />}
              </Text>
            </TouchableOpacity>
            {!useNativeSemesterPicker && isAddCourseSemesterOpen && (
              <View style={[styles.semesterSelectMenu, { borderColor: COLORS.purple }]}>
                {courseSemesterOptions.map((semester, index) => (
                  <TouchableOpacity
                    key={semester}
                    style={[
                      styles.semesterSelectOption,
                      selectedAddCourseSemester === semester && { backgroundColor: COLORS.purpleLight },
                      index < courseSemesterOptions.length - 1 && styles.semesterSelectOptionBorder,
                    ]}
                    onPress={() => {
                      setSelectedAddCourseSemester(semester);
                      setIsAddCourseSemesterOpen(false);
                      setAddCourseError('');
                    }}
                  >
                    <Text style={[
                      styles.semesterSelectText,
                      selectedAddCourseSemester === semester && { color: COLORS.purple, fontWeight: '600' },
                    ]}>
                      {semester}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        </View>

        {useNativeSemesterPicker && renderNativeSemesterPicker(
          isAddCourseSemesterOpen, 'Chọn học kỳ', () => setIsAddCourseSemesterOpen(false),
          courseSemesterOptions.map((name) => ({ id: name, name })), selectedAddCourseSemester,
          (name) => {
            setSelectedAddCourseSemester(name);
            setAddCourseError('');
          }
        )}

        <View style={[styles.rowBetween, styles.responsiveRow, { marginBottom: 6 }]}>
          <Text style={[styles.label, styles.shrinkText, { marginBottom: 0 }]}>4. Tỷ lệ trọng số (%) *</Text>
          <Text style={{ fontSize: 11, fontWeight: '600', color: addWeightTotal === 100 ? COLORS.green : COLORS.danger }}>
            {addWeightTotal === null ? 'Trọng số không hợp lệ' : `Tổng = ${addWeightTotal}%`} {addWeightTotal === 100 ? <Ionicons name="checkmark-circle" size={12} color={COLORS.green} /> : <Ionicons name="close-circle" size={12} color={COLORS.danger} />}
          </Text>
        </View>
        <View style={styles.rowGap}>
          {[
            { key: 'cc', label: 'Chuyên cần' },
            { key: 'gk', label: 'Giữa kỳ' },
            { key: 'ck', label: 'Cuối kỳ' },
          ].map((item) => (
            <View key={item.key} style={styles.weightBox}>
              <Text style={[styles.gradeLabel, { fontSize: 11 }]}>{item.label}</Text>
              <View style={styles.weightValueRow}>
                <TextInput
                  style={styles.weightInput}
                  keyboardType="decimal-pad"
                  value={addCourseWeights[item.key]}
                  onChangeText={(value) =>
                    setAddCourseWeights((current) => ({ ...current, [item.key]: value }))
                  }
                />
                <Text style={styles.weightVal}>%</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={{ backgroundColor: COLORS.bg, padding: 12, borderRadius: 12, marginTop: 12 }}>
          <Text style={{ fontSize: 11, color: COLORS.textMuted }}>
            <Ionicons name="bulb-outline" size={12} color={COLORS.textMuted} /> Lưu ý: Học phần mới tạo sẽ ở trạng thái Chờ nhập điểm. Khi có điểm, bấm nút "Sửa học phần & Sửa điểm" ngoài danh sách.
          </Text>
        </View>

        {!!addCourseError && (
          <Text style={{ color: COLORS.danger, fontSize: 12, fontWeight: '600', marginTop: 10 }}>
            {addCourseError}
          </Text>
        )}

        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: COLORS.purple, marginTop: 14 }]}
          onPress={createCourse}
        >
          <Text style={styles.primaryBtnText}>
            <Ionicons name="add-circle" size={13} color={COLORS.white} /> Tạo học phần mới
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  // ==========================================================================
  // MÀN HÌNH 8: SỬA HỌC PHẦN & SỬA ĐIỂM (THÀNH VIÊN 2 - MÀU TÍM)
  // ==========================================================================
  const renderScreen8EditCourseAndGrade = () => {
    const isDraft = !!editingImportDraft;
    if (!isDraft && !editingCourse) return null;
    const draftTerm = parseSemesterLabel(draftSemester);
    const targetDraftCourse = isDraft && draftTerm && subjects.find((course) =>
      normalizeImportHeader(course.name) === normalizeImportHeader(editCourseName)
      && parseSemesterLabel(course.semester)?.canonical === draftTerm.canonical
    );
    const isMissingDraftWeights = isDraft && Object.values(editCourseWeights).every((value) => !value.trim());
    const liveTotal = isDraft
      ? (editWeightTotal === 100 ? calcCourseTotal(editCourseGrades, editCourseWeights) : null)
      : editedCourseTotal;
    const liveLetter = getGradeLetter(liveTotal);
    const credits = parseCourseCredits(editCourseCredits)
      ?? (!isDraft && editingCourse?.credits === 0 && !editCourseCredits.trim() ? 0 : null);
    const isFailed = liveLetter ? liveLetter.status === 'failed' : false;
    const resultBg = liveLetter === null ? COLORS.bg : isFailed ? COLORS.dangerLight : COLORS.greenLight;
    const resultColor = liveLetter === null ? COLORS.textMuted : isFailed ? COLORS.danger : COLORS.green;
    const hasInvalidGrade = ['cc', 'gk', 'ck'].some(
      (key) => (isDraft || parseDecimalValue(editCourseWeights[key]) > 0) && isGradeValueInvalid(editCourseGrades[key])
    );
    const validWeights = editWeightTotal === 100 || (isMissingDraftWeights && !!targetDraftCourse);
    const validCredits = credits !== null || (!!targetDraftCourse && !editCourseCredits.trim());
    const canSaveCourse = validWeights && !hasInvalidGrade && validCredits
      && (!isDraft || (editCourseName.trim() && draftTerm && !draftSemesterLockError && !isGradeImportBusy));
    const selectableSemesters = isDraft
      ? semesters.filter((semester) => semester.status !== 'Hoàn thành')
      : [];

    return (
    <ScrollView contentContainerStyle={styles.bodyPadding} keyboardShouldPersistTaps="handled">
      <TouchableOpacity style={styles.backLinkRow} onPress={isDraft ? closeImportDraft : () => setCurrentScreen(6)}>
        <Ionicons name="arrow-back" size={16} color={COLORS.purple} />
        <Text style={[styles.backLinkText, styles.backLinkPurple]}>Quay lại</Text>
      </TouchableOpacity>

      <View style={styles.rowBetween}>
        <Text style={styles.screenTitle}>Sửa Học phần & Sửa điểm</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Tên môn học *</Text>
        <TextInput style={styles.input} value={editCourseName} onChangeText={setEditCourseName} />

        <View style={[styles.rowGap, !useNativeSemesterPicker && isDraft && showDraftSemesters && { zIndex: 50 }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Số tín chỉ (1–20)</Text>
            <TextInput
              style={[styles.input, credits === null && (!isDraft || !!editCourseCredits.trim()) && { borderColor: COLORS.danger }]}
              keyboardType="numeric"
              value={editCourseCredits}
              onChangeText={setEditCourseCredits}
            />
            {credits === null && (!isDraft || !!editCourseCredits.trim()) && (
              <Text style={{ color: COLORS.danger, fontSize: 11 }}>Số tín chỉ phải là số nguyên từ 1 đến 20.</Text>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Học kỳ</Text>
            {isDraft ? (
              <View style={{ position: 'relative', marginBottom: 10 }}>
                <View style={[
                  styles.input,
                  { flexDirection: 'row', alignItems: 'stretch', paddingHorizontal: 0, paddingVertical: 0, marginBottom: 0 },
                  draftSemesterLockError && { borderColor: COLORS.danger },
                ]}>
                  <TextInput
                    accessibilityLabel="Học kỳ"
                    style={{ flex: 1, minWidth: 0, fontSize: 13, paddingLeft: 10, paddingVertical: 8 }}
                    value={draftSemester}
                    onFocus={() => setShowDraftSemesters(false)}
                    onChangeText={setDraftSemester}
                    placeholder="VD HK2 (2025–2026)"
                  />
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Chọn học kỳ đã có"
                    accessibilityState={{ expanded: showDraftSemesters }}
                    style={{ paddingHorizontal: 10, justifyContent: 'center' }}
                    onPress={() => setShowDraftSemesters((current) => !current)}
                  >
                    <Ionicons name={showDraftSemesters ? 'chevron-up' : 'chevron-down'} size={15} color={COLORS.purple} />
                  </TouchableOpacity>
                </View>
                {!useNativeSemesterPicker && showDraftSemesters && (
                  <ScrollView
                    style={[styles.semesterDropdownMenu, { maxHeight: 180 }]}
                    nestedScrollEnabled
                    keyboardShouldPersistTaps="handled"
                  >
                    {selectableSemesters.length ? selectableSemesters.map((semester) => (
                      <TouchableOpacity
                        key={semester.id}
                        accessibilityRole="button"
                        style={styles.semesterDropdownOption}
                        onPress={() => {
                          setDraftSemester(semester.name);
                          setShowDraftSemesters(false);
                        }}
                      >
                        <Text style={styles.semesterDropdownOptionText}>{semester.name}</Text>
                      </TouchableOpacity>
                    )) : (
                      <Text style={[styles.itemSub, { padding: 10 }]}>Chưa có học kỳ mở. Bạn có thể nhập kỳ mới ở trên.</Text>
                    )}
                  </ScrollView>
                )}
              </View>
            ) : (
              <View style={styles.semesterSelectButton}>
                <Text style={[styles.semesterSelectText, { color: COLORS.textMuted }]}>{editingCourse.semester}</Text>
              </View>
            )}
            {isDraft && !!draftSemesterLockError && (
              <Text accessibilityLiveRegion="polite" style={{ color: COLORS.danger, fontSize: 11, marginBottom: 8 }}>
                {draftSemesterLockError}
              </Text>
            )}
          </View>
        </View>

        <View style={[styles.rowBetween, styles.responsiveRow, { marginBottom: 6 }]}>
          <Text style={[styles.label, { marginBottom: 0 }]}>Tỷ lệ trọng số (%)</Text>
          <Text style={{ fontSize: 11, fontWeight: '600', color: editWeightTotal === 100 ? COLORS.green : COLORS.danger }}>
            {editWeightTotal === null ? 'Trọng số không hợp lệ' : `Tổng = ${editWeightTotal}%`} {editWeightTotal === 100 ? <Ionicons name="checkmark-circle" size={12} color={COLORS.green} /> : <Ionicons name="close-circle" size={12} color={COLORS.danger} />}
          </Text>
        </View>
        <View style={styles.rowGap}>
          {[
            { key: 'cc', label: 'Chuyên cần' },
            { key: 'gk', label: 'Giữa kỳ' },
            { key: 'ck', label: 'Cuối kỳ' },
          ].map((item) => (
            <View key={item.key} style={styles.weightBox}>
              <Text style={[styles.gradeLabel, { fontSize: 11 }]}>{item.label}</Text>
              <View style={styles.weightValueRow}>
                <TextInput
                  style={styles.weightInput}
                  keyboardType="decimal-pad"
                  value={editCourseWeights[item.key]}
                  onChangeText={(value) =>
                    setEditCourseWeights((current) => ({ ...current, [item.key]: value }))
                  }
                />
                <Text style={styles.weightVal}>%</Text>
              </View>
            </View>
          ))}
        </View>

        <Text style={[styles.label, { marginTop: 12 }]}>Nhập điểm thành phần (Thang 0.0 – 10.0)</Text>
        <View style={styles.rowGap}>
          {[
            { key: 'cc', label: 'Chuyên cần' },
            { key: 'gk', label: 'Giữa kỳ' },
            { key: 'ck', label: 'Cuối kỳ' },
          ].map((item) => {
            const isDisabled = !isDraft && (parseDecimalValue(editCourseWeights[item.key]) ?? 0) === 0;
            const hasInvalidValue = !isDisabled && isGradeValueInvalid(editCourseGrades[item.key]);
            return (
              <View key={item.key} style={{ flex: 1 }}>
                <Text style={styles.gradeLabel}>{item.label}</Text>
                <TextInput
                  style={[
                    styles.input,
                    isDisabled && {
                      backgroundColor: '#F1F5F9',
                      borderColor: COLORS.border,
                      color: COLORS.textMuted,
                    },
                    hasInvalidValue && { borderColor: COLORS.danger, borderWidth: 1.5, color: COLORS.danger },
                  ]}
                  editable={!isDisabled}
                  keyboardType="decimal-pad"
                  placeholder={isDisabled ? '--' : 'Chưa nhập'}
                  value={isDisabled ? '' : editCourseGrades[item.key]}
                  onChangeText={(value) =>
                    setEditCourseGrades((current) => ({ ...current, [item.key]: value }))
                  }
                />
                {hasInvalidValue && (
                  <Text style={{ color: COLORS.danger, fontSize: 10, marginTop: -7, marginBottom: 8 }}>
                    Điểm phải từ 0 đến 10
                  </Text>
                )}
              </View>
            );
          })}
        </View>

        <View style={[styles.rowBetween, styles.responsiveRow, { backgroundColor: resultBg, padding: 12, borderRadius: 12, marginVertical: 10 }]}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: resultColor }}>
            {liveLetter === null
              ? 'Chưa đủ điểm để tính tổng'
              : isFailed
              ? 'Trượt (<4.0) • Không tính TC:'
              : !credits ? 'Đạt (>=4.0):' : `Đạt (>=4.0) • +${credits} TC:`}
          </Text>
          <Text style={{ fontSize: 13, fontWeight: '600', color: resultColor }}>
            {liveLetter === null ? '--' : (
              <>
                {liveTotal.toFixed(2)} <Ionicons name="arrow-forward" size={12} color={resultColor} /> Điểm {liveLetter.text}
              </>
            )}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: COLORS.purple }, !canSaveCourse && { opacity: 0.45 }]}
          disabled={!canSaveCourse}
          onPress={isDraft ? () => saveImportDraft({
            name: editCourseName,
            semester: draftSemester,
            credits: editCourseCredits,
            weights: editCourseWeights,
            grades: editCourseGrades,
          }) : saveEditCourse}
        >
          <Text style={styles.primaryBtnText}>Lưu thông tin & Cập nhật Điểm</Text>
        </TouchableOpacity>
        {isDraft && importDraftError ? (
          <Text style={[styles.importGradesMessage, styles.importGradesMessageError]}>{importDraftError}</Text>
        ) : null}
        {!validWeights && !isMissingDraftWeights && (
          <Text style={{ fontSize: 11, color: COLORS.danger, textAlign: 'center', marginTop: 6 }}>
            Mỗi trọng số phải từ 0 đến 100% và tổng phải bằng 100%.
          </Text>
        )}
        {hasInvalidGrade && (
          <Text style={{ fontSize: 11, color: COLORS.danger, textAlign: 'center', marginTop: 6 }}>
            Vui lòng sửa điểm không hợp lệ trước khi lưu
          </Text>
        )}
        <TouchableOpacity
          accessibilityRole="button"
          disabled={isDraft && isGradeImportBusy}
          style={styles.deleteCourseButton}
          onPress={() => setIsDeleteCourseDialogVisible(true)}
        >
          <Ionicons name="trash" size={14} color={COLORS.danger} />
          <Text style={styles.deleteCourseButtonText}>Xóa học phần này</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={isDeleteCourseDialogVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsDeleteCourseDialogVisible(false)}
      >
        <View style={styles.deleteDialogBackdrop}>
          <View style={styles.deleteDialog}>
            <Text style={styles.deleteDialogTitle}>Xóa học phần?</Text>
            <Text style={styles.deleteDialogMessage}>
              {isDraft
                ? 'Học phần này và điểm đã nhập sẽ bị xóa khỏi thiết bị.'
                : `Bạn có chắc muốn xóa “${editingCourse?.name}”? Điểm và các lịch nhắc thi của học phần này sẽ bị xóa vĩnh viễn.`}
            </Text>
            <View style={styles.deleteDialogActions}>
              <TouchableOpacity
                style={styles.deleteCancelButton}
                onPress={() => setIsDeleteCourseDialogVisible(false)}
              >
                <Text style={styles.deleteCancelButtonText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteConfirmButton}
                disabled={isDraft && isGradeImportBusy}
                onPress={isDraft ? discardImportDraft : deleteEditingCourse}
              >
                <Text style={styles.deleteConfirmButtonText}>Xóa học phần</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
    );
  };

  // ==========================================================================
  // MÀN HÌNH 9: DỰ BÁO ĐIỂM MỤC TIÊU WHAT-IF (THÀNH VIÊN 2 - MÀU TÍM)
  // ==========================================================================
  const renderScreen9Calculator = () => {
    const activeCourse = whatIfCourses[selectedWhatIfIndex] || whatIfCourses[0];
    if (!activeCourse) {
      return (
        <ScrollView contentContainerStyle={styles.bodyPadding}>
          <Text style={styles.screenTitle}>Dự báo Điểm (What-if)</Text>
          <View style={styles.card}>
            <Text style={styles.itemSub}>
              Các học kỳ còn mở chưa có học phần đang chờ điểm để dự báo.
            </Text>
          </View>
        </ScrollView>
      );
    }

    const targetOption =
      TARGET_GRADE_OPTIONS.find((option) => option.key === selectedTargetGrade) || TARGET_GRADE_OPTIONS[0];
    const forecast = whatIfForecast;
    const missingComponent = forecast.missingComponent;
    const resultTitle = missingComponent
      ? `${FORECAST_SCORE_LABELS[missingComponent.field]} (${missingComponent.weight}%) tối thiểu cần đạt:`
      : 'Chưa đủ điểm để dự báo';
    const requiredScoreNumber = forecast.requiredScore;
    const hasPrediction = requiredScoreNumber !== null;
    const isFeasible = forecast.isFeasible;
    const requiredScore = hasPrediction
      ? `${Math.max(0, requiredScoreNumber).toFixed(2)} điểm`
      : '--';
    const feasibilityMessage = !hasPrediction
      ? `Đang thiếu ${forecast.missingComponents.map(({ field }) => field.toUpperCase()).join(', ')}. Nhập thêm điểm để chỉ còn một cột cần dự báo.`
      : !isFeasible
        ? 'Không khả thi (Cần trên 10.0 điểm)'
        : forecast.isAlreadyEnough
          ? 'Khả thi (Đã đủ điểm để đạt mục tiêu)'
          : 'Khả thi (Nằm trong khoảng 0.0 – 10.0)';
    const projectedDelta = Number(projectedGpa.toFixed(2)) - Number(overallStats.gpa.toFixed(2));

    return (
      <ScrollView contentContainerStyle={styles.bodyPadding}>
        <View style={[styles.rowBetween, styles.responsiveRow, { marginBottom: 12 }]}>
          <Text style={[styles.screenTitle, styles.shrinkText, { marginBottom: 0 }]}>Dự báo Điểm (What-if)</Text>
          <View style={styles.badgePurple}><Text style={styles.badgePurpleText}>Tính ngược điểm</Text></View>
        </View>

        <View style={[styles.card, (isWhatIfDropdownOpen || isTargetGradeDropdownOpen) && styles.openDropdownCard]}>
          <Text style={styles.label}>1. Chọn học phần đang chờ điểm</Text>

          {/* Ô chọn môn thiết kế gọn 1 hộp duy nhất có nút mũi tên bên phải */}
          <TouchableOpacity
            ref={whatIfSelectorRef}
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              backgroundColor: COLORS.purpleLight,
              borderWidth: 1,
              borderColor: COLORS.purple,
              padding: 12,
              borderRadius: 12,
              marginBottom: 12,
            }}
            accessibilityRole="button"
            accessibilityLabel="Chọn môn học What-if"
            accessibilityState={{ expanded: isWhatIfDropdownOpen }}
            onPress={() => {
              whatIfSelectorRef.current?.measureInWindow((x, y, width, height) => {
                if (width <= 0 || height <= 0) return;
                setWhatIfMenuAnchor({ x, y, width, height });
                setIsTargetGradeDropdownOpen(false);
                setIsWhatIfDropdownOpen(true);
              });
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>{activeCourse.name}</Text>
              <Text style={{ fontSize: 11, color: COLORS.purple, marginTop: 2 }}>{activeCourse.detail}</Text>
            </View>
            <Text style={{ fontSize: 14, fontWeight: '600', color: COLORS.purple, marginLeft: 8 }}>
              {isWhatIfDropdownOpen ? <Ionicons name="chevron-up" size={14} color={COLORS.purple} /> : <Ionicons name="chevron-down" size={14} color={COLORS.purple} />}
            </Text>
          </TouchableOpacity>

          {isWhatIfDropdownOpen && whatIfMenuAnchor && (
            <Modal
              transparent
              visible
              animationType="none"
              onRequestClose={() => setIsWhatIfDropdownOpen(false)}
            >
              <View style={{ flex: 1 }}>
                <TouchableOpacity
                  accessible={false}
                  activeOpacity={1}
                  style={StyleSheet.absoluteFillObject}
                  onPress={() => setIsWhatIfDropdownOpen(false)}
                />
                  <ScrollView
                    style={{
                      position: 'absolute',
                      left: whatIfMenuAnchor.x,
                      width: whatIfMenuAnchor.width,
                      top: Math.max(0, Math.min(
                        whatIfMenuAnchor.y + whatIfMenuAnchor.height + 5,
                        windowHeight - 248
                      )),
                      maxHeight: 240,
                      borderWidth: 1,
                      borderColor: COLORS.border,
                      borderRadius: 10,
                      backgroundColor: COLORS.white,
                      overflow: 'hidden',
                    }}
                  >
                    {whatIfCourses.map((course, idx) => {
                      const isSelected = idx === selectedWhatIfIndex;
                      return (
                        <TouchableOpacity
                          key={course.id}
                          style={{
                            paddingHorizontal: 12,
                            paddingVertical: 10,
                            backgroundColor: isSelected ? COLORS.purpleLight : COLORS.white,
                            borderBottomWidth: idx < whatIfCourses.length - 1 ? 1 : 0,
                            borderBottomColor: COLORS.border,
                          }}
                          onPress={() => {
                            setSelectedWhatIfIndex(idx);
                            setIsWhatIfDropdownOpen(false);
                          }}
                        >
                          <Text style={{ fontSize: 13, fontWeight: '600', color: isSelected ? COLORS.purple : COLORS.textDark }}>
                            {isSelected ? <Ionicons name="checkmark" size={13} color={COLORS.purple} /> : null} {course.name}
                          </Text>
                          <Text style={{ fontSize: 11, color: COLORS.textMuted, marginTop: 2 }}>{course.detail}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
              </View>
            </Modal>
          )}

          <Text style={styles.label}>2. Chọn mức điểm tổng kết mong muốn</Text>
          <View style={styles.targetGradeWrap}>
            <TouchableOpacity
              style={styles.targetGradeSelect}
              accessibilityRole="button"
              accessibilityLabel="Chọn mức điểm tổng kết mong muốn"
              onPress={() => setIsTargetGradeDropdownOpen(!isTargetGradeDropdownOpen)}
            >
              <Text style={styles.targetGradeSelectText}>{targetOption.label}</Text>
              <Ionicons
                name={isTargetGradeDropdownOpen ? 'chevron-up' : 'chevron-down'}
                size={15}
                color={COLORS.purple}
              />
            </TouchableOpacity>
            {isTargetGradeDropdownOpen && (
              <View style={styles.targetGradeMenu}>
                {TARGET_GRADE_OPTIONS.map((option, idx) => {
                  const isSelected = option.key === selectedTargetGrade;
                  return (
                    <TouchableOpacity
                      key={option.key}
                      style={[
                        styles.targetGradeOption,
                        idx < TARGET_GRADE_OPTIONS.length - 1 && styles.targetGradeOptionDivider,
                        isSelected && styles.targetGradeOptionSelected,
                      ]}
                      onPress={() => {
                        setSelectedTargetGrade(option.key);
                        setIsTargetGradeDropdownOpen(false);
                      }}
                    >
                      <Text style={[
                        styles.targetGradeOptionText,
                        isSelected && styles.targetGradeOptionTextSelected,
                      ]}>
                        {isSelected ? <Ionicons name="checkmark" size={13} color={COLORS.purple} /> : null} {option.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          <View style={styles.resultBox}>
            <Text style={{ fontSize: 12, color: COLORS.purple, fontWeight: '600' }}>{resultTitle}</Text>
            <Text style={{ fontSize: 28, fontWeight: '600', color: isFeasible ? COLORS.purple : COLORS.danger, marginVertical: 4 }}>{requiredScore}</Text>
            <Text style={{ fontSize: 11, fontWeight: '600', color: isFeasible ? COLORS.green : COLORS.danger }}>
              <Ionicons name={isFeasible ? 'checkmark-circle' : 'close-circle'} size={11} color={isFeasible ? COLORS.green : COLORS.danger} />{' '}
              {feasibilityMessage}
            </Text>
          </View>

          <View style={[styles.rowBetween, styles.responsiveRow, compactNativeLayout && { flexDirection: 'column', alignItems: 'flex-start' }, { backgroundColor: COLORS.bg, padding: 12, borderRadius: 12, marginTop: 10 }]}>
            <Text style={[styles.shrinkText, { fontSize: 12, color: COLORS.textMuted }]}>Dự phóng GPA nếu đạt mục tiêu:</Text>
            <Text style={{ fontSize: 13, fontWeight: '600', color: projectedDelta >= 0 ? COLORS.green : COLORS.danger }}>
              {hasOverallGpa ? overallGpaText : '--'} <Ionicons name="arrow-forward" size={12} color={projectedDelta >= 0 ? COLORS.green : COLORS.danger} /> {projectedGpa.toFixed(2)}
              {hasOverallGpa ? ` (${projectedDelta >= 0 ? '+' : ''}${projectedDelta.toFixed(2)})` : ''}
            </Text>
          </View>
        </View>
      </ScrollView>
    );
  };

  // ==========================================================================
  // MÀN HÌNH 10: NHẮC THI (THÀNH VIÊN 3 - MÀU XANH LÁ). Hồ sơ cá nhân đã chuyển sang modal ở trang Tổng quan.
  // ==========================================================================
  const renderScreen10Reminders = () => (
    <ScrollView contentContainerStyle={styles.notificationScreenPage}>
      <View style={[styles.card, { borderColor: COLORS.green, borderWidth: 1.5, marginTop: 8 }]}> 
        <Text style={[styles.cardHeader, { color: COLORS.green, marginBottom: 12 }]}> 
          <Ionicons name="notifications-outline" size={14} color={COLORS.green} /> Hẹn giờ nhắc lịch thi
        </Text>

        {!!notificationNotice && (
          <View style={{ marginBottom: 12 }}>
            <Text style={styles.itemSub}>{notificationNotice}</Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => requestSystemNotifications?.(true)}
              style={{ paddingVertical: 8 }}
            >
              <Text style={[styles.backLinkText, styles.backLinkGreen]}>Bật thông báo Android</Text>
            </TouchableOpacity>
          </View>
        )}

        {activeReminders.map((reminder) => (
          <View
            key={reminder.id}
            style={[styles.rowBetween, compactNativeLayout && { flexDirection: 'column', alignItems: 'stretch', gap: 4 }, { backgroundColor: COLORS.bg, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 10, marginBottom: 8, borderWidth: 1, borderColor: COLORS.border }]}
          >
            <View style={compactNativeLayout ? null : { flex: 1, paddingRight: 8 }}>
              <Text style={{ fontSize: 12, fontWeight: '500', color: COLORS.textDark }}>
                <Ionicons name="calendar-outline" size={12} color={COLORS.textDark} /> {getReminderTypeLabel(reminder.type)}: {reminder.courseName}
              </Text>
              <Text style={{ fontSize: 10, color: COLORS.textMuted, marginTop: 2 }}>
                {reminder.room} • Báo thức: {reminder.alarmDate && reminder.alarmTime
                  ? `${reminder.alarmDate} ${reminder.alarmTime}`
                  : getReminderAdvanceLabel(reminder.advance)}
              </Text>
            </View>
            <View style={compactNativeLayout ? [styles.rowBetween, styles.responsiveRow] : { alignItems: 'flex-end' }}>
              <Text style={{ fontSize: 11, fontWeight: '600', color: COLORS.green }}>{reminder.date} • {reminder.time}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Sửa báo thức ${reminder.courseName} ${getReminderTypeLabel(reminder.type)}`}
                onPress={() => openReminderEdit(reminder)}
                style={{ paddingVertical: 8 }}
              >
                <Text style={[styles.backLinkText, styles.backLinkGreen, { fontSize: 12 }]}>Sửa</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
        {activeReminders.length === 0 && (
          <Text style={[styles.itemSub, { textAlign: 'center', marginBottom: 12 }]}>
            Chưa có lịch thi nào đang cần nhắc.
          </Text>
        )}

        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: COLORS.green }]}
          onPress={() => {
            setIsReminderCourseOpen(false);
            setReminderFormError('');
            setCurrentScreen(11);
          }}
        >
          <Text style={styles.primaryBtnText}>+ Thêm lịch nhắc thi mới</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderScreen11AddExamReminder = () => {
    const renderBackLink = () => (
      <TouchableOpacity style={styles.backLinkRow} onPress={() => setCurrentScreen(10)}>
        <Ionicons name="arrow-back" size={16} color={COLORS.green} />
        <Text style={[styles.backLinkText, styles.backLinkGreen]}>Quay lại</Text>
      </TouchableOpacity>
    );

    if (reminderCourseOptions.length === 0) {
      return (
        <ScrollView contentContainerStyle={styles.reminderScreenContent}>
          {renderBackLink()}
          <Text style={styles.screenTitle}>Thêm Lịch Nhắc Thi Mới</Text>
          <View style={styles.card}>
            <Text style={styles.itemSub}>
              Các học kỳ còn mở chưa có phần thi nào có thể đặt thêm lịch nhắc.
            </Text>
          </View>
        </ScrollView>
      );
    }

    const selectedOption =
      reminderCourseOptions.find((option) => option.course.id === newReminder.courseId) ||
      reminderCourseOptions[0];
    const selectedCourse = selectedOption.course;
    const selectedCourseSemester =
      semesters.find((sem) => sem.id === selectedCourse.sem)?.name || selectedCourse.semester;
    const pendingGradeLabel = getReminderTypeSummary(selectedOption.pendingTypes);

    return (
      <ScrollView contentContainerStyle={styles.reminderScreenContent}>
        {renderBackLink()}

        <View style={styles.rowBetween}>
          <Text style={styles.screenTitle}>Thêm Lịch Nhắc Thi Mới</Text>
        </View>

        <View style={[
          styles.card,
          styles.reminderFormCard,
          { borderColor: COLORS.green, borderWidth: 1.5 },
          isReminderCourseOpen && styles.openDropdownCard,
        ]}>
          <Text style={styles.label}>1. Chọn học phần cần nhắc thi *</Text>

          <TouchableOpacity
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              backgroundColor: COLORS.greenLight,
              borderWidth: 1,
              borderColor: COLORS.green,
              padding: 12,
              borderRadius: 10,
              marginBottom: 12,
            }}
            accessibilityRole="button"
            accessibilityLabel="Chọn học phần nhắc thi"
            onPress={() => setIsReminderCourseOpen(!isReminderCourseOpen)}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>{selectedCourse.name} ({selectedCourse.credits} TC)</Text>
              <Text style={{ fontSize: 11, color: COLORS.green, marginTop: 2 }}>{selectedCourseSemester}</Text>
              <Text style={{ fontSize: 10.5, color: COLORS.textMuted, marginTop: 2 }}>
                Chưa có điểm thi: {pendingGradeLabel}
              </Text>
            </View>
            <Text style={{ fontSize: 14, fontWeight: '600', color: COLORS.green, marginLeft: 8 }}>
              {isReminderCourseOpen ? <Ionicons name="chevron-up" size={14} color={COLORS.green} /> : <Ionicons name="chevron-down" size={14} color={COLORS.green} />}
            </Text>
          </TouchableOpacity>

          {isReminderCourseOpen && (
            <View
              style={{
                position: 'absolute',
                top: 90,
                left: 14,
                right: 14,
                zIndex: 30,
                elevation: 30,
                borderWidth: 1,
                borderColor: COLORS.border,
                borderRadius: 10,
                backgroundColor: COLORS.white,
                overflow: 'hidden',
              }}
            >
              {reminderCourseOptions.map((option, idx) => {
                const course = option.course;
                const isSelected = selectedCourse.id === course.id;
                const optionPendingGradeLabel = getReminderTypeSummary(option.pendingTypes);
                return (
                  <TouchableOpacity
                    key={course.id}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      backgroundColor: isSelected ? COLORS.greenLight : COLORS.white,
                      borderBottomWidth: idx < reminderCourseOptions.length - 1 ? 1 : 0,
                      borderBottomColor: COLORS.border,
                    }}
                    onPress={() => {
                      setNewReminder((current) => ({
                        ...current,
                        courseId: course.id,
                        type: current.courseId === course.id && option.allowedTypes.includes(current.type)
                          ? current.type
                          : option.allowedTypes[0],
                      }));
                      setReminderFormError('');
                      setIsReminderCourseOpen(false);
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '600', color: isSelected ? COLORS.green : COLORS.textDark }}>
                      {isSelected ? <Ionicons name="checkmark" size={13} color={COLORS.green} /> : null} {course.name} ({course.credits} TC)
                    </Text>
                    <Text style={{ fontSize: 11, color: COLORS.textMuted, marginTop: 2 }}>
                      {course.semester} • Chưa có điểm thi: {optionPendingGradeLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          <Text style={styles.label}>2. Loại lịch nhắc</Text>
          <View style={[styles.rowGap, { marginBottom: 12 }]}>
            {REMINDER_TYPES.map((type) => {
              const isAllowed = selectedOption.allowedTypes.includes(type.key);
              const isActive = isAllowed && newReminder.type === type.key;
              return (
                <TouchableOpacity
                  key={type.key}
                  disabled={!isAllowed}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !isAllowed }}
                  accessibilityLabel={`${type.label}${isAllowed ? '' : ' (không khả dụng)'}`}
                  style={isActive ? [styles.chipActive, { backgroundColor: COLORS.green }] : styles.chipGray}
                  onPress={() => {
                    if (!isAllowed) return;
                    setNewReminder((current) => ({ ...current, type: type.key }));
                    setReminderFormError('');
                  }}
                >
                  <Text style={isActive ? styles.chipActiveText : styles.chipGrayText}>
                    {type.label}
                  </Text>
                  {!isAllowed && (
                    <Text style={{ fontSize: 10, color: COLORS.textMuted, marginTop: 2 }}>
                      {selectedOption.unavailableReasons[type.key]}
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.rowGap}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>3. Ngày thi *</Text>
              <ReminderDatePicker
                label="ngày thi"
                value={newReminder.date}
                onChange={(value) => setNewReminder((current) => ({ ...current, date: value }))}
                disabled={isSavingReminder}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>4. Giờ thi *</Text>
              <TextInput
                style={styles.input}
                value={newReminder.time}
                onChangeText={(value) => setNewReminder((current) => ({ ...current, time: value }))}
                placeholder="HH:MM"
              />
            </View>
          </View>

          <Text style={styles.label}>5. Phòng thi *</Text>
          <TextInput
            style={styles.input}
            value={newReminder.room}
            onChangeText={(value) => setNewReminder((current) => ({ ...current, room: value }))}
            placeholder="Phòng thi"
          />

          <Text style={styles.label}>6. Ghi chú (Không bắt buộc)</Text>
          <TextInput
            style={styles.input}
            placeholder="VD: Mang thẻ sinh viên..."
            value={newReminder.note}
            onChangeText={(value) => setNewReminder((current) => ({ ...current, note: value }))}
          />

          <Text style={styles.label}>7. Báo thức trước giờ thi (Expo Notify)</Text>
          <Text style={{ fontSize: 11, color: COLORS.textMuted, marginBottom: 8 }}>
            Tự chọn ngày và giờ bạn muốn được báo thức trước khi ca thi bắt đầu.
          </Text>
          <View style={styles.rowGap}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Ngày báo thức *</Text>
              <ReminderDatePicker
                label="ngày báo thức"
                value={newReminder.alarmDate}
                onChange={(value) => setNewReminder((current) => ({ ...current, alarmDate: value }))}
                disabled={isSavingReminder}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Giờ báo thức *</Text>
              <TextInput
                style={styles.input}
                value={newReminder.alarmTime}
                onChangeText={(value) => setNewReminder((current) => ({ ...current, alarmTime: value }))}
                placeholder="HH:MM"
              />
            </View>
          </View>

          {!!reminderFormError && (
            <Text style={{ fontSize: 11, fontWeight: '600', color: COLORS.danger, textAlign: 'center', marginTop: 10 }}>
              {reminderFormError}
            </Text>
          )}

          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: COLORS.green, marginTop: 14 }]}
            disabled={isSavingReminder}
            onPress={saveNewReminder}
          >
            <Text style={styles.primaryBtnText}>
              <Ionicons name="notifications-outline" size={13} color={COLORS.white} /> {isSavingReminder ? 'Đang lưu...' : 'Lưu & Bật Hẹn Giờ Nhắc Thi'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  };

  // ==========================================================================
  // MÀN HÌNH 12: QUÊN MẬT KHẨU / ĐẶT LẠI MẬT KHẨU (THÀNH VIÊN 3 - MÀU XANH LÁ)
  // ==========================================================================
  const renderScreen12ForgotPassword = () => (
    <ScrollView contentContainerStyle={styles.authScroll}>
      <View style={[styles.logoBox, { backgroundColor: COLORS.greenLight, borderWidth: 1.5, borderColor: COLORS.green }]}>
        <Ionicons name="lock-closed" size={28} color={COLORS.green} />
      </View>
      <Text style={styles.authTitle}>Quên Mật Khẩu</Text>
      <Text style={styles.authSub}>Firebase sẽ gửi đường dẫn đặt lại mật khẩu qua email</Text>

      <View style={[styles.card, { borderColor: COLORS.green, borderWidth: 1.5 }]}>
        <Text style={styles.label}>Email sinh viên đã đăng ký *</Text>
        <TextInput
          style={styles.input}
          value={resetEmail}
          onChangeText={setResetEmail}
          placeholder="email@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        {!!authError && (
          <Text style={{ color: COLORS.danger, fontSize: 12, fontWeight: '600', marginBottom: 8 }}>
            {authError}
          </Text>
        )}
        {!!authNotice && (
          <Text style={{ color: COLORS.green, fontSize: 12, fontWeight: '600', marginBottom: 8 }}>
            {authNotice}
          </Text>
        )}

        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: COLORS.green, marginTop: 10, opacity: isAuthBusy ? 0.6 : 1 }]}
          onPress={handlePasswordReset}
          disabled={isAuthBusy}
        >
          <Text style={styles.primaryBtnText}>{isAuthBusy ? 'Đang gửi...' : 'Gửi email đặt lại mật khẩu'}</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.cardCenter} onPress={() => setCurrentScreen(1)}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
          <Ionicons name="arrow-back" size={16} color={COLORS.green} />
          <Text style={[styles.backLinkText, styles.backLinkGreen]}>Quay lại Đăng nhập</Text>
        </View>
      </TouchableOpacity>
    </ScrollView>
  );

  // ==========================================================================
  // MÀN HÌNH 13 (PHỤ): CHI TIẾT THÔNG BÁO NHẮC THI (THÀNH VIÊN 3 - XANH LÁ)
  // Mở từ thông báo đẩy của hệ điều hành; nút Quay lại trở về Màn 10 - Nhắc thi.
  // ==========================================================================
  const renderScreen13NotificationDetail = () => {
    const reminder = activeReminders.find((item) => item.id === selectedReminderId);
    if (!reminder) {
      return (
        <ScrollView contentContainerStyle={styles.bodyPadding}>
          <Text style={styles.screenTitle}>Không có lịch thi</Text>
          <TouchableOpacity style={styles.backLinkRow} onPress={() => setCurrentScreen(10)}>
            <Ionicons name="arrow-back" size={16} color={COLORS.green} />
            <Text style={[styles.backLinkText, styles.backLinkGreen]}>Quay lại</Text>
          </TouchableOpacity>
        </ScrollView>
      );
    }
    const detailCourse = subjects.find((item) => item.id === reminder.courseId);
    const gradeField = REMINDER_GRADE_FIELDS[reminder.type];
    const gradeWeight = parseDecimalValue(detailCourse?.weights?.[gradeField]);
    const alarmLabel = reminder.alarmDate && reminder.alarmTime
      ? `${reminder.alarmDate} • ${reminder.alarmTime}`
      : getReminderAdvanceLabel(reminder.advance);
    const examPeriod = getExamPeriodLabel(reminder.time);

    return (
      <ScrollView contentContainerStyle={styles.reminderDetailScreen}>
        <Text style={styles.detailTitle}>Thông báo Nhắc Giờ Thi</Text>

        <View style={styles.detailCard}>
          <View style={styles.bellWrap}>
            <Text style={styles.bellEmoji}>🔔</Text>
          </View>

          <View style={styles.countdownPill}>
            <ExamCountdownText
              style={styles.countdownText}
              date={reminder.date}
              time={reminder.time}
              prefix="⏰ "
            />
          </View>

          <Text style={styles.examName}>{reminder.courseName} ({reminder.credits} TC)</Text>
          <Text style={styles.examMeta}>
            {reminder.semesterLabel}{gradeWeight === null ? '' : ` • Trọng số ${gradeField.toUpperCase()}: ${gradeWeight}%`}
          </Text>

          <View style={styles.infoBox}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Loại lịch nhắc:</Text>
              <Text style={styles.infoValueGreen}>{getReminderTypeLabel(reminder.type)}</Text>
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Ngày &amp; Giờ thi:</Text>
              <Text style={styles.infoValueStrong}>
                {reminder.date} • {reminder.time}{examPeriod ? ` ${examPeriod}` : ''}
              </Text>
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Báo thức:</Text>
              <Text style={styles.infoValueAmber}>{alarmLabel}</Text>
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Phòng thi:</Text>
              <Text style={[styles.infoValueBlue, styles.shrinkText, { textAlign: 'right' }]}>{reminder.room}</Text>
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Ghi chú dặn dò:</Text>
              <Text style={[styles.infoValueAmber, styles.shrinkText, { textAlign: 'right' }]}>{reminder.note || 'Không có'}</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.mainActionBtn} onPress={acknowledgeReminder} disabled={isSavingReminder}>
            <Text style={styles.mainActionText}>{isSavingReminder ? 'Đang lưu...' : '✓ Đã nhận thông báo & Sẵn sàng thi'}</Text>
          </TouchableOpacity>
          {systemEnabled && getReminderAlarmStatus(reminder) === 'due' && (
            <TouchableOpacity
              accessibilityRole="button"
              disabled={isSavingReminder}
              style={{ alignSelf: 'center', padding: 10 }}
              onPress={async () => {
                if (await snoozeReminder10m(reminder.id)) setCurrentScreen(10);
              }}
            >
              <Text style={[styles.backLinkText, styles.backLinkGreen]}>Báo lại 10 phút</Text>
            </TouchableOpacity>
          )}
          {!!shadeReminderError && (
            <Text style={{ color: COLORS.danger, marginTop: 8 }}>{shadeReminderError}</Text>
          )}
        </View>
      </ScrollView>
    );
  };

  const renderEditReminder = () => (
    <ScrollView contentContainerStyle={styles.notificationScreenPage} keyboardShouldPersistTaps="handled">
      <TouchableOpacity
        style={styles.backLinkRow}
        disabled={isSavingReminder}
        onPress={() => {
          setReminderEdit(null);
          setCurrentScreen(10);
        }}
      >
        <Ionicons name="arrow-back" size={16} color={COLORS.green} />
        <Text style={[styles.backLinkText, styles.backLinkGreen]}>Quay lại</Text>
      </TouchableOpacity>
      <Text style={styles.screenTitle}>Sửa Lịch Nhắc Thi</Text>
      {editingReminder ? (
        <View style={[styles.card, { borderColor: COLORS.green }]}>
          <Text style={styles.cardHeader}>{editingReminder.courseName}</Text>
          <Text style={styles.label}>Loại nhắc thi *</Text>
          <View style={styles.rowGap}>
            {['mid', 'final'].map((type) => {
              const selected = reminderEdit.type === type;
              const unavailable = !reminderEditAvailability.allowedTypes.includes(type);
              return (
                <View key={type} style={{ flex: 1, marginBottom: 10 }}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityState={{ selected, disabled: unavailable || isSavingReminder }}
                    disabled={unavailable || isSavingReminder}
                    style={[styles.input, { marginBottom: 2 }, selected && { borderColor: COLORS.green, backgroundColor: COLORS.greenLight }]}
                    onPress={() => setReminderEdit((current) => ({ ...current, type }))}
                  >
                    <Text style={{ color: unavailable ? COLORS.textMuted : COLORS.textDark }}>
                      {type === 'mid' ? 'Giữa kỳ' : 'Cuối kỳ'}
                    </Text>
                  </TouchableOpacity>
                  {unavailable && <Text style={styles.itemSub}>{reminderEditAvailability.unavailableReasons[type]}</Text>}
                </View>
              );
            })}
          </View>
          {[
            [['date', 'Ngày thi'], ['time', 'Giờ thi', 'HH:MM']],
            [['room', 'Phòng thi', 'VD A204']],
            [['alarmDate', 'Ngày báo thức'], ['alarmTime', 'Giờ báo thức', 'HH:MM']],
          ].map((fields) => (
            <View key={fields[0][0]} style={styles.rowGap}>
              {fields.map(([field, label, placeholder]) => (
                <View key={field} style={{ flex: 1 }}>
                  <Text style={styles.label}>{label} *</Text>
                  {field === 'date' || field === 'alarmDate' ? (
                    <ReminderDatePicker
                      label={label.toLowerCase()}
                      value={reminderEdit[field]}
                      onChange={(value) => setReminderEdit((current) => ({ ...current, [field]: value }))}
                      disabled={isSavingReminder}
                    />
                  ) : (
                    <TextInput
                      accessibilityLabel={label}
                      style={styles.input}
                      editable={!isSavingReminder}
                      value={reminderEdit[field]}
                      onChangeText={(value) => setReminderEdit((current) => ({ ...current, [field]: value }))}
                      placeholder={placeholder}
                    />
                  )}
                </View>
              ))}
            </View>
          ))}
          {!!reminderFormError && (
            <Text style={[styles.itemSub, { color: COLORS.danger }]}>{reminderFormError}</Text>
          )}
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: COLORS.green, marginTop: 14 }]}
            disabled={isSavingReminder}
            onPress={() => saveReminderEdit()}
          >
            <Text style={styles.primaryBtnText}>{isSavingReminder ? 'Đang xử lý...' : 'Cập nhật lịch'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteCourseButton}
            disabled={isSavingReminder}
            onPress={() => saveReminderEdit(true)}
          >
            <Text style={styles.deleteCourseButtonText}>Xóa báo thức</Text>
          </TouchableOpacity>
        </View>
      ) : <Text style={styles.itemSub}>Lịch nhắc thi này không còn khả dụng.</Text>}
    </ScrollView>
  );

  // Render màn hình tương ứng
  return (
    <SafeAreaView style={[styles.viewport, Platform.OS === 'web' && styles.webViewport]}>
      <View
        style={[styles.phoneFrame, Platform.OS === 'web' && styles.webPhoneFrame]}
        {...shadePanResponder.panHandlers}
      >
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />
        {showDesktopStatusBar && (
          <View style={styles.appStatusBar}>
            <LiveClock style={styles.appStatusTime} />
            <Text style={styles.appStatusNetwork}>5G • 100%</Text>
          </View>
        )}

        {!!operationError && (
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: COLORS.dangerLight,
            borderBottomWidth: 1,
            borderBottomColor: '#FECACA',
            paddingHorizontal: 14,
            paddingVertical: 9,
          }}>
            <Text style={{ flex: 1, color: COLORS.danger, fontSize: 12, fontWeight: '600', marginRight: 8 }}>
              {operationError}
            </Text>
            <TouchableOpacity onPress={() => setOperationError('')} accessibilityLabel="Đóng thông báo lỗi">
              <Ionicons name="close" size={16} color={COLORS.danger} />
            </TouchableOpacity>
          </View>
        )}

        {!isShadeOpen && hasDueAlarm && (
          <TouchableOpacity
            style={styles.shadePullTab}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Mở thanh thông báo"
            onPress={openReminderShade}
          >
            <View style={styles.shadePullHandle} />
          </TouchableOpacity>
        )}

      {currentScreen === 1 && renderScreen1Login()}
      {currentScreen === 2 && renderScreen2Register()}
      {currentScreen === 3 && renderScreen3Dashboard()}
      {currentScreen === 4 && renderScreen4SemesterManage()}
      {currentScreen === 5 && renderScreen5SemesterDetail()}
      {currentScreen === 6 && renderScreen6SubjectList()}
      {currentScreen === 6 && gradeImportPreview && (
        <GradeImportPreview
          preview={gradeImportPreview}
          busy={isGradeImportBusy}
          onClose={closeGradeImportPreview}
          onMap={mapGradeImportColumns}
        />
      )}
      {currentScreen === 7 && renderScreen7AddCourse()}
      {currentScreen === 8 && renderScreen8EditCourseAndGrade()}
      {currentScreen === 8 && useNativeSemesterPicker && editingImportDraft && showDraftSemesters &&
        renderNativeSemesterPicker(
          true, 'Chọn học kỳ đã có', () => setShowDraftSemesters(false),
          semesters.filter((semester) => semester.status !== 'Hoàn thành')
            .map(({ name }) => ({ id: name, name })),
          draftSemester, setDraftSemester
        )}
      {currentScreen === 9 && renderScreen9Calculator()}
      {currentScreen === 10 && renderScreen10Reminders()}
      {currentScreen === 11 && renderScreen11AddExamReminder()}
      {currentScreen === 12 && renderScreen12ForgotPassword()}
      {currentScreen === 13 && renderScreen13NotificationDetail()}
      {currentScreen === 14 && renderEditReminder()}

      {/* THANH BOTTOM TAB BAR CHỈ HIỆN Ở CÁC MÀN GỐC CỦA TAB (3, 6, 9, 10) */}
      {[3, 6, 9, 10].includes(currentScreen) && (
        <View style={styles.bottomTab}>
          <TouchableOpacity onPress={() => setCurrentScreen(3)} style={styles.tabItem}>
            <Ionicons
              name="stats-chart"
              size={18}
              color={currentScreen === 3 || currentScreen === 4 || currentScreen === 5 ? COLORS.blue : COLORS.textMuted}
              style={{ marginBottom: 2 }}
            />
            <Text style={[styles.tabText, (currentScreen === 3 || currentScreen === 4 || currentScreen === 5) && { color: COLORS.blue }]}>
              Tổng quan
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setCurrentScreen(6)} style={styles.tabItem}>
            <Ionicons
              name="book"
              size={18}
              color={currentScreen === 6 || currentScreen === 7 || currentScreen === 8 ? COLORS.purple : COLORS.textMuted}
              style={{ marginBottom: 2 }}
            />
            <Text style={[styles.tabText, (currentScreen === 6 || currentScreen === 7 || currentScreen === 8) && { color: COLORS.purple }]}>
              Môn học
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setCurrentScreen(9)} style={styles.tabItem}>
            <Ionicons
              name="trending-up"
              size={18}
              color={currentScreen === 9 ? COLORS.purple : COLORS.textMuted}
              style={{ marginBottom: 2 }}
            />
            <Text style={[styles.tabText, currentScreen === 9 && { color: COLORS.purple }]}>
              Dự báo
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setCurrentScreen(10)} style={styles.tabItem}>
            <Ionicons
              name="notifications"
              size={18}
              color={currentScreen === 10 ? COLORS.green : COLORS.textMuted}
              style={{ marginBottom: 2 }}
            />
            <Text style={[styles.tabText, currentScreen === 10 && { color: COLORS.green }]}>Nhắc thi</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* THANH THÔNG BÁO MÔ PHỎNG OS: bấm thông báo -> Màn 13 chi tiết */}
      <NotificationShade
        visible={isShadeOpen}
        showDesktopStatusBar={showDesktopStatusBar}
        reminder={shadeReminder}
        error={shadeReminderError}
        isSaving={isSavingReminder}
        onClose={closeShade}
        onOpen={() => {
          closeShade();
          if (shadeReminder) openReminderDetail(shadeReminder);
        }}
        onSnooze={async () => {
          if (await snoozeReminder10m(shadeReminder?.id)) closeShade();
        }}
      />
      <Modal
        visible={isRegisterConfirmationVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isAuthBusy) {
            setAuthError('');
            setIsRegisterConfirmationVisible(false);
          }
        }}
      >
        <View style={styles.deleteDialogBackdrop}>
          <View style={styles.deleteDialog}>
            <Text style={styles.deleteDialogTitle}>Kiểm tra lại email</Text>
            <Text style={styles.deleteDialogMessage}>
              Hãy kiểm tra email đăng ký có chính xác không. Nếu cần chỉnh sửa, hãy chọn Quay lại.
            </Text>
            <View style={styles.registerEmailPreview}>
              <Text style={styles.registerEmailText}>
                {registerEmail.trim()}
              </Text>
            </View>
            {!!authError && (
              <View style={styles.registerErrorNotice}>
                <Text style={styles.registerErrorText}>{authError}</Text>
              </View>
            )}
            <View style={styles.deleteDialogActions}>
              <TouchableOpacity
                style={styles.deleteCancelButton}
                onPress={() => {
                  if (isAuthBusy) return;
                  setAuthError('');
                  setIsRegisterConfirmationVisible(false);
                }}
                disabled={isAuthBusy}
              >
                <Text style={[styles.deleteCancelButtonText, styles.backLinkText]}>Quay lại</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.registerConfirmButton, isAuthBusy && { opacity: 0.6 }]}
                onPress={confirmRegister}
                disabled={isAuthBusy}
              >
                <Text style={styles.registerConfirmButtonText}>
                  {isAuthBusy ? 'Đang đăng ký...' : 'Đăng ký'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL HỒ SƠ CÁ NHÂN - mở từ avatar ở góc phải trang Tổng quan */}
      <Modal
        visible={isProfileModalOpen}
        transparent
        animationType="fade"
        onRequestClose={closeProfileModal}
      >
        <View style={styles.deleteDialogBackdrop}>
          <TouchableOpacity
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            activeOpacity={1}
            accessibilityRole="button"
            accessibilityLabel="Đóng hồ sơ khi bấm ra ngoài"
            onPress={closeProfileModal}
          />
          <View style={styles.deleteDialog}>
            {isProfileEditOpen ? (
              <>
                <View style={[styles.rowBetween, { marginBottom: 14 }]}>
                  <Text style={styles.deleteDialogTitle}>Sửa hồ sơ</Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Đóng hồ sơ cá nhân"
                    style={{ outlineStyle: 'none' }}
                    onPress={closeProfileModal}
                  >
                    <Ionicons name="close" size={20} color={COLORS.textMuted} />
                  </TouchableOpacity>
                </View>

                <Text style={styles.label}>GPA mục tiêu (Hệ 4)</Text>
                <TextInput
                  style={styles.input}
                  value={profileTargetGpa}
                  onChangeText={setProfileTargetGpa}
                  placeholder="VD: 3.20"
                  keyboardType="decimal-pad"
                />

                <Text style={styles.label}>Tổng tín chỉ chương trình</Text>
                <TextInput
                  style={styles.input}
                  value={profileTotalCredits}
                  onChangeText={setProfileTotalCredits}
                  placeholder="VD: 130"
                  keyboardType="number-pad"
                />

                {!!profileEditError && (
                  <Text style={{ fontSize: 12, fontWeight: '600', color: COLORS.danger, marginBottom: 8 }}>
                    {profileEditError}
                  </Text>
                )}

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                  <TouchableOpacity
                    style={[styles.deleteCancelButton, { flex: 1, marginTop: 0 }]}
                    accessibilityRole="button"
                    accessibilityLabel="Quay lại hồ sơ cá nhân"
                    onPress={closeProfileEdit}
                    disabled={isSavingProfile}
                  >
                    <Text style={[styles.deleteCancelButtonText, styles.backLinkText]}>Quay lại</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.registerConfirmButton, { flex: 1, marginTop: 0 }, isSavingProfile && { opacity: 0.6 }]}
                    accessibilityRole="button"
                    accessibilityLabel="Lưu hồ sơ"
                    onPress={handleSaveProfile}
                    disabled={isSavingProfile}
                  >
                    <Text style={styles.registerConfirmButtonText}>
                      {isSavingProfile ? 'Đang lưu...' : 'Lưu'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                <View style={[styles.rowBetween, { marginBottom: 14 }]}>
                  <Text style={styles.deleteDialogTitle}>Hồ sơ cá nhân</Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Đóng hồ sơ cá nhân"
                    style={{ outlineStyle: 'none' }}
                    onPress={closeProfileModal}
                  >
                    <Ionicons name="close" size={20} color={COLORS.textMuted} />
                  </TouchableOpacity>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                  <View
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: 26,
                      backgroundColor: COLORS.blue,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                    }}
                  >
                    <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '700' }}>
                      {avatarInitials}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>{profileName}</Text>
                    <Text style={styles.itemSub}>{profile?.email || firebaseUser?.email || ''}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={{
                    paddingVertical: 12,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: COLORS.blue,
                    backgroundColor: COLORS.blueLight,
                    alignItems: 'center',
                    marginBottom: 10,
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Sửa hồ sơ"
                  onPress={openProfileEdit}
                >
                  <Text style={{ color: COLORS.blue, fontWeight: '600', fontSize: 13 }}>
                    <Ionicons name="create-outline" size={14} color={COLORS.blue} /> Sửa hồ sơ
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={{
                    paddingVertical: 12,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: COLORS.danger,
                    backgroundColor: COLORS.dangerLight,
                    alignItems: 'center',
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Đăng xuất"
                  onPress={() => {
                    closeProfileModal();
                    handleLogout();
                  }}
                >
                  <Text style={{ color: COLORS.danger, fontWeight: '600', fontSize: 13 }}>
                    <Ionicons name="log-out-outline" size={14} color={COLORS.danger} /> Đăng xuất
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
      </View>
    </SafeAreaView>
  );
}
