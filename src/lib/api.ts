import {
  authService,
  studentService,
  majorService,
  classService,
  violationService,
  coachingService,
  matrixService,
  userService,
  reportService,
  backupService,
  auditService,
  settingsService,
  apiRequest
} from '../services/api';

export { apiRequest };

export const api = {
  // Auth
  login: authService.login,
  logout: authService.logout,
  getCurrentUser: authService.getCurrentUser,

  // Dashboard
  getDashboardSummary: reportService.getDashboardSummary,

  // Students
  getStudents: studentService.getStudents,
  getStudentById: studentService.getStudentById,
  createStudent: studentService.createStudent,
  updateStudent: studentService.updateStudent,
  deleteStudent: studentService.deleteStudent,

  // Majors
  getMajors: majorService.getMajors,
  createMajor: majorService.createMajor,
  updateMajor: majorService.updateMajor,
  deleteMajor: majorService.deleteMajor,

  // Classes
  getClasses: classService.getClasses,
  createClass: classService.createClass,
  updateClass: classService.updateClass,
  deleteClass: classService.deleteClass,

  // Master Violations
  getMasterViolations: violationService.getMasterViolations,
  createMasterViolation: violationService.createMasterViolation,
  updateMasterViolation: violationService.updateMasterViolation,
  deleteMasterViolation: violationService.deleteMasterViolation,

  // Transactions
  getViolations: violationService.getViolations,
  createViolation: violationService.createViolation,
  deleteViolation: violationService.deleteViolation,

  // Matrix
  getMatrix: matrixService.getMatrix,
  updateMatrix: matrixService.updateMatrix,

  // Coaching
  getCoachingList: coachingService.getCoachingList,
  createCoaching: coachingService.createCoaching,

  // Users
  getUsers: userService.getUsers,
  createUser: userService.createUser,
  updateUser: userService.updateUser,
  deleteUser: userService.deleteUser,

  // Audit Logs & Backups
  getAuditLogs: auditService.getAuditLogs,
  getBackups: backupService.getBackups,
  createBackup: backupService.createBackup,
  downloadBackup: backupService.downloadBackup,
  restoreBackup: backupService.restoreBackup,

  // Settings
  getSettings: settingsService.getSettings,
  saveSettings: settingsService.saveSettings
};
