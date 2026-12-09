/**
 * ============================================
 * API SERVICE – FULL FINAL VERSION
 * ============================================
 * ✔ Supports ALL components
 * ✔ JWT handled via interceptor
 * ✔ Blob-safe for PDF / Excel
 * ✔ No duplicate exports
 * ✔ Stable & production-ready
 * ============================================
 */

import axios from 'axios';

const API_BASE_URL =
  process.env.REACT_APP_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:5001/api' : '/api');

export const UPLOAD_BASE_URL = API_BASE_URL.replace(/\/api\/?$/, '') ||
  (window.location.hostname === 'localhost' ? 'http://localhost:5001' : '');

export function resolveUploadUrl(urlOrPath) {
  if (!urlOrPath) return '';
  if (/^https?:\/\//i.test(urlOrPath) || urlOrPath.startsWith('blob:')) {
    // Still attach token for same-origin upload URLs if possible
    try {
      const u = new URL(urlOrPath, window.location.origin);
      if (u.pathname.startsWith('/uploads')) {
        const token = localStorage.getItem('token');
        if (token && !u.searchParams.get('access_token')) {
          u.searchParams.set('access_token', token);
        }
        return u.toString();
      }
    } catch (_) { /* ignore */ }
    return urlOrPath;
  }
  const path = urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`;
  const base = `${UPLOAD_BASE_URL}${path}`;
  const token = localStorage.getItem('token');
  if (!token || !path.startsWith('/uploads')) return base;
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}access_token=${encodeURIComponent(token)}`;
}

/* =============================
   AXIOS INSTANCE
============================= */
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

/* =============================
   REQUEST INTERCEPTOR (JWT)
============================= */
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      // Let the browser set multipart boundary
      if (config.headers) {
        delete config.headers['Content-Type'];
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/* =============================
   RESPONSE INTERCEPTOR
============================= */
api.interceptors.response.use(
  (response) => {
    // IMPORTANT: do not unwrap blob responses
    if (response.config.responseType === 'blob') {
      return response;
    }
    return response.data;
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
      return;
    }
    return Promise.reject(error.response?.data || error);
  }
);

/* =============================
   INSPECTION API
============================= */
export const inspectionAPI = {
  create: (data) => api.post('/inspections', data),
  getAll: (params) => api.get('/inspections', { params }),
  getById: (id) => api.get(`/inspections/${id}`),
  resendTelegram: (id) => api.post(`/inspections/${id}/resend-telegram`),
};

/* =============================
   FORM API
============================= */
export const formAPI = {
  getAll: () => api.get('/forms'),
  getById: (id) => api.get(`/forms/${id}`),
};

/* =============================
   CONFIG API
============================= */

export const configAPI = {
  getDepartments: () =>
    api.get('/departments'),

  getSheds: (params) =>
    api.get('/config/sheds', { params }),

  getSubDepartments: (departmentId) =>
    api.get('/config/sub-departments', {
      params: { department_id: departmentId }
    })
};
export const inspectionSectionAPI = {
  getByForm: (formId) =>
    api.get(`/inspection-sections/form/${formId}`),

  getByDepartment: (params) =>
    api.get('/inspection-sections/by-department', { params })
};

export const inspectionItemAPI = {
  getBySection: (sectionId) =>
    api.get(`/inspection-items/section/${sectionId}`)
};


/* =============================
   CRANE API
============================= */
export const craneAPI = {
  getAll: (params) => api.get('/cranes', { params }),
  getByShed: (shedId) => api.get(`/cranes/shed/${shedId}`),
};

/* =============================
   MAINTENANCE SCHEDULE API
============================= */
export const maintenanceScheduleAPI = {
  getCalendar: (year, month) =>
    api.get('/maintenance-schedule/calendar', {
      params: { year, month },
    }),

  getDepartmentStatus: (departmentCode, year, month) =>
    api.get('/maintenance-schedule/status', {
      params: { department_code: departmentCode, year, month },
    }),

  getRescheduleCranes: (year, month) =>
    api.get('/maintenance-schedule/reschedule', {
      params: { year, month },
    }),

  getActiveWindow: () =>
    api.get('/maintenance-schedule/active-window'),

  checkWindow: (craneId, inspectionDate) =>
    api.get('/maintenance-schedule/check-window', {
      params: { crane_id: craneId, inspection_date: inspectionDate },
    }),

  getCraneStatus: (craneId, year, month) =>
    api.get(`/maintenance-schedule/crane/${craneId}`, {
      params: { year, month },
    }),

  markStatus: (craneId, year, month, status, notes) =>
    api.post('/maintenance-schedule/mark-status', {
      crane_id: craneId,
      year,
      month,
      status,
      notes,
    }),

  initializeMonth: (year, month) =>
    api.post('/maintenance-schedule/initialize', { year, month }),

  updateExpiredStatuses: () =>
    api.post('/maintenance-schedule/update-expired'),
};

/* =============================
   REPORT API
============================= */
export const reportAPI = {
  getPreview: (params) =>
    api.get('/reports/preview', { params }),

  exportExcel: (data) =>
    api.post('/reports/export/excel', data, {
      responseType: 'blob',
    }),

  exportPDF: (data) =>
    api.post('/reports/export/pdf', data, {
      responseType: 'blob',
    }),
};

