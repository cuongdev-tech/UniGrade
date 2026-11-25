require('../babel-register.cjs');
const proxyquire = require('proxyquire').noCallThru();

function createHookRuntime() {
  const slots = [];
  let cursor = 0;
  const next = () => cursor++;

  return {
    beginRender() { cursor = 0; },
    useState(initialValue) {
      const index = next();
      if (!(index in slots)) slots[index] = typeof initialValue === 'function' ? initialValue() : initialValue;
      return [slots[index], (value) => {
        slots[index] = typeof value === 'function' ? value(slots[index]) : value;
      }];
    },
    useRef(initialValue) {
      const index = next();
      if (!(index in slots)) slots[index] = { current: initialValue };
      return slots[index];
    },
    useEffect() { next(); },
    useMemo(factory) { next(); return factory(); },
    useCallback(callback) { next(); return callback; },
  };
}

function createAuthHarness(overrides = {}) {
  const calls = {
    signInWithEmailAndPassword: [],
    createUserWithEmailAndPassword: [],
    sendPasswordResetEmail: [],
    signOut: [],
    updateProfile: [],
    createUserProfile: [],
    loadUserWorkspace: [],
    asyncStorageGetItem: [],
    asyncStorageSetItem: [],
    asyncStorageRemoveItem: [],
    createSemesterRecord: [],
  };
  const auth = { mockAuth: true };
  const authFns = {
    onAuthStateChanged: () => () => {},
    signInWithEmailAndPassword: async (...args) => {
      calls.signInWithEmailAndPassword.push(args);
      if (overrides.loginError) throw overrides.loginError;
      return { user: { uid: 'test-user' } };
    },
    createUserWithEmailAndPassword: async (...args) => {
      calls.createUserWithEmailAndPassword.push(args);
      if (overrides.registerError) throw overrides.registerError;
      return { user: { uid: 'test-user', email: args[1] } };
    },
    sendPasswordResetEmail: async (...args) => {
      calls.sendPasswordResetEmail.push(args);
      if (overrides.resetError) throw overrides.resetError;
    },
    signOut: async (...args) => {
      calls.signOut.push(args);
      if (overrides.logoutError) throw overrides.logoutError;
    },
    updateProfile: async (...args) => { calls.updateProfile.push(args); },
  };
  const repository = {
    createCourseRecord: async () => {}, createReminderRecord: async () => {},
    createSemesterRecord: async (...args) => { calls.createSemesterRecord.push(args); if (overrides.semesterCreateError) throw overrides.semesterCreateError; return 'sem_created'; }, deleteCourseAndReminders: async () => {},
    ensureSemesterRecord: async () => {}, acknowledgeReminderRecord: async () => {},
    updateReminderAlarmRecord: async () => {}, confirmSemesterRecord: async () => {},
    updateCourseRecords: async () => {}, updateUserProfileRecord: async () => {},
    upsertForecastRecord: async () => {},
    createUserProfile: async (...args) => { calls.createUserProfile.push(args); if (overrides.profileCreateError) throw overrides.profileCreateError; },
    loadUserWorkspace: async (...args) => {
      calls.loadUserWorkspace.push(args);
      return overrides.workspace || { profile: {}, semesters: [], courses: [], reminders: [] };
    },
  };
  const hookRuntime = createHookRuntime();
  const reactMock = {
    useState: hookRuntime.useState,
    useEffect: hookRuntime.useEffect,
    useRef: hookRuntime.useRef,
    useCallback: hookRuntime.useCallback,
    useMemo: hookRuntime.useMemo,
  };

  const { useUniGradeViewModel } = proxyquire('../../src/viewmodels/useUniGradeViewModel.js', {
    react: reactMock,
    'react-native': { PanResponder: { create: () => ({ panHandlers: {} }) }, Platform: { OS: 'web' } },
    '@react-native-async-storage/async-storage': {
      getItem: async (...args) => { calls.asyncStorageGetItem.push(args); if (overrides.storageGetError) throw overrides.storageGetError; return overrides.rememberedEmail || null; },
      setItem: async (...args) => { calls.asyncStorageSetItem.push(args); if (overrides.storageSetError) throw overrides.storageSetError; },
      removeItem: async (...args) => { calls.asyncStorageRemoveItem.push(args); if (overrides.storageRemoveError) throw overrides.storageRemoveError; },
    },
    'expo-document-picker': {},
    'expo-file-system': {},
    'firebase/auth': authFns,
    '../firebase': { getFirebaseServices: () => ({ auth, db: {} }) },
    '../repositories/firebaseRepository': repository,
  });

  function render() {
    hookRuntime.beginRender();
    return useUniGradeViewModel();
  }

  return { render, calls, auth };
}

module.exports = { createAuthHarness };
