// controllers/invoiceController.js

const { pool } = require('../config/database');
const PDFDocument = require('pdfkit');

async function generateInvoiceNumber(orgId) {
  const now = new Date();
  const prefix = `INV-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [rows] = await pool.query(
    'SELECT COUNT(*) as c FROM invoices WHERE org_id = ? AND invoice_number LIKE ?',
    [orgId, `${prefix}%`]
  );
  return `${prefix}-${String(rows[0].c + 1).padStart(4, '0')}`;
}

exports.getAll = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const params = [req.org.id];
    let where = 'WHERE i.org_id = ?';
    if (status) { where += ' AND i.status = ?'; params.push(status); }
    if (search) { where += ' AND (i.client_name LIKE ? OR i.invoice_number LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }

    const [rows] = await pool.query(
      `SELECT i.*, u.name AS created_by_name,
              (SELECT SUM(subtotal) FROM invoice_items WHERE invoice_id = i.id) AS total_amount
       FROM invoices i LEFT JOIN users u ON i.created_by = u.id
       ${where} ORDER BY i.created_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );
    const [count] = await pool.query(`SELECT COUNT(*) as total FROM invoices i ${where}`, params);
    res.json({ success: true, data: rows, pagination: { total: count[0].total, page: parseInt(page), totalPages: Math.ceil(count[0].total / limit) } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.getOne = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT i.*, u.name AS created_by_name,
              (SELECT SUM(subtotal) FROM invoice_items WHERE invoice_id = i.id) AS total_amount
       FROM invoices i LEFT JOIN users u ON i.created_by = u.id
       WHERE i.id = ? AND i.org_id = ?`,
      [req.params.invId, req.org.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Invoice tidak ditemukan' });
    const [items] = await pool.query('SELECT * FROM invoice_items WHERE invoice_id = ?', [rows[0].id]);
    res.json({ success: true, data: { ...rows[0], items } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.create = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { client_name, client_email, client_address, client_phone, issue_date, due_date, notes, receivable_id, items } = req.body;
    if (!items?.length) return res.status(400).json({ success: false, message: 'Minimal satu item' });

    const invoiceNumber = await generateInvoiceNumber(req.org.id);
    const [result] = await conn.query(
      `INSERT INTO invoices (org_id, invoice_number, receivable_id, client_name, client_email, client_address, client_phone, issue_date, due_date, notes, created_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [req.org.id, invoiceNumber, receivable_id || null, client_name, client_email, client_address, client_phone, issue_date, due_date || null, notes, req.user.id]
    );
    for (const item of items) {
      await conn.query(
        'INSERT INTO invoice_items (invoice_id, description, qty, unit_price) VALUES (?,?,?,?)',
        [result.insertId, item.description, item.qty, item.unit_price]
      );
    }
    await conn.commit();
    res.status(201).json({ success: true, message: 'Invoice dibuat', data: { id: result.insertId, invoice_number: invoiceNumber } });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: err.message });
  } finally { conn.release(); }
};

exports.update = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { client_name, client_email, client_address, client_phone, issue_date, due_date, notes, status, items } = req.body;
    const [ex] = await conn.query('SELECT id FROM invoices WHERE id = ? AND org_id = ?', [req.params.invId, req.org.id]);
    if (!ex.length) return res.status(404).json({ success: false, message: 'Invoice tidak ditemukan' });

    await conn.query(
      `UPDATE invoices SET client_name=?, client_email=?, client_address=?, client_phone=?, issue_date=?, due_date=?, notes=?, status=? WHERE id=?`,
      [client_name, client_email, client_address, client_phone, issue_date, due_date, notes, status, req.params.invId]
    );
    if (items?.length) {
      await conn.query('DELETE FROM invoice_items WHERE invoice_id = ?', [req.params.invId]);
      for (const item of items) {
        await conn.query('INSERT INTO invoice_items (invoice_id, description, qty, unit_price) VALUES (?,?,?,?)',
          [req.params.invId, item.description, item.qty, item.unit_price]);
      }
    }
    await conn.commit();
    res.json({ success: true, message: 'Invoice diperbarui' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: err.message });
  } finally { conn.release(); }
};