/* =============================
   TELEGRAM API
============================= */
export const telegramAPI = {
  getSheets: () => api.get('/telegram/sheets'),
  sendDeptSummary: (data) => api.post('/telegram/dept-summary', data),
  sendDateNotifications: (data) => api.post('/telegram/date-notifications', data),
  getRecipients: () => api.get('/telegram/recipients'),
  addRecipient: (data) => api.post('/telegram/recipients', data),
  toggleRecipient: (id) => api.put(`/telegram/recipients/${id}/toggle`),
  updateRecipientChecksheets: (id, checksheet_types) => api.put(`/telegram/recipients/${id}/checksheets`, { checksheet_types }),
  updateRecipientSettings: (id, data) => api.put(`/telegram/recipients/${id}/settings`, data),
  deleteRecipient: (id) => api.delete(`/telegram/recipients/${id}`),
  sendTest: (data) => api.post('/telegram/test', data),
};

/* =============================
   HBM API
============================= */
export const hbmAPI = {
  // Dashboard
  getDashboardStats: () => api.get('/hbm/dashboard/stats'),
  getRecentChecksheets: (limit) => api.get('/hbm/dashboard/recent', { params: { limit } }),

  // Machines
  getMachines: (params) => api.get('/hbm/machines', { params }),
  getMachineById: (id) => api.get(`/hbm/machines/${id}`),
  createMachine: (data) => api.post('/hbm/machines', data),
  updateMachine: (id, data) => api.put(`/hbm/machines/${id}`, data),
  deleteMachine: (id) => api.delete(`/hbm/machines/${id}`),

  // Machine templates
  getMachineTemplates: (machineId) => api.get(`/hbm/machines/${machineId}/templates`),
  assignTemplate: (machineId, templateId) => api.post(`/hbm/machines/${machineId}/templates`, { template_id: templateId }),

  // Checksheet templates
  getTemplates: () => api.get('/hbm/templates'),
  getTemplateById: (id) => api.get(`/hbm/templates/${id}`),

  // Universal checksheets (template-based)
  getChecksheets: (params) => api.get('/hbm/checksheets', { params }),
  getChecksheetById: (id) => api.get(`/hbm/checksheets/${id}`),
  createChecksheet: (data) => api.post('/hbm/checksheets', data),

  // DC Motor logs
  getDcMotorLogs: (params) => api.get('/hbm/dc-motor', { params }),
  getDcMotorLogById: (id) => api.get(`/hbm/dc-motor/${id}`),
  createDcMotorLog: (data) => api.post('/hbm/dc-motor', data),

  // Rolling Stand logs
  getRollingStandLogs: (params) => api.get('/hbm/rolling-stand', { params }),
  getRollingStandLogById: (id) => api.get(`/hbm/rolling-stand/${id}`),
  createRollingStandLog: (data) => api.post('/hbm/rolling-stand', data),

  // Mill Mechanical logs
  getMillMechLogs: (params) => api.get('/hbm/mill-mech', { params }),
  getMillMechLogById: (id) => api.get(`/hbm/mill-mech/${id}`),
  createMillMechLog: (data) => api.post('/hbm/mill-mech', data),

  // Cooling Bed logs
  getCoolingBedLogs: (params) => api.get('/hbm/cooling-bed', { params }),
  getCoolingBedLogById: (id) => api.get(`/hbm/cooling-bed/${id}`),
  createCoolingBedLog: (data) => api.post('/hbm/cooling-bed', data),

  // Pumphouse logs
  getPumpHouseLogs: (params) => api.get('/hbm/pumphouse', { params }),
  getPumpHouseLogById: (id) => api.get(`/hbm/pumphouse/${id}`),
  createPumpHouseLog: (data) => api.post('/hbm/pumphouse', data),

  // Bar Bundle Area logs
  getBarBundleLogs: (params) => api.get('/hbm/bar-bundle', { params }),
  getBarBundleLogById: (id) => api.get(`/hbm/bar-bundle/${id}`),
  createBarBundleLog: (data) => api.post('/hbm/bar-bundle', data),

  // Before Rolling logs
  getBeforeRollingLogs: (params) => api.get('/hbm/before-rolling', { params }),
  getBeforeRollingLogById: (id) => api.get(`/hbm/before-rolling/${id}`),
  createBeforeRollingLog: (data) => api.post('/hbm/before-rolling', data),

  // Pump Parameter Report logs
  getPumpParamLogs: (params) => api.get('/hbm/pump-param', { params }),
  getPumpParamLogById: (id) => api.get(`/hbm/pump-param/${id}`),
  createPumpParamLog: (data) => api.post('/hbm/pump-param', data),

  // Visual Inspection & HBM Transformer logs
  getTransformerLogs: (params) => api.get('/hbm/transformer', { params }),
  getTransformerLogById: (id) => api.get(`/hbm/transformer/${id}`),
  createTransformerLog: (data) => api.post('/hbm/transformer', data),
  downloadTransformerPDF: (id) => api.get(`/hbm/transformer/${id}/pdf`, { responseType: 'blob' }),

  // Pump House Maintenance Work Sheet logs
  getPhMaintLogs: (params) => api.get('/hbm/ph-maint', { params }),
  getPhMaintLogById: (id) => api.get(`/hbm/ph-maint/${id}`),
  createPhMaintLog: (data) => api.post('/hbm/ph-maint', data),
  downloadPhMaintPDF: (id) => api.get(`/hbm/ph-maint/${id}/pdf`, { responseType: 'blob' }),

  // Pump House Water Parameter logs
  getWaterParamLogs: (params) => api.get('/hbm/water-param', { params }),
  getWaterParamLogById: (id) => api.get(`/hbm/water-param/${id}`),
  createWaterParamLog: (data) => api.post('/hbm/water-param', data),
  downloadWaterParamPDF: (id) => api.get(`/hbm/water-param/${id}/pdf`, { responseType: 'blob' }),

  // Daily Oil Level Sheet logs
  getOilLevelLogs: (params) => api.get('/hbm/oil-level', { params }),
  getOilLevelLogById: (id) => api.get(`/hbm/oil-level/${id}`),
  createOilLevelLog: (data) => api.post('/hbm/oil-level', data),

  // DC Motor Airflow, Temperature & Vibration Report logs
  getDcMotorAirflowLogs: (params) => api.get('/hbm/dc-motor-airflow', { params }),
  getDcMotorAirflowLogById: (id) => api.get(`/hbm/dc-motor-airflow/${id}`),
  createDcMotorAirflowLog: (data) => api.post('/hbm/dc-motor-airflow', data),

  // Roughing Stand & Gearbox Bearing Temperature
  getRoughingGbTempLogs: (params) => api.get('/hbm/roughing-gb-temp', { params }),
  getRoughingGbTempLogById: (id) => api.get(`/hbm/roughing-gb-temp/${id}`),
  createRoughingGbTempLog: (data) => api.post('/hbm/roughing-gb-temp', data),

  // HBM Breakdown Report
  getBreakdownLogs: (params) => api.get('/hbm/breakdown', { params }),
  getBreakdownLogById: (id) => api.get(`/hbm/breakdown/${id}`),
  createBreakdownLog: (data) => api.post('/hbm/breakdown', data),
  downloadBreakdownPDF: (id) => api.get(`/hbm/breakdown/${id}/pdf`, { responseType: 'blob' }),
  getBreakdownReasonStats: (params) => api.get('/hbm/breakdown-reason-stats', { params }),
  getBreakdownReasons: (q) => api.get('/hbm/breakdown-reasons', { params: { q } }),

  // PDF downloads
  downloadPDF: (type, id) =>
    api.get(`/hbm/pdf/${type}/${id}`, { responseType: 'blob' }),

  // Update a log entry (original filler or admin, within 24 hours)
  updateHbmLog: (type, id, data) => api.put(`/hbm/${type}/${id}`, data),

  // Delete a log entry (admin only)
  deleteLog: (type, id) => api.delete(`/hbm/${type}/${id}`),

  // Resend Telegram notification
  resendTelegram: (type, id) => api.post(`/hbm/${type}/${id}/resend-telegram`),

  // Send notifications for all filled sheets on a given date
  sendDailyNotifications: (date) => api.post('/hbm/send-daily-notifications', { date }),

  // Send daily status summary (filled / prev date / not filled)
  sendStatusSummary: (date) => api.post('/hbm/send-status-summary', { date }),

  // Sheet Viewer — flat rows for any sheet type
  getSheetView: (type, params) => api.get(`/hbm/sheet-view/${type}`, { params }),

  // Monthly Insights
  getMonthlyInsights: (params) => api.get('/hbm/monthly-insights', { params }),
  getMonthlyDetail: (type, params) => api.get(`/hbm/monthly-detail/${type}`, { params }),
  getMonthlyRegister: (type, params) => api.get(`/hbm/monthly-register/${type}`, { params }),
};

