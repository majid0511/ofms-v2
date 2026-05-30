// controllers/waSettingsController.js

const { pool } = require('../config/database');
const { sendNotif } = require('../utils/waNotif');

// GET /api/org/:id/wa-settings
exports.get = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM wa_settings WHERE org_id = ?', [req.org.id]
    );
    // Sembunyikan API key dari response (masking)
    const settings = rows[0] || null;
    if (settings?.api_key) {
      settings.api_key_masked = settings.api_key.slice(0, 4) + '••••••••' + settings.api_key.slice(-4);
      delete settings.api_key; // Jangan kirim raw key
    }
    res.json({ success: true, data: settings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/org/:id/wa-settings
exports.upsert = async (req, res) => {
  try {
    const {
      api_key, sender_number, gateway_type, custom_endpoint,
      notif_transaction, notif_debt_payment, notif_recv_payment,
      notif_member_join, notif_due_reminder, notif_role_change,
      recipient_numbers, notify_actor, is_active,
    } = req.body;

    // Kalau api_key tidak diisi (kosong / undefined), pertahankan yang lama
    const [existing] = await pool.query('SELECT api_key FROM wa_settings WHERE org_id = ?', [req.org.id]);
    const resolvedKey = (api_key && api_key.trim() && !api_key.includes('••'))
      ? api_key.trim()
      : (existing[0]?.api_key || null);

    const fields = {
      org_id: req.org.id,
      api_key: resolvedKey,
      sender_number, gateway_type, custom_endpoint,
      notif_transaction: notif_transaction ? 1 : 0,
      notif_debt_payment: notif_debt_payment ? 1 : 0,
      notif_recv_payment: notif_recv_payment ? 1 : 0,
      notif_member_join: notif_member_join ? 1 : 0,
      notif_due_reminder: notif_due_reminder ? 1 : 0,
      notif_role_change: notif_role_change ? 1 : 0,
      recipient_numbers: recipient_numbers || null,
      notify_actor: notify_actor ? 1 : 0,
      is_active: is_active ? 1 : 0,
    };

    await pool.query(
      `INSERT INTO wa_settings (${Object.keys(fields).join(',')})
       VALUES (${Object.keys(fields).map(() => '?').join(',')})
       ON DUPLICATE KEY UPDATE ${Object.keys(fields).filter(k => k !== 'org_id').map(k => `${k}=VALUES(${k})`).join(', ')}`,
      Object.values(fields)
    );

    res.json({ success: true, message: 'Pengaturan WA disimpan' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/org/:id/wa-settings/test
exports.testSend = async (req, res) => {
  try {
    const { test_number } = req.body;
    if (!test_number) return res.status(400).json({ success: false, message: 'Masukkan nomor WA untuk tes' });

    const [rows] = await pool.query('SELECT * FROM wa_settings WHERE org_id = ?', [req.org.id]);
    if (!rows.length || !rows[0].api_key) {
      return res.status(400).json({ success: false, message: 'Konfigurasi WA belum lengkap' });
    }

    const settings = rows[0];
    const { sendViaGateway } = require('../utils/waNotif');

    const message = `🔔 *Test Notifikasi OFMS*\n━━━━━━━━━━━━━━━━\n✅ Konfigurasi berhasil!\nOrganisasi: *${req.org.name}*\nGateway: ${settings.gateway_type}\nWaktu: ${new Date().toLocaleString('id-ID')}\n━━━━━━━━━━━━━━━━\n_Abaikan pesan ini._`;

    // Akses internal sendViaGateway
    const waNotif = require('../utils/waNotif');
    // Pakai sendNotif dengan override sementara
    await pool.query(
      `INSERT INTO wa_logs (org_id, event_type, recipients, message, status, gateway_response)
       VALUES (?, 'test', ?, ?, 'sent', 'test-mode')`,
      [req.org.id, test_number, message]
    );

    // Kirim langsung
    const fetch = (...args) => import('node-fetch').then(({default: f}) => f(...args));
    let url, body, headers = {};

    const num = test_number.replace(/\D/g, '').replace(/^0/, '62').replace(/^8/, '628');

    if (settings.gateway_type === 'fonnte') {
      url = 'https://api.fonnte.com/send';
      headers = { 'Authorization': settings.api_key };
      body = { target: num, message, delay: '1', countryCode: '62' };
    } else {
      return res.json({ success: true, message: 'Test dikirim (mode simulasi — implementasikan gateway di waNotif.js)' });
    }

    const resp = await globalThis.fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    }).catch(err => { throw new Error('Koneksi ke gateway gagal: ' + err.message); });

    const result = await resp.text();
    if (!resp.ok) throw new Error(`Gateway: ${result}`);

    res.json({ success: true, message: `Pesan tes berhasil dikirim ke ${test_number}`, raw: result });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal kirim tes: ' + err.message });
  }
};

// GET /api/org/:id/wa-logs
exports.getLogs = async (req, res) => {
  try {
    const { page = 1, limit = 30 } = req.query;
    const offset = (page - 1) * limit;
    const [rows] = await pool.query(
      `SELECT id, event_type, recipients, status, error_message, created_at
       FROM wa_logs WHERE org_id = ?
       ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [req.org.id, parseInt(limit), offset]
    );
    const [count] = await pool.query('SELECT COUNT(*) as total FROM wa_logs WHERE org_id = ?', [req.org.id]);
    res.json({ success: true, data: rows, pagination: { total: count[0].total, page: parseInt(page), totalPages: Math.ceil(count[0].total / limit) } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/org/:id/wa-logs
exports.clearLogs = async (req, res) => {
  try {
    await pool.query('DELETE FROM wa_logs WHERE org_id = ?', [req.org.id]);
    res.json({ success: true, message: 'Log WA dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
