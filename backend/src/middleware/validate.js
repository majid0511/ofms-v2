// src/middleware/validate.js
// Middleware validasi input request menggunakan express-validator

const { validationResult, body } = require('express-validator');

// Handler umum untuk cek hasil validasi
exports.handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(e => ({ field: e.path, message: e.msg }))
    });
  }
  next();
};

// ---- Validasi Login ----
exports.loginRules = [
  body('email').isEmail().withMessage('Email tidak valid'),
  body('password').notEmpty().withMessage('Password wajib diisi'),
];

// ---- Validasi Transaksi ----
exports.transactionRules = [
  body('category_id').isInt({ min: 1 }).withMessage('Kategori wajib dipilih'),
  body('type').isIn(['income', 'expense']).withMessage('Jenis transaksi tidak valid'),
  body('amount').isFloat({ min: 1 }).withMessage('Jumlah harus lebih dari 0'),
  body('transaction_date').isDate().withMessage('Tanggal tidak valid'),
];

// ---- Validasi Hutang / Piutang ----
exports.debtRules = [
  body('creditor_name').notEmpty().withMessage('Nama kreditur wajib diisi'),
  body('total_amount').isFloat({ min: 1 }).withMessage('Jumlah harus lebih dari 0'),
];

exports.receivableRules = [
  body('debtor_name').notEmpty().withMessage('Nama debitur wajib diisi'),
  body('total_amount').isFloat({ min: 1 }).withMessage('Jumlah harus lebih dari 0'),
];

// ---- Validasi Pembayaran ----
exports.paymentRules = [
  body('amount').isFloat({ min: 1 }).withMessage('Jumlah bayar harus lebih dari 0'),
  body('payment_date').isDate().withMessage('Tanggal bayar tidak valid'),
];

// ---- Validasi Kategori ----
exports.categoryRules = [
  body('name').notEmpty().withMessage('Nama kategori wajib diisi'),
  body('type').isIn(['income', 'expense']).withMessage('Jenis kategori tidak valid'),
];

// ---- Validasi Register User ----
exports.registerRules = [
  body('name').notEmpty().withMessage('Nama wajib diisi'),
  body('email').isEmail().withMessage('Email tidak valid'),
  body('password').isLength({ min: 6 }).withMessage('Password minimal 6 karakter'),
  body('role').optional().isIn(['admin', 'treasurer', 'member']).withMessage('Role tidak valid'),
];
