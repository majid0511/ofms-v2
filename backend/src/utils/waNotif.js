// utils/waNotif.js — WhatsApp Notification Service
// Mendukung: Fonnte, Wablas, WhaCenter, Custom endpoint

const { pool } = require('../config/database');

// ============================================
// Format pesan WA (template per event)
// ============================================
const TEMPLATES = {
  'transaction.created': ({ orgName, type, amount, category, description, actor, date }) => `
🔔 *OFMS | ${orgName}*
━━━━━━━━━━━━━━━━
📌 *Transaksi Baru*
💰 Tipe: ${type === 'income' ? '📈 Pemasukan' : '📉 Pengeluaran'}
💵 Jumlah: *Rp ${formatNum(amount)}*
🏷️ Kategori: ${category}
📝 Keterangan: ${description || '-'}
📅 Tanggal: ${date}
👤 Oleh: ${actor}
━━━━━━━━━━━━━━━━
_Sistem OFMS — Jangan balas pesan ini_`.trim(),

  'debt.payment': ({ orgName, creditorName, amount, remaining, status, actor }) => `
🔔 *OFMS | ${orgName}*
━━━━━━━━━━━━━━━━
✅ *Pembayaran Hutang*
🏢 Kreditur: ${creditorName}
💵 Bayar: *Rp ${formatNum(amount)}*
📊 Sisa: Rp ${formatNum(remaining)}
🔖 Status: ${statusLabel(status)}
👤 Oleh: ${actor}
━━━━━━━━━━━━━━━━
_Sistem OFMS_`.trim(),

  'receivable.payment': ({ orgName, debtorName, amount, remaining, status, actor }) => `
🔔 *OFMS | ${orgName}*
━━━━━━━━━━━━━━━━
✅ *Pembayaran Piutang*
👤 Debitur: ${debtorName}
💵 Bayar: *Rp ${formatNum(amount)}*
📊 Sisa: Rp ${formatNum(remaining)}
🔖 Status: ${statusLabel(status)}
👤 Dicatat oleh: ${actor}
━━━━━━━━━━━━━━━━
_Sistem OFMS_`.trim(),

  'member.joined': ({ orgName, memberName, memberEmail, role, roleLabel, actor }) => `
🔔 *OFMS | ${orgName}*
━━━━━━━━━━━━━━━━
👥 *Anggota Baru Bergabung*
👤 Nama: ${memberName}
📧 Email: ${memberEmail}
🔖 Role: *${roleLabel}*
➕ Ditambahkan oleh: ${actor}
━━━━━━━━━━━━━━━━
_Sistem OFMS_`.trim(),

  'role.changed': ({ orgName, memberName, oldRole, newRole, actor, ROLE_LABELS }) => `
🔔 *OFMS | ${orgName}*
━━━━━━━━━━━━━━━━
🔄 *Perubahan Role*
👤 Anggota: ${memberName}
📤 Role lama: ${ROLE_LABELS[oldRole] || oldRole}
📥 Role baru: *${ROLE_LABELS[newRole] || newRole}*
👤 Diubah oleh: ${actor}
━━━━━━━━━━━━━━━━
_Sistem OFMS_`.trim(),

  'due.reminder': ({ orgName, type, counterparty, amount, remaining, dueDate, daysLeft }) => `
⚠️ *OFMS | ${orgName}*
━━━━━━━━━━━━━━━━
🔔 *Reminder Jatuh Tempo*
📋 Jenis: ${type === 'debt' ? '💳 Hutang' : '📥 Piutang'}
👤 ${type === 'debt' ? 'Kreditur' : 'Debitur'}: ${counterparty}
💵 Total: Rp ${formatNum(amount)}
📊 Sisa: *Rp ${formatNum(remaining)}*
📅 Jatuh tempo: ${dueDate}
⏰ ${daysLeft === 0 ? '*HARI INI!*' : daysLeft < 0 ? `*SUDAH LEWAT ${Math.abs(daysLeft)} hari!*` : `${daysLeft} hari lagi`}
━━━━━━━━━━━━━━━━
_Segera lakukan pembayaran — Sistem OFMS_`.trim(),
};

const ROLE_LABELS = { owner: 'Pemilik', admin: 'Admin', treasurer: 'Bendahara', member: 'Anggota', viewer: 'Penonton' };
const formatNum = (n) => parseFloat(n || 0).toLocaleString('id-ID');
const statusLabel = (s) => ({ unpaid: '❌ Belum Lunas', installment: '🔄 Cicilan', paid: '✅ Lunas' }[s] || s);

// ============================================
// Kirim via gateway
// ============================================
async function sendViaGateway(settings, number, message) {
  const { gateway_type, api_key, sender_number, custom_endpoint } = settings;

  // Normalize nomor: pastikan diawali 62, bukan 0
  const normalizedNumber = number.toString().replace(/\D/g, '').replace(/^0/, '62').replace(/^8/, '628');

  let url, body, headers;

  if (gateway_type === 'fonnte') {
    // Fonnte: https://fonnte.com/api
    url = 'https://api.fonnte.com/send';
    headers = { 'Authorization': api_key };
    body = { target: normalizedNumber, message, delay: '2', countryCode: '62' };

  } else if (gateway_type === 'wablas') {
    // Wablas: https://wablas.com
    url = 'https://one.wablas.com/api/send-message';
    headers = { 'Authorization': api_key };
    body = { phone: normalizedNumber, message };

  } else if (gateway_type === 'whacenter') {
    // WhaCenter
    url = 'https://app.whacenter.com/api/send';
    body = { device_id: sender_number, phone: normalizedNumber, message };
    headers = {};

  } else if (gateway_type === 'custom' && custom_endpoint) {
    url = custom_endpoint;
    headers = { 'Authorization': `Bearer ${api_key}`, 'Content-Type': 'application/json' };
    body = { phone: normalizedNumber, message, sender: sender_number };

  } else {
    throw new Error(`Gateway type '${gateway_type}' tidak dikenali`);
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });

  const result = await response.text();
  if (!response.ok) throw new Error(`Gateway error ${response.status}: ${result}`);
  return result;
}