/* =============================
   USER API
============================= */
export const userAPI = {
  getMe: () => api.get('/auth/me'),
  getAll: () => api.get('/users'),
  create: (data) => api.post('/users/create', data),
  delete: (id) => api.delete(`/users/${id}`),
  getPermissions: (id) => api.get(`/users/${id}/hbm-permissions`),
  updatePermissions: (id, data) => api.put(`/users/${id}/hbm-permissions`, data),
  getCranePermissions: (id) => api.get(`/users/${id}/crane-permissions`),
  updateCranePermissions: (id, data) => api.put(`/users/${id}/crane-permissions`, data),
  changePassword: (id, password) => api.put(`/users/${id}`, { password }),
  changeModule: (id, user_type) => api.put(`/users/${id}`, { user_type }),
  setTelegramChatId: (id, telegram_chat_id) => api.put(`/users/${id}`, { telegram_chat_id }),
  getHodPermissions: (id) => api.get(`/users/${id}/hod-permissions`),
  updateHodPermissions: (id, data) => api.put(`/users/${id}/hod-permissions`, data),
  getHsmPermissions: (id) => api.get(`/users/${id}/hsm-permissions`),
  updateHsmPermissions: (id, data) => api.put(`/users/${id}/hsm-permissions`, data),
  getPtmPermissions: (id) => api.get(`/users/${id}/ptm-permissions`),
  updatePtmPermissions: (id, data) => api.put(`/users/${id}/ptm-permissions`, data),
  getSmsPermissions: (id) => api.get(`/users/${id}/sms-permissions`),
  updateSmsPermissions: (id, data) => api.put(`/users/${id}/sms-permissions`, data),
  getAllPermissions: (id) => api.get(`/users/${id}/all-permissions`),
};

export const permissionListsAPI = {
  getAll: (module_code) => api.get('/permission-lists' + (module_code ? `?module_code=${module_code}` : '')),
  create: (data) => api.post('/permission-lists', data),
  update: (id, data) => api.put(`/permission-lists/${id}`, data),
  delete: (id) => api.delete(`/permission-lists/${id}`),
};

