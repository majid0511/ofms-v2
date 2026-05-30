// controllers/broadcastController.js — WA Broadcast (admin only)

const { pool } = require('../config/database');

async function sendOne(settings, number, message) {
  const num = number.toString().replace(/\D/g, '').replace(/^0/, '62').replace(/^8/, '628');
  let url, body, headers = {};

  if (settings.gateway_type === 'fonnte') {
    url = 'https://api.fonnte.com/send';
    headers = { Authorization: settings.api_key };
    body = { target: num, message, delay: '3', countryCode: '62' };
  } else if (settings.gateway_type === 'wablas') {
    url = 'https://one.wablas.com/api/send-message';
    headers = { Authorization: settings.api_key };
    body = { phone: num, message };
  } else if (settings.gateway_type === 'whacenter') {
    url = 'https://app.whacenter.com/api/send';
    body = { device_id: settings.sender_number, phone: num, message };
  } else if (settings.gateway_type === 'custom' && settings.custom_endpoint) {
    url = settings.custom_endpoint;
    headers = { Authorization: `Bearer ${settings.api_key}` };
    body = { phone: num, message };
  } else {
    throw new Error('Gateway tidak dikonfigurasi');
  }

  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  if (!resp.ok) throw new Error(`Gateway ${resp.status}`);
  return await resp.text();
}

// GET /api/org/:id/broadcasts
exports.getAll = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT b.*, u.name AS created_by_name
       FROM wa_broadcasts b LEFT JOIN users u ON b.created_by = u.id
       WHERE b.org_id = ? ORDER BY b.sent_at DESC LIMIT 50`,
      [req.org.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// GET /api/org/:id/broadcasts/recipients
exports.getRecipients = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.email, u.wa_number, om.role
       FROM org_members om JOIN users u ON om.user_id = u.id
       WHERE om.org_id = ?
       ORDER BY FIELD(om.role,'owner','admin','treasurer','member','viewer'), u.name`,
      [req.org.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// POST /api/org/:id/broadcasts
exports.send = async (req, res) => {
  const { title, message, recipient_numbers } = req.body;
  if (!message?.trim()) return res.status(400).json({ success: false, message: 'Pesan tidak boleh kosong' });
  if (!recipient_numbers?.length) return res.status(400).json({ success: false, message: 'Pilih minimal satu penerima' });

  try {
    const [settings] = await pool.query(
      'SELECT * FROM wa_settings WHERE org_id = ? AND is_active = 1', [req.org.id]
    );
    if (!settings.length || !settings[0].api_key)
      return res.status(400).json({ success: false, message: 'Konfigurasi WA belum aktif. Aktifkan di menu Notif WhatsApp.' });

    const cfg = settings[0];
    const [result] = await pool.query(
      `INSERT INTO wa_broadcasts (org_id, created_by, title, message, recipients, status)
       VALUES (?, ?, ?, ?, ?, 'sending')`,
      [req.org.id, req.user.id, title || 'Broadcast', message, JSON.stringify(recipient_numbers)]
    );
    const broadcastId = result.insertId;

    // Kirim response dulu, proses di background
    res.json({ success: true, message: 'Broadcast sedang dikirim...', data: { id: broadcastId, total: recipient_numbers.length } });

    let sent = 0, failed = 0;
    const orgName = req.org.name;
    const fullMessage = `📢 *Broadcast dari ${orgName}*\n━━━━━━━━━━━━━━━━\n${message}\n━━━━━━━━━━━━━━━━\n_${new Date().toLocaleString('id-ID')}_`;

    for (const r of recipient_numbers) {
      try {
        await sendOne(cfg, r.number, fullMessage);
        sent++;
        await new Promise(resolve => setTimeout(resolve, 2000));
      } catch { failed++; }
    }

    await pool.query(
      'UPDATE wa_broadcasts SET total_sent=?, total_fail=?, status=? WHERE id=?',
      [sent, failed, failed === recipient_numbers.length ? 'failed' : 'done', broadcastId]
    );
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/org/:id/broadcasts/:broadcastId
exports.getOne = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM wa_broadcasts WHERE id = ? AND org_id = ?',
      [req.params.broadcastId, req.org.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Broadcast tidak ditemukan' });
    res.json({ success: true, data: rows[0] });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