// ============================================
// Core: ambil settings org, render template, kirim, log
// ============================================
async function sendNotif({ orgId, eventType, templateKey, templateData, actorWaNumber = null }) {
  let settings = null;
  try {
    // Load settings
    const [rows] = await pool.query(
      'SELECT * FROM wa_settings WHERE org_id = ? AND is_active = 1', [orgId]
    );
    if (!rows.length) return; // Notif belum diaktifkan
    settings = rows[0];

    // Cek toggle notif per jenis event
    const toggleMap = {
      'transaction.created': 'notif_transaction',
      'debt.payment': 'notif_debt_payment',
      'receivable.payment': 'notif_recv_payment',
      'member.joined': 'notif_member_join',
      'role.changed': 'notif_role_change',
      'due.reminder': 'notif_due_reminder',
    };
    const toggleKey = toggleMap[eventType];
    if (toggleKey && !settings[toggleKey]) return; // Dimatikan

    // Kumpulkan recipients
    const recipientSet = new Set();
    if (settings.recipient_numbers) {
      settings.recipient_numbers.split(',').map(n => n.trim()).filter(Boolean).forEach(n => recipientSet.add(n));
    }
    if (settings.notify_actor && actorWaNumber) recipientSet.add(actorWaNumber);
    if (!recipientSet.size) return; // Tidak ada penerima

    // Render pesan
    const template = TEMPLATES[templateKey];
    if (!template) throw new Error(`Template '${templateKey}' tidak ditemukan`);
    const message = template({ ...templateData, ROLE_LABELS });

    // Kirim ke semua recipient
    const results = [];
    for (const number of recipientSet) {
      try {
        const gwResponse = await sendViaGateway(settings, number, message);
        results.push({ number, ok: true, response: gwResponse });
      } catch (err) {
        results.push({ number, ok: false, error: err.message });
      }
    }

    const anyFailed = results.some(r => !r.ok);

    // Log ke DB
    await pool.query(
      `INSERT INTO wa_logs (org_id, event_type, recipients, message, status, error_message, gateway_response)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        orgId, eventType,
        [...recipientSet].join(','),
        message,
        anyFailed ? 'failed' : 'sent',
        anyFailed ? results.filter(r => !r.ok).map(r => `${r.number}: ${r.error}`).join('\n') : null,
        JSON.stringify(results.filter(r => r.ok).map(r => r.response)),
      ]
    );

  } catch (err) {
    console.error('[WA Notif Error]', eventType, err.message);
    // Log error tanpa crash
    try {
      await pool.query(
        `INSERT INTO wa_logs (org_id, event_type, recipients, message, status, error_message)
         VALUES (?, ?, ?, ?, 'failed', ?)`,
        [orgId, eventType, settings?.recipient_numbers || '', '', err.message]
      );
    } catch {}
  }
}

// ============================================
// Scheduler: cek jatuh tempo hutang & piutang
// Dipanggil dari server.js setiap hari pukul 08.00
// ============================================
async function runDueReminder() {
  console.log('[WA Scheduler] Menjalankan pengecekan jatuh tempo...');
  try {
    // Ambil semua org yang aktif notif jatuh tempo
    const [orgs] = await pool.query(
      `SELECT org_id FROM wa_settings WHERE is_active = 1 AND notif_due_reminder = 1`
    );

    for (const { org_id } of orgs) {
      const [orgRows] = await pool.query('SELECT name FROM organizations WHERE id = ?', [org_id]);
      const orgName = orgRows[0]?.name || 'Organisasi';

      // Cek hutang jatuh tempo H, H-1, H-3
      const [debts] = await pool.query(
        `SELECT d.*, DATEDIFF(d.due_date, CURDATE()) AS days_left
         FROM debts d
         WHERE d.org_id = ? AND d.status != 'paid' AND d.due_date IS NOT NULL
         AND DATEDIFF(d.due_date, CURDATE()) IN (0, 1, 3)`,
        [org_id]
      );

      for (const debt of debts) {
        await sendNotif({
          orgId: org_id, eventType: 'due.reminder', templateKey: 'due.reminder',
          templateData: {
            orgName, type: 'debt', counterparty: debt.creditor_name,
            amount: debt.total_amount, remaining: debt.remaining_amount,
            dueDate: new Date(debt.due_date).toLocaleDateString('id-ID'),
            daysLeft: debt.days_left,
          }
        });
      }

      // Cek piutang jatuh tempo
      const [recvs] = await pool.query(
        `SELECT r.*, DATEDIFF(r.due_date, CURDATE()) AS days_left
         FROM receivables r
         WHERE r.org_id = ? AND r.status != 'paid' AND r.due_date IS NOT NULL
         AND DATEDIFF(r.due_date, CURDATE()) IN (0, 1, 3)`,
        [org_id]
      );

      for (const recv of recvs) {
        await sendNotif({
          orgId: org_id, eventType: 'due.reminder', templateKey: 'due.reminder',
          templateData: {
            orgName, type: 'receivable', counterparty: recv.debtor_name,
            amount: recv.total_amount, remaining: recv.remaining_amount,
            dueDate: new Date(recv.due_date).toLocaleDateString('id-ID'),
            daysLeft: recv.days_left,
          }
        });
      }
    }

    console.log('[WA Scheduler] Selesai.');
  } catch (err) {
    console.error('[WA Scheduler Error]', err.message);
  }
}

module.exports = { sendNotif, runDueReminder };