export const pumpHouseAPI = {
  getLocations: () =>
    api.get("/pumphouse/locations"),

  saveReading: (data) =>
    api.post("/pumphouse/readings", data),

  saveWithPDF: (data) =>
    api.post("/pumphouse/readings-with-pdf", data, {
      responseType: "blob",
    }),
};

// PumpHouse
export const getPumpLocations = () =>
  api.get("/api/pumphouse/locations");

export const savePumpReadings = (data) =>
  api.post("/api/pumphouse/readings", data);




/* =============================
   PTM API
============================= */
export const ptmAPI = {
  getDashboard: () => api.get('/ptm/dashboard'),
  getTemplates: () => api.get('/ptm/templates'),
  getTemplateById: (id) => api.get(`/ptm/templates/${id}`),
  createTemplate: (data) => api.post('/ptm/templates', data),
  updateTemplate: (id, data) => api.put(`/ptm/templates/${id}`, data),
  addItem: (templateId, data) => api.post(`/ptm/templates/${templateId}/items`, data),
  updateItem: (templateId, itemId, data) => api.put(`/ptm/templates/${templateId}/items/${itemId}`, data),
  deleteItem: (templateId, itemId) => api.delete(`/ptm/templates/${templateId}/items/${itemId}`),
  getLogs: (params) => api.get('/ptm/logs', { params }),
  getLogById: (id) => api.get(`/ptm/logs/${id}`),
  createLog: (data) => api.post('/ptm/logs', data),
  getMonthlyRegister: (templateId, params) => api.get(`/ptm/monthly-register/${templateId}`, { params }),
  getBreakdownLogs: (params) => api.get('/ptm/breakdown', { params }),
  getBreakdownReasons: (q, type_name) => api.get('/ptm/breakdown-reasons', { params: { q, type_name } }),
  getPresetReasonsByType: (type_name) => api.get('/ptm/breakdown-preset-reasons', { params: { type_name } }),
  addCustomReason: (breakdown_type, reason) => api.post('/ptm/breakdown-reasons/custom', { breakdown_type, reason }),
  getBreakdownAnalytics: (params) => api.get('/ptm/breakdown/analytics', { params }),
  getBreakdownLogById: (id) => api.get(`/ptm/breakdown/${id}`),
  createBreakdownLog: (data) => api.post('/ptm/breakdown', data),
  updateBreakdownLog: (id, data) => api.put(`/ptm/breakdown/${id}`, data),
  downloadBreakdownImportTemplate: () =>
    api.get('/ptm/breakdown/import-template', { responseType: 'blob' }),
  importBreakdownExcel: (formData) => api.post('/ptm/breakdown/import', formData),

  // Config
  getMills: () => api.get('/ptm/config/mills'),
  createMill: (data) => api.post('/ptm/config/mills', data),
  updateMill: (id, data) => api.put(`/ptm/config/mills/${id}`, data),
  deleteMill: (id) => api.delete(`/ptm/config/mills/${id}`),

  getBreakdownTypes: () => api.get('/ptm/config/breakdown-types'),
  createBreakdownType: (data) => api.post('/ptm/config/breakdown-types', data),
  updateBreakdownType: (id, data) => api.put(`/ptm/config/breakdown-types/${id}`, data),
  deleteBreakdownType: (id) => api.delete(`/ptm/config/breakdown-types/${id}`),

  getSizes: () => api.get('/ptm/config/sizes'),
  createSize: (data) => api.post('/ptm/config/sizes', data),
  updateSize: (id, data) => api.put(`/ptm/config/sizes/${id}`, data),
  deleteSize: (id) => api.delete(`/ptm/config/sizes/${id}`),
};

