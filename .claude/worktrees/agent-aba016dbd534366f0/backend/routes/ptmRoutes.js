const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const PtmController = require('../controllers/ptmController');

router.use(authenticateToken);

router.get('/dashboard', PtmController.getDashboardStats);
router.get('/templates', PtmController.getTemplates);
router.get('/templates/:id', PtmController.getTemplateById);
router.post('/templates', PtmController.createTemplate);
router.put('/templates/:id', PtmController.updateTemplate);
router.post('/templates/:id/items', PtmController.addTemplateItem);
router.put('/templates/:id/items/:itemId', PtmController.updateTemplateItem);
router.delete('/templates/:id/items/:itemId', PtmController.deleteTemplateItem);
router.get('/logs', PtmController.getLogs);
router.get('/logs/:id', PtmController.getLogById);
router.post('/logs', PtmController.createLog);
router.get('/monthly-register/:templateId', PtmController.getMonthlyRegister);
router.get('/breakdown', PtmController.getBreakdownLogs);
router.get('/breakdown-reasons', PtmController.getBreakdownReasons);
router.get('/breakdown/:id', PtmController.getBreakdownLogById);
router.post('/breakdown', PtmController.createBreakdownLog);

module.exports = router;
