const test = require('node:test');
const assert = require('node:assert/strict');
const { createAuthHarness } = require('../../helpers/viewModelHarness.cjs');

const validRegistration = (vm) => {
  vm.setRegisterName('Nguyen Van A');
  vm.setRegisterEmail('a@example.com');
  vm.setRegisterPassword('123456');
  vm.setConfirmRegisterPassword('123456');
  vm.setRegisterCredits('120');
  vm.setRegisterSemesters('8');
  vm.setRegisterTargetGpa('3.2');
};

test('UT-AUTH-001: login rejects empty credentials without calling Firebase', async () => {
  const h = createAuthHarness();
  const vm = h.render();
  await vm.handleLogin();
  assert.equal(h.calls.signInWithEmailAndPassword.length, 0);
  assert.equal(h.render().authError, 'Vui lòng nhập email và mật khẩu.');
});

test('UT-AUTH-002: login rejects malformed email', async () => {
  const h = createAuthHarness();
  let vm = h.render();
  vm.setLoginEmail('invalid-email');
  vm.setLoginPassword('123456');
  vm = h.render();
  await vm.handleLogin();
  assert.equal(h.calls.signInWithEmailAndPassword.length, 0);
  assert.equal(h.render().authError, 'Email không đúng định dạng.');
});

test('UT-AUTH-003: login rejects password shorter than six characters', async () => {
  const h = createAuthHarness();
  let vm = h.render();
  vm.setLoginEmail('a@example.com');
  vm.setLoginPassword('123');
  vm = h.render();
  await vm.handleLogin();
  assert.equal(h.calls.signInWithEmailAndPassword.length, 0);
  assert.match(h.render().authError, /ít nhất 6 ký tự/);
});

test('UT-AUTH-004: login calls Firebase with trimmed email and supplied password', async () => {
  const h = createAuthHarness();
  let vm = h.render();
  vm.setLoginEmail('  a@example.com  ');
  vm.setLoginPassword('123456');
  vm = h.render();
  await vm.handleLogin();
  assert.deepEqual(h.calls.signInWithEmailAndPassword[0], [h.auth, 'a@example.com', '123456']);
  assert.equal(h.render().authError, '');
});

test('UT-AUTH-005: login maps Firebase authentication errors to user-facing message', async () => {
  const h = createAuthHarness({ loginError: { code: 'auth/wrong-password' } });
  let vm = h.render();
  vm.setLoginEmail('a@example.com');
  vm.setLoginPassword('123456');
  vm = h.render();
  await vm.handleLogin();
  assert.equal(h.render().authError, 'Mật khẩu không chính xác.');
});

test('UT-AUTH-006: registration rejects mismatched confirmation', async () => {
  const h = createAuthHarness();
  let vm = h.render();
  validRegistration(vm);
  vm.setConfirmRegisterPassword('654321');
  vm = h.render();
  await vm.handleRegister();
  assert.equal(h.calls.createUserWithEmailAndPassword.length, 0);
  assert.equal(h.render().authError, 'Mật khẩu nhập lại không khớp.');
});

test('UT-AUTH-007: registration validates required profile/program data', async () => {
  const h = createAuthHarness();
  let vm = h.render();
  vm.setRegisterName('Nguyen Van A');
  vm.setRegisterEmail('a@example.com');
  vm.setRegisterPassword('123456');
  vm.setConfirmRegisterPassword('123456');
  vm.setRegisterCredits('0');
  vm.setRegisterSemesters('8');
  vm = h.render();
  await vm.handleRegister();
  assert.equal(h.calls.createUserWithEmailAndPassword.length, 0);
  assert.equal(h.render().authError, 'Tổng tín chỉ, số học kỳ hoặc GPA mục tiêu không hợp lệ.');
});

test('UT-AUTH-008: valid registration opens confirmation before creating Firebase account', async () => {
  const h = createAuthHarness();
  let vm = h.render();
  validRegistration(vm);
  vm = h.render();
  await vm.handleRegister();
  assert.equal(h.calls.createUserWithEmailAndPassword.length, 0);
  assert.equal(h.render().isRegisterConfirmationVisible, true);
});