/* =============================
   SMS API
============================= */
export const smsAPI = {
  getBreakdownAnalysisLogs: (params) => api.get('/sms/breakdown-analysis', { params }),
  getBreakdownAnalysisById: (id) => api.get(`/sms/breakdown-analysis/${id}`),
  createBreakdownAnalysis: (data) => api.post('/sms/breakdown-analysis', data),
  updateBreakdownAnalysis: (id, data) => api.put(`/sms/breakdown-analysis/${id}`, data),
  deleteBreakdownAnalysis: (id) => api.delete(`/sms/breakdown-analysis/${id}`),
  downloadBreakdownAnalysisPDF: (id) =>
    api.get(`/sms/breakdown-analysis/${id}/pdf`, { responseType: 'blob' }),

  getEotSchedules: (params) => api.get('/sms/eot-crane-maintenance/schedules', { params }),
  getEotScheduleById: (id) => api.get(`/sms/eot-crane-maintenance/schedules/${id}`),
  createEotSchedules: (data) => api.post('/sms/eot-crane-maintenance/schedules', data),
  deleteEotSchedule: (id) => api.delete(`/sms/eot-crane-maintenance/schedules/${id}`),
  getEotCraneLogs: (params) => api.get('/sms/eot-crane-maintenance', { params }),
  getEotCraneById: (id) => api.get(`/sms/eot-crane-maintenance/${id}`),
  createEotCrane: (data) => api.post('/sms/eot-crane-maintenance', data),
  updateEotCrane: (id, data) => api.put(`/sms/eot-crane-maintenance/${id}`, data),
  deleteEotCrane: (id) => api.delete(`/sms/eot-crane-maintenance/${id}`),
  clearAllEotCrane: () => api.delete('/sms/eot-crane-maintenance/clear-all'),
  downloadEotCranePDF: (id) =>
    api.get(`/sms/eot-crane-maintenance/${id}/pdf`, { responseType: 'blob' }),

  getCrucibleLogs: (params) => api.get('/sms/crucible-maintenance', { params }),
  getCrucibleById: (id) => api.get(`/sms/crucible-maintenance/${id}`),
  createCrucible: (data) => api.post('/sms/crucible-maintenance', data),
  updateCrucible: (id, data) => api.put(`/sms/crucible-maintenance/${id}`, data),
  deleteCrucible: (id) => api.delete(`/sms/crucible-maintenance/${id}`),
  downloadCruciblePDF: (id) =>
    api.get(`/sms/crucible-maintenance/${id}/pdf`, { responseType: 'blob' }),

  getPokerLogs: (params) => api.get('/sms/poker-maintenance', { params }),
  getPokerById: (id) => api.get(`/sms/poker-maintenance/${id}`),
  createPoker: (data) => api.post('/sms/poker-maintenance', data),
  updatePoker: (id, data) => api.put(`/sms/poker-maintenance/${id}`, data),
  deletePoker: (id) => api.delete(`/sms/poker-maintenance/${id}`),
  downloadPokerPDF: (id) =>
    api.get(`/sms/poker-maintenance/${id}/pdf`, { responseType: 'blob' }),

  getPumpHouseLogs: (params) => api.get('/sms/pump-house', { params }),
  getPumpHouseById: (id) => api.get(`/sms/pump-house/${id}`),
  createPumpHouse: (data) => api.post('/sms/pump-house', data),
  updatePumpHouse: (id, data) => api.put(`/sms/pump-house/${id}`, data),
  deletePumpHouse: (id) => api.delete(`/sms/pump-house/${id}`),
  downloadPumpHousePDF: (id) =>
    api.get(`/sms/pump-house/${id}/pdf`, { responseType: 'blob' }),

  getPatchingLogs: (params) => api.get('/sms/patching', { params }),
  getPatchingById: (id) => api.get(`/sms/patching/${id}`),
  createPatching: (data) => api.post('/sms/patching', data),
  updatePatching: (id, data) => api.put(`/sms/patching/${id}`, data),
  deletePatching: (id) => api.delete(`/sms/patching/${id}`),
  downloadPatchingPDF: (id) =>
    api.get(`/sms/patching/${id}/pdf`, { responseType: 'blob' }),

  getScrapTrollyLogs: (params) => api.get('/sms/scrap-trolly', { params }),
  getScrapTrollyById: (id) => api.get(`/sms/scrap-trolly/${id}`),
  createScrapTrolly: (data) => api.post('/sms/scrap-trolly', data),
  updateScrapTrolly: (id, data) => api.put(`/sms/scrap-trolly/${id}`, data),
  deleteScrapTrolly: (id) => api.delete(`/sms/scrap-trolly/${id}`),
  downloadScrapTrollyPDF: (id) =>
    api.get(`/sms/scrap-trolly/${id}/pdf`, { responseType: 'blob' }),

  getLadleCarLogs: (params) => api.get('/sms/ladle-car', { params }),
  getLadleCarById: (id) => api.get(`/sms/ladle-car/${id}`),
  createLadleCar: (data) => api.post('/sms/ladle-car', data),
  updateLadleCar: (id, data) => api.put(`/sms/ladle-car/${id}`, data),
  deleteLadleCar: (id) => api.delete(`/sms/ladle-car/${id}`),
  downloadLadleCarPDF: (id) =>
    api.get(`/sms/ladle-car/${id}/pdf`, { responseType: 'blob' }),

  getPollutionLogs: (params) => api.get('/sms/pollution', { params }),
  getPollutionById: (id) => api.get(`/sms/pollution/${id}`),
  createPollution: (data) => api.post('/sms/pollution', data),
  updatePollution: (id, data) => api.put(`/sms/pollution/${id}`, data),
  deletePollution: (id) => api.delete(`/sms/pollution/${id}`),
  downloadPollutionPDF: (id) =>
    api.get(`/sms/pollution/${id}/pdf`, { responseType: 'blob' }),

  getDmUnitLogs: (params) => api.get('/sms/dm-unit', { params }),
  getDmUnitById: (id) => api.get(`/sms/dm-unit/${id}`),
  createDmUnit: (data) => api.post('/sms/dm-unit', data),
  updateDmUnit: (id, data) => api.put(`/sms/dm-unit/${id}`, data),
  deleteDmUnit: (id) => api.delete(`/sms/dm-unit/${id}`),
  getCcmMotorLogs: (params) => api.get('/sms/ccm-motor', { params }),
  getCcmMotorById: (id) => api.get(`/sms/ccm-motor/${id}`),
  createCcmMotor: (data) => api.post('/sms/ccm-motor', data),
  updateCcmMotor: (id, data) => api.put(`/sms/ccm-motor/${id}`, data),
  deleteCcmMotor: (id) => api.delete(`/sms/ccm-motor/${id}`),
  getCasterMotorLogs: (sheet, params) => api.get(`/sms/caster-motor/${sheet}`, { params }),
  getCasterMotorById: (sheet, id) => api.get(`/sms/caster-motor/${sheet}/${id}`),
  createCasterMotor: (sheet, data) => api.post(`/sms/caster-motor/${sheet}`, data),
  updateCasterMotor: (sheet, id, data) => api.put(`/sms/caster-motor/${sheet}/${id}`, data),
  deleteCasterMotor: (sheet, id) => api.delete(`/sms/caster-motor/${sheet}/${id}`),
  getPumpHouseMotorLogs: (params) => api.get('/sms/pump-house-motor', { params }),
  getFurnaceMotorPanelLogs: (params) => api.get('/sms/furnace-motor-panel', { params }),
  getFurnaceMotorPanelOverall: (params) => api.get('/sms/furnace-motor-panel/overall', { params }),
  getFurnaceMotorPanelById: (id) => api.get(`/sms/furnace-motor-panel/${id}`),
  createFurnaceMotorPanel: (data) => api.post('/sms/furnace-motor-panel', data),
  updateFurnaceMotorPanel: (id, data) => api.put(`/sms/furnace-motor-panel/${id}`, data),
  deleteFurnaceMotorPanel: (id) => api.delete(`/sms/furnace-motor-panel/${id}`),
  getPumpHouseMotorById: (id) => api.get(`/sms/pump-house-motor/${id}`),
  createPumpHouseMotor: (data) => api.post('/sms/pump-house-motor', data),
  updatePumpHouseMotor: (id, data) => api.put(`/sms/pump-house-motor/${id}`, data),
  deletePumpHouseMotor: (id) => api.delete(`/sms/pump-house-motor/${id}`),
  getCcmPumpHouseLogs: (params) => api.get('/sms/ccm-pump-house', { params }),
  getCcmPumpHouseById: (id) => api.get(`/sms/ccm-pump-house/${id}`),
  createCcmPumpHouse: (data) => api.post('/sms/ccm-pump-house', data),
  updateCcmPumpHouse: (id, data) => api.put(`/sms/ccm-pump-house/${id}`, data),
  deleteCcmPumpHouse: (id) => api.delete(`/sms/ccm-pump-house/${id}`),
  getEotCraneElectricalLogs: (params) => api.get('/sms/eot-crane-electrical', { params }),
  getEotCraneElectricalById: (id) => api.get(`/sms/eot-crane-electrical/${id}`),
  createEotCraneElectrical: (data) => api.post('/sms/eot-crane-electrical', data),
  updateEotCraneElectrical: (id, data) => api.put(`/sms/eot-crane-electrical/${id}`, data),
  deleteEotCraneElectrical: (id) => api.delete(`/sms/eot-crane-electrical/${id}`),
  getDgLogs: (params) => api.get('/sms/dg', { params }),
  getDgById: (id) => api.get(`/sms/dg/${id}`),
  createDg: (data) => api.post('/sms/dg', data),
  updateDg: (id, data) => api.put(`/sms/dg/${id}`, data),
  deleteDg: (id) => api.delete(`/sms/dg/${id}`),
  getFurnacePollutionPmLogs: (params) => api.get('/sms/furnace-pollution-pm', { params }),
  getFurnacePollutionPmById: (id) => api.get(`/sms/furnace-pollution-pm/${id}`),
  createFurnacePollutionPm: (data) => api.post('/sms/furnace-pollution-pm', data),
  updateFurnacePollutionPm: (id, data) => api.put(`/sms/furnace-pollution-pm/${id}`, data),
  deleteFurnacePollutionPm: (id) => api.delete(`/sms/furnace-pollution-pm/${id}`),
  getLtTransformerLogs: (params) => api.get('/sms/lt-transformer', { params }),
  getLtTransformerById: (id) => api.get(`/sms/lt-transformer/${id}`),
  createLtTransformer: (data) => api.post('/sms/lt-transformer', data),
  updateLtTransformer: (id, data) => api.put(`/sms/lt-transformer/${id}`, data),
  deleteLtTransformer: (id) => api.delete(`/sms/lt-transformer/${id}`),
  getCompressorPmLogs: (params) => api.get('/sms/compressor-pm', { params }),
  getCompressorPmById: (id) => api.get(`/sms/compressor-pm/${id}`),
  createCompressorPm: (data) => api.post('/sms/compressor-pm', data),
  updateCompressorPm: (id, data) => api.put(`/sms/compressor-pm/${id}`, data),
  deleteCompressorPm: (id) => api.delete(`/sms/compressor-pm/${id}`),
  getFurnacePollutionLogs: (params) => api.get('/sms/furnace-pollution', { params }),
  getFurnacePollutionById: (id) => api.get(`/sms/furnace-pollution/${id}`),
  createFurnacePollution: (data) => api.post('/sms/furnace-pollution', data),
  updateFurnacePollution: (id, data) => api.put(`/sms/furnace-pollution/${id}`, data),
  deleteFurnacePollution: (id) => api.delete(`/sms/furnace-pollution/${id}`),
  getFurnaceStandByLogs: (params) => api.get('/sms/furnace-stand-by', { params }),
  getFurnaceStandById: (id) => api.get(`/sms/furnace-stand-by/${id}`),
  createFurnaceStandBy: (data) => api.post('/sms/furnace-stand-by', data),
  updateFurnaceStandBy: (id, data) => api.put(`/sms/furnace-stand-by/${id}`, data),
  deleteFurnaceStandBy: (id) => api.delete(`/sms/furnace-stand-by/${id}`),
  getFurnacePokerLogs: (params) => api.get('/sms/furnace-poker', { params }),
  getFurnacePokerById: (id) => api.get(`/sms/furnace-poker/${id}`),
  createFurnacePoker: (data) => api.post('/sms/furnace-poker', data),
  updateFurnacePoker: (id, data) => api.put(`/sms/furnace-poker/${id}`, data),
  deleteFurnacePoker: (id) => api.delete(`/sms/furnace-poker/${id}`),
  getBundlePressLogs: (params) => api.get('/sms/bundle-press', { params }),
  getBundlePressById: (id) => api.get(`/sms/bundle-press/${id}`),
  createBundlePress: (data) => api.post('/sms/bundle-press', data),
  updateBundlePress: (id, data) => api.put(`/sms/bundle-press/${id}`, data),
  deleteBundlePress: (id) => api.delete(`/sms/bundle-press/${id}`),
  getFurnaceTransformerLogs: (params) => api.get('/sms/furnace-transformer', { params }),
  getFurnaceTransformerById: (id) => api.get(`/sms/furnace-transformer/${id}`),
  createFurnaceTransformer: (data) => api.post('/sms/furnace-transformer', data),
  updateFurnaceTransformer: (id, data) => api.put(`/sms/furnace-transformer/${id}`, data),
  deleteFurnaceTransformer: (id) => api.delete(`/sms/furnace-transformer/${id}`),
  downloadDmUnitPDF: (id) =>
    api.get(`/sms/dm-unit/${id}/pdf`, { responseType: 'blob' }),

  getElectricalLogs: (params) => api.get('/sms/electrical', { params }),
  getElectricalById: (id) => api.get(`/sms/electrical/${id}`),
  createElectrical: (data) => api.post('/sms/electrical', data),
  updateElectrical: (id, data) => api.put(`/sms/electrical/${id}`, data),
  deleteElectrical: (id) => api.delete(`/sms/electrical/${id}`),
  clearAllElectrical: () => api.delete('/sms/electrical/clear-all'),
  downloadElectricalPDF: (id) =>
    api.get(`/sms/electrical/${id}/pdf`, { responseType: 'blob' }),
};