exports.remove = async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM invoices WHERE id = ? AND org_id = ?', [req.params.invId, req.org.id]);
    if (!result.affectedRows) return res.status(404).json({ success: false, message: 'Invoice tidak ditemukan' });
    res.json({ success: true, message: 'Invoice dihapus' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.generatePDF = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT i.*, o.name AS org_name, o.currency
       FROM invoices i JOIN organizations o ON i.org_id = o.id
       WHERE i.id = ? AND i.org_id = ?`,
      [req.params.invId, req.org.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Invoice tidak ditemukan' });
    const inv = rows[0];
    const [items] = await pool.query('SELECT * FROM invoice_items WHERE invoice_id = ?', [inv.id]);
    const total = items.reduce((s, i) => s + parseFloat(i.subtotal), 0);
    const fmt = (n) => parseFloat(n || 0).toLocaleString('id-ID');

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=invoice-${inv.invoice_number}.pdf`);

    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    doc.pipe(res);

    // Header
    doc.fontSize(22).font('Helvetica-Bold').text(inv.org_name, 50, 50);
    doc.fontSize(10).font('Helvetica').fillColor('#666').text('Organization Finance Management System', 50, 78);
    doc.fontSize(28).font('Helvetica-Bold').fillColor('#1a2540').text('INVOICE', 400, 50, { align: 'right' });
    doc.fontSize(11).font('Helvetica').fillColor('#444')
      .text(`No: ${inv.invoice_number}`, 400, 85, { align: 'right' })
      .text(`Tanggal: ${new Date(inv.issue_date).toLocaleDateString('id-ID')}`, 400, 100, { align: 'right' });
    if (inv.due_date) doc.text(`Jatuh Tempo: ${new Date(inv.due_date).toLocaleDateString('id-ID')}`, 400, 115, { align: 'right' });

    doc.moveTo(50, 140).lineTo(545, 140).strokeColor('#e2e8f0').stroke();

    // Bill To
    doc.fontSize(9).font('Helvetica-Bold').fillColor('#888').text('TAGIHAN KEPADA:', 50, 155);
    doc.fontSize(12).font('Helvetica-Bold').fillColor('#1a2540').text(inv.client_name, 50, 170);
    doc.fontSize(10).font('Helvetica').fillColor('#444');
    if (inv.client_email) doc.text(inv.client_email, 50, 186);
    if (inv.client_phone) doc.text(inv.client_phone, 50, 200);
    if (inv.client_address) doc.text(inv.client_address, 50, 214, { width: 200 });

    // Status badge
    const statusColors = { draft: '#94a3b8', sent: '#3b82f6', paid: '#10b981', cancelled: '#ef4444' };
    const statusLabels = { draft: 'DRAFT', sent: 'TERKIRIM', paid: 'LUNAS', cancelled: 'BATAL' };
    doc.roundedRect(400, 155, 100, 28, 6).fill(statusColors[inv.status] || '#94a3b8');
    doc.fontSize(11).font('Helvetica-Bold').fillColor('white')
      .text(statusLabels[inv.status] || inv.status, 400, 163, { width: 100, align: 'center' });

    // Items table
    const tableTop = 280;
    doc.rect(50, tableTop, 495, 28).fill('#1a2540');
    doc.fontSize(9).font('Helvetica-Bold').fillColor('white')
      .text('DESKRIPSI', 60, tableTop + 10)
      .text('QTY', 340, tableTop + 10, { width: 50, align: 'right' })
      .text('HARGA SATUAN', 390, tableTop + 10, { width: 80, align: 'right' })
      .text('SUBTOTAL', 470, tableTop + 10, { width: 70, align: 'right' });

    let y = tableTop + 28;
    items.forEach((item, i) => {
      if (i % 2 === 0) doc.rect(50, y, 495, 26).fill('#f8fafc');
      doc.fontSize(9).font('Helvetica').fillColor('#1a2540')
        .text(item.description, 60, y + 8, { width: 270 })
        .text(fmt(item.qty), 340, y + 8, { width: 50, align: 'right' })
        .text(`${inv.currency} ${fmt(item.unit_price)}`, 390, y + 8, { width: 80, align: 'right' })
        .text(`${inv.currency} ${fmt(item.subtotal)}`, 470, y + 8, { width: 70, align: 'right' });
      y += 26;
    });

    doc.moveTo(50, y + 10).lineTo(545, y + 10).strokeColor('#e2e8f0').stroke();
    doc.rect(370, y + 15, 175, 36).fill('#1a2540');
    doc.fontSize(10).font('Helvetica-Bold').fillColor('white')
      .text('TOTAL', 380, y + 25)
      .text(`${inv.currency} ${fmt(total)}`, 380, y + 25, { width: 155, align: 'right' });

    if (inv.notes) {
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#888').text('CATATAN:', 50, y + 65);
      doc.fontSize(9).font('Helvetica').fillColor('#444').text(inv.notes, 50, y + 78, { width: 300 });
    }

    doc.fontSize(8).fillColor('#aaa').text('Dokumen ini dibuat secara otomatis oleh OFMS v2', 50, 770, { align: 'center', width: 495 });
    doc.end();
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
