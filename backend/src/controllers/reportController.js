const { pool } = require('../config/database');
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');

exports.monthly = async (req, res) => {
  try {
    const { year = new Date().getFullYear(), month } = req.query;
    let where = 'WHERE t.org_id = ? AND YEAR(t.transaction_date) = ?';
    const params = [req.org.id, year];
    if (month) { where += ' AND MONTH(t.transaction_date) = ?'; params.push(month); }

    const [rows] = await pool.query(`
      SELECT t.*, c.name AS category_name, c.type AS category_type, u.name AS created_by_name
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      LEFT JOIN users u ON t.user_id = u.id
      ${where}
      ORDER BY t.transaction_date DESC`, params);

    const [summary] = await pool.query(`
      SELECT SUM(CASE WHEN t.type='income' THEN t.amount ELSE 0 END) AS total_income,
             SUM(CASE WHEN t.type='expense' THEN t.amount ELSE 0 END) AS total_expense
      FROM transactions t ${where}`, params);

    res.json({ success: true, data: { transactions: rows, summary: summary[0] } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.exportExcel = async (req, res) => {
  try {
    const { year = new Date().getFullYear(), month } = req.query;
    let where = 'WHERE t.org_id = ? AND YEAR(t.transaction_date) = ?';
    const params = [req.org.id, year];
    if (month) { where += ' AND MONTH(t.transaction_date) = ?'; params.push(month); }

    const [rows] = await pool.query(`SELECT t.transaction_date, t.type, t.amount, t.description, t.reference_no, c.name AS category_name FROM transactions t LEFT JOIN categories c ON t.category_id = c.id ${where} ORDER BY t.transaction_date`, params);

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Laporan');
    ws.columns = [
      { header: 'Tanggal', key: 'transaction_date', width: 15 },
      { header: 'Tipe', key: 'type', width: 10 },
      { header: 'Kategori', key: 'category_name', width: 20 },
      { header: 'Jumlah', key: 'amount', width: 18 },
      { header: 'Keterangan', key: 'description', width: 30 },
      { header: 'No. Referensi', key: 'reference_no', width: 20 },
    ];
    ws.getRow(1).font = { bold: true };
    rows.forEach(r => ws.addRow(r));

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=laporan-${year}${month ? '-' + month : ''}.xlsx`);
    await wb.xlsx.write(res);
    res.end();
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.exportPDF = async (req, res) => {
  try {
    const { year = new Date().getFullYear(), month } = req.query;
    let where = 'WHERE t.org_id = ? AND YEAR(t.transaction_date) = ?';
    const params = [req.org.id, year];
    if (month) { where += ' AND MONTH(t.transaction_date) = ?'; params.push(month); }

    const [rows] = await pool.query(`SELECT t.transaction_date, t.type, t.amount, t.description, c.name AS category_name FROM transactions t LEFT JOIN categories c ON t.category_id = c.id ${where} ORDER BY t.transaction_date`, params);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=laporan.pdf`);

    const doc = new PDFDocument({ margin: 50 });
    doc.pipe(res);
    doc.fontSize(18).text(`${req.org.name} — Laporan Keuangan ${month ? `${month}/` : ''}${year}`, { align: 'center' });
    doc.moveDown();
    rows.forEach(r => {
      doc.fontSize(10).text(`${r.transaction_date} | ${r.type.toUpperCase()} | ${r.category_name} | Rp${parseFloat(r.amount).toLocaleString('id-ID')} | ${r.description || '-'}`);
    });
    doc.end();
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