/* =============================
   HSM API
============================= */
export const hsmAPI = {
  getInsights: (params) => api.get('/hsm/insights', { params }),

  getBreakdownAnalysisLogs: (params) => api.get('/hsm/breakdown-analysis', { params }),
  getBreakdownAnalysisById: (id) => api.get(`/hsm/breakdown-analysis/${id}`),
  createBreakdownAnalysis: (data) => api.post('/hsm/breakdown-analysis', data),
  updateBreakdownAnalysis: (id, data) => api.put(`/hsm/breakdown-analysis/${id}`, data),
  deleteBreakdownAnalysis: (id) => api.delete(`/hsm/breakdown-analysis/${id}`),
  clearAllBreakdownAnalysis: () => api.delete('/hsm/breakdown-analysis/clear-all'),
  downloadBreakdownAnalysisPDF: (id) =>
    api.get(`/hsm/breakdown-analysis/${id}/pdf`, { responseType: 'blob' }),

  getRollChangeActivityLogs: (params) => api.get('/hsm/roll-change-activity', { params }),
  getRollChangeActivityById: (id) => api.get(`/hsm/roll-change-activity/${id}`),
  createRollChangeActivity: (data) => api.post('/hsm/roll-change-activity', data),
  updateRollChangeActivity: (id, data) => api.put(`/hsm/roll-change-activity/${id}`, data),
  deleteRollChangeActivity: (id) => api.delete(`/hsm/roll-change-activity/${id}`),
  clearAllRollChangeActivity: () => api.delete('/hsm/roll-change-activity/clear-all'),
  downloadRollChangeActivityPDF: (id) =>
    api.get(`/hsm/roll-change-activity/${id}/pdf`, { responseType: 'blob' }),

  getDelayReportLogs: (params) => api.get('/hsm/delay-report', { params }),
  getDelayReportById: (id) => api.get(`/hsm/delay-report/${id}`),
  createDelayReport: (data) => api.post('/hsm/delay-report', data),
  updateDelayReport: (id, data) => api.put(`/hsm/delay-report/${id}`, data),
  deleteDelayReport: (id) => api.delete(`/hsm/delay-report/${id}`),
  clearAllDelayReports: () => api.delete('/hsm/delay-report/clear-all'),
  downloadDelayReportPDF: (id) =>
    api.get(`/hsm/delay-report/${id}/pdf`, { responseType: 'blob' }),
  downloadDelayReportTemplate: () =>
    api.get('/hsm/delay-report/template', { responseType: 'blob' }),
  importDelayReports: (formData) => api.post('/hsm/delay-report/import', formData),

  getFmDailyChecklistLogs: (params) => api.get('/hsm/fm-daily-checklist', { params }),
  getFmDailyChecklistById: (id) => api.get(`/hsm/fm-daily-checklist/${id}`),
  createFmDailyChecklist: (data) => api.post('/hsm/fm-daily-checklist', data),
  updateFmDailyChecklist: (id, data) => api.put(`/hsm/fm-daily-checklist/${id}`, data),
  deleteFmDailyChecklist: (id) => api.delete(`/hsm/fm-daily-checklist/${id}`),
  clearAllFmDailyChecklists: () => api.delete('/hsm/fm-daily-checklist/clear-all'),
  downloadFmDailyChecklistPDF: (id) =>
    api.get(`/hsm/fm-daily-checklist/${id}/pdf`, { responseType: 'blob' }),

  getInductionDailyChecklistLogs: (params) => api.get('/hsm/induction-daily-checklist', { params }),
  getInductionDailyChecklistById: (id) => api.get(`/hsm/induction-daily-checklist/${id}`),
  createInductionDailyChecklist: (data) => api.post('/hsm/induction-daily-checklist', data),
  updateInductionDailyChecklist: (id, data) => api.put(`/hsm/induction-daily-checklist/${id}`, data),
  deleteInductionDailyChecklist: (id) => api.delete(`/hsm/induction-daily-checklist/${id}`),
  clearAllInductionDailyChecklists: () => api.delete('/hsm/induction-daily-checklist/clear-all'),
  downloadInductionDailyChecklistPDF: (id) =>
    api.get(`/hsm/induction-daily-checklist/${id}/pdf`, { responseType: 'blob' }),

  getDcDailyChecklistLogs: (params) => api.get('/hsm/dc-daily-checklist', { params }),
  getDcDailyChecklistById: (id) => api.get(`/hsm/dc-daily-checklist/${id}`),
  createDcDailyChecklist: (data) => api.post('/hsm/dc-daily-checklist', data),
  updateDcDailyChecklist: (id, data) => api.put(`/hsm/dc-daily-checklist/${id}`, data),
  deleteDcDailyChecklist: (id) => api.delete(`/hsm/dc-daily-checklist/${id}`),
  clearAllDcDailyChecklists: () => api.delete('/hsm/dc-daily-checklist/clear-all'),
  downloadDcDailyChecklistPDF: (id) =>
    api.get(`/hsm/dc-daily-checklist/${id}/pdf`, { responseType: 'blob' }),

  getRmDailyChecklistLogs: (params) => api.get('/hsm/rm-daily-checklist', { params }),
  getRmDailyChecklistById: (id) => api.get(`/hsm/rm-daily-checklist/${id}`),
  createRmDailyChecklist: (data) => api.post('/hsm/rm-daily-checklist', data),
  updateRmDailyChecklist: (id, data) => api.put(`/hsm/rm-daily-checklist/${id}`, data),
  deleteRmDailyChecklist: (id) => api.delete(`/hsm/rm-daily-checklist/${id}`),
  clearAllRmDailyChecklists: () => api.delete('/hsm/rm-daily-checklist/clear-all'),
  downloadRmDailyChecklistPDF: (id) =>
    api.get(`/hsm/rm-daily-checklist/${id}/pdf`, { responseType: 'blob' }),
};