test('UT-AUTH-009: confirmed registration creates account and profile', async () => {
  const h = createAuthHarness();
  let vm = h.render();
  validRegistration(vm);
  vm = h.render();
  await vm.confirmRegister();
  assert.equal(h.calls.createUserWithEmailAndPassword.length, 1);
  assert.equal(h.calls.updateProfile.length, 1);
  assert.equal(h.calls.createUserProfile.length, 1);
  assert.equal(h.calls.loadUserWorkspace.length, 1);
  assert.equal(h.render().currentScreen, 3);
});

test('UT-AUTH-010: forgot password validates email before Firebase call', async () => {
  const h = createAuthHarness();
  let vm = h.render();
  vm.setResetEmail('bad-email');
  vm = h.render();
  await vm.handlePasswordReset();
  assert.equal(h.calls.sendPasswordResetEmail.length, 0);
  assert.equal(h.render().authError, 'Email không đúng định dạng.');
});

test('UT-AUTH-011: forgot password sends reset email and displays success notice', async () => {
  const h = createAuthHarness();
  let vm = h.render();
  vm.setResetEmail('  a@example.com  ');
  vm = h.render();
  await vm.handlePasswordReset();
  assert.deepEqual(h.calls.sendPasswordResetEmail[0], [h.auth, 'a@example.com']);
  assert.equal(h.render().authNotice, 'Đã gửi email đặt lại mật khẩu. Hãy kiểm tra hộp thư của bạn.');
});

test('UT-AUTH-012: forgot password maps Firebase errors', async () => {
  const h = createAuthHarness({ resetError: { code: 'auth/user-not-found' } });
  let vm = h.render();
  vm.setResetEmail('a@example.com');
  vm = h.render();
  await vm.handlePasswordReset();
  assert.equal(h.render().authError, 'Không tìm thấy tài khoản với email này.');
});

test('UT-AUTH-013: logout calls Firebase signOut', async () => {
  const h = createAuthHarness();
  const vm = h.render();
  await vm.handleLogout();
  assert.equal(h.calls.signOut.length, 1);
  assert.deepEqual(h.calls.signOut[0], [h.auth]);
});

test('UT-AUTH-014: logout exposes mapped error when signOut fails', async () => {
  const h = createAuthHarness({ logoutError: { code: 'auth/network-request-failed' } });
  const vm = h.render();
  await vm.handleLogout();
  assert.match(h.render().operationError, /Không thể kết nối mạng/);
});


test('UT-AUTH-015: stores only the trimmed email when remember-email is enabled', async () => {
  const h = createAuthHarness();
  let vm = h.render();
  vm.setLoginEmail('  student@example.com  ');
  vm = h.render();
  vm.setRememberPassword(true);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(h.calls.asyncStorageSetItem[0], ['unigrade.remembered-login-email', 'student@example.com']);
});

test('UT-AUTH-016: removes the remembered email when the option is disabled', async () => {
  const h = createAuthHarness();
  const vm = h.render();
  vm.setRememberPassword(false);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(h.calls.asyncStorageRemoveItem[0], ['unigrade.remembered-login-email']);
});

test('UT-AUTH-017: keeps the view model usable and shows a notice when remembered-email storage fails', async () => {
  const h = createAuthHarness({ storageSetError: new Error('storage unavailable') });
  let vm = h.render();
  vm.setLoginEmail('student@example.com');
  vm = h.render();
  vm.setRememberPassword(true);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(h.render().authNotice, 'Không thể lưu email ghi nhớ trên thiết bị.');
});


test('UT-AUTH-018: does not show registration as completed when profile persistence fails', async () => {
  const h = createAuthHarness({ profileCreateError: new Error('profile write failed') });
  let vm = h.render();
  validRegistration(vm);
  vm = h.render();
  await vm.confirmRegister();
  const result = h.render();
  assert.equal(h.calls.createUserWithEmailAndPassword.length, 1);
  assert.equal(h.calls.createUserProfile.length, 1);
  assert.equal(result.currentScreen, 1);
  assert.ok(result.authError);
});


test('UT-AUTH-019: shows a non-blocking notice when removing the remembered email fails', async () => {
  const h = createAuthHarness({ storageRemoveError: new Error('storage unavailable') });
  const vm = h.render();
  vm.setRememberPassword(false);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(h.render().authNotice, 'Không thể lưu email ghi nhớ trên thiết bị.');
});
