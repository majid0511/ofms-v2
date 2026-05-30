// routes/index.js — OFMS v2 Multi-Org Routes

const express = require('express');
const router = express.Router();
const { authenticate, requireOrg, minRole, authorize, superAdminOnly } = require('../middleware/auth');

// ---- Auth ----
const auth = require('../controllers/authController');
router.post('/auth/login', auth.login);
router.post('/auth/register', auth.register);
router.get('/auth/me', authenticate, auth.me);
router.put('/auth/change-password', authenticate, auth.changePassword);
router.put('/auth/profile', authenticate, auth.updateProfile);

// ---- Organizations ----
const org = require('../controllers/orgController');
router.post('/organizations', authenticate, org.create);          // siapapun bisa buat org
router.get('/organizations/my', authenticate, org.myOrgs);
router.get('/org/:id', authenticate, requireOrg, org.getOne);
router.put('/org/:id', authenticate, requireOrg, minRole('admin'), org.update);
router.delete('/org/:id', authenticate, requireOrg, authorize('owner'), org.remove);

// Members
router.get('/org/:id/members', authenticate, requireOrg, minRole('member'), org.listMembers);
router.post('/org/:id/members', authenticate, requireOrg, minRole('admin'), org.addMember);
router.post('/org/:id/members/invite-new', authenticate, requireOrg, minRole('admin'), org.inviteNewMember);
router.put('/org/:id/members/:userId', authenticate, requireOrg, minRole('admin'), org.updateMemberRole);
router.delete('/org/:id/members/:userId', authenticate, requireOrg, minRole('admin'), org.removeMember);
router.post('/org/:id/members/:userId/transfer-ownership', authenticate, requireOrg, authorize('owner'), org.transferOwnership);

// WA Settings
const waSettings = require('../controllers/waSettingsController');
router.get('/org/:id/wa-settings', authenticate, requireOrg, minRole('admin'), waSettings.get);
router.put('/org/:id/wa-settings', authenticate, requireOrg, minRole('admin'), waSettings.upsert);
router.post('/org/:id/wa-settings/test', authenticate, requireOrg, minRole('admin'), waSettings.testSend);
router.get('/org/:id/wa-logs', authenticate, requireOrg, minRole('admin'), waSettings.getLogs);
router.delete('/org/:id/wa-logs', authenticate, requireOrg, authorize('owner'), waSettings.clearLogs);

// Broadcast WA (admin only)
const broadcast = require('../controllers/broadcastController');
router.get('/org/:id/broadcasts', authenticate, requireOrg, minRole('admin'), broadcast.getAll);
router.get('/org/:id/broadcasts/recipients', authenticate, requireOrg, minRole('admin'), broadcast.getRecipients);
router.post('/org/:id/broadcasts', authenticate, requireOrg, minRole('admin'), broadcast.send);
router.get('/org/:id/broadcasts/:broadcastId', authenticate, requireOrg, minRole('admin'), broadcast.getOne);

// ---- Transactions ----
const txn = require('../controllers/transactionController');
router.get('/transactions/summary/balance', authenticate, requireOrg, txn.balance);
router.get('/transactions/summary/monthly', authenticate, requireOrg, txn.monthlySummary);
router.get('/transactions', authenticate, requireOrg, txn.getAll);
router.get('/transactions/:id', authenticate, requireOrg, txn.getOne);
router.post('/transactions', authenticate, requireOrg, minRole('treasurer'), txn.create);
router.put('/transactions/:id', authenticate, requireOrg, minRole('treasurer'), txn.update);
router.delete('/transactions/:id', authenticate, requireOrg, minRole('treasurer'), txn.remove);

// ---- Categories ----
const cat = require('../controllers/categoryController');
router.get('/categories', authenticate, requireOrg, cat.getAll);
router.post('/categories', authenticate, requireOrg, minRole('treasurer'), cat.create);
router.put('/categories/:id', authenticate, requireOrg, minRole('treasurer'), cat.update);
router.delete('/categories/:id', authenticate, requireOrg, minRole('admin'), cat.remove);

// ---- Debts ----
const debt = require('../controllers/debtController');
router.get('/debts', authenticate, requireOrg, debt.getAll);
router.get('/debts/:id', authenticate, requireOrg, debt.getOne);
router.post('/debts', authenticate, requireOrg, minRole('treasurer'), debt.create);
router.put('/debts/:id', authenticate, requireOrg, minRole('treasurer'), debt.update);
router.delete('/debts/:id', authenticate, requireOrg, minRole('admin'), debt.remove);
router.post('/debts/:id/payments', authenticate, requireOrg, minRole('treasurer'), debt.addPayment);

// ---- Receivables ----
const recv = require('../controllers/receivableController');
router.get('/receivables', authenticate, requireOrg, recv.getAll);
router.get('/receivables/:id', authenticate, requireOrg, recv.getOne);
router.post('/receivables', authenticate, requireOrg, minRole('treasurer'), recv.create);
router.put('/receivables/:id', authenticate, requireOrg, minRole('treasurer'), recv.update);
router.delete('/receivables/:id', authenticate, requireOrg, minRole('admin'), recv.remove);
router.post('/receivables/:id/payments', authenticate, requireOrg, minRole('treasurer'), recv.addPayment);

// ---- Reports ----
const reportCtrl = require('../controllers/reportController');
router.get('/reports/monthly', authenticate, requireOrg, reportCtrl.monthly);
router.get('/reports/export/excel', authenticate, requireOrg, reportCtrl.exportExcel);
router.get('/reports/export/pdf', authenticate, requireOrg, reportCtrl.exportPDF);

// ---- Invoices ----
const invoice = require('../controllers/invoiceController');
router.get('/org/:id/invoices', authenticate, requireOrg, invoice.getAll);
router.get('/org/:id/invoices/:invId', authenticate, requireOrg, invoice.getOne);
router.post('/org/:id/invoices', authenticate, requireOrg, minRole('treasurer'), invoice.create);
router.put('/org/:id/invoices/:invId', authenticate, requireOrg, minRole('treasurer'), invoice.update);
router.delete('/org/:id/invoices/:invId', authenticate, requireOrg, minRole('admin'), invoice.remove);
router.get('/org/:id/invoices/:invId/pdf', authenticate, requireOrg, invoice.generatePDF);

// ---- Audit Logs ----
const auditLog = require('../controllers/auditLogController');
router.get('/audit-logs', authenticate, requireOrg, minRole('admin'), auditLog.getAll);
router.get('/audit-logs/stats', authenticate, requireOrg, minRole('admin'), auditLog.stats);
router.delete('/audit-logs/clear', authenticate, requireOrg, authorize('owner'), auditLog.clear);
router.get('/audit-logs/:id', authenticate, requireOrg, minRole('admin'), auditLog.getOne);

// ---- Super Admin ----
router.get('/super/organizations', authenticate, superAdminOnly, org.superListAll);

module.exports = router;