/* =============================
   HOD API
============================= */
export const hodAPI = {
  getMyScope: () => api.get('/hod/scope'),
  getSignoffs: (params) => api.get('/hod/signoffs', { params }),
  upsertSignoff: (data) => api.post('/hod/signoff', data),

  // Generic by sheet key — works for any sheet registered in hodRoutes
  getLogs: (sheetKey, params) => api.get(`/hod/sheets/${sheetKey}`, { params }),
  getById: (sheetKey, id) => api.get(`/hod/sheets/${sheetKey}/${id}`),
  downloadPDF: (sheetKey, id) => api.get(`/hod/sheets/${sheetKey}/${id}/pdf`, { responseType: 'blob' }),

  // HSM named helpers (kept for backward compat with HodDashboard pending counts)
  getFmDailyLogs: (params) => api.get('/hod/sheets/fm-daily-checklist', { params }),
  getFmDailyById: (id) => api.get(`/hod/sheets/fm-daily-checklist/${id}`),
  downloadFmDailyPDF: (id) => api.get(`/hod/sheets/fm-daily-checklist/${id}/pdf`, { responseType: 'blob' }),

  getDelayReportLogs: (params) => api.get('/hod/sheets/delay-report', { params }),
  getDelayReportById: (id) => api.get(`/hod/sheets/delay-report/${id}`),
  downloadDelayReportPDF: (id) => api.get(`/hod/sheets/delay-report/${id}/pdf`, { responseType: 'blob' }),

  getBreakdownLogs: (params) => api.get('/hod/sheets/breakdown-analysis', { params }),
  getBreakdownById: (id) => api.get(`/hod/sheets/breakdown-analysis/${id}`),
  downloadBreakdownPDF: (id) => api.get(`/hod/sheets/breakdown-analysis/${id}/pdf`, { responseType: 'blob' }),

  getRollChangeLogs: (params) => api.get('/hod/sheets/roll-change-activity', { params }),
  getRollChangeById: (id) => api.get(`/hod/sheets/roll-change-activity/${id}`),
  downloadRollChangePDF: (id) => api.get(`/hod/sheets/roll-change-activity/${id}/pdf`, { responseType: 'blob' }),
};

/* =============================
   MODULES API
============================= */
export const modulesAPI = {
  getAll: () => api.get('/modules'),
  create: (data) => api.post('/modules', data),
  update: (id, data) => api.put(`/modules/${id}`, data),
  delete: (id) => api.delete(`/modules/${id}`),
};

export const notificationAPI = {
  getAll:      ()           => api.get('/notifications'),
  markRead:    (id)         => api.patch(`/notifications/${id}/read`),
  markAllRead: ()           => api.patch('/notifications/read-all'),
  saveToken:   (token)      => api.post('/notifications/token', { token }),
  removeToken: (token)      => api.delete('/notifications/token', { data: { token } }),
  send:        (data)       => api.post('/notifications/send', data),
};

export default api;
