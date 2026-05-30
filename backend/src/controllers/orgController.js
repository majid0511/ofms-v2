// controllers/orgController.js — Organization & Member Management

const bcrypt = require('bcrypt');
const { pool } = require('../config/database');
const { writeLog } = require('../utils/auditLog');

// Slugify helper
const slugify = (str) => str.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// POST /api/organizations — create new org
exports.create = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { name, description, currency = 'IDR' } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Name required' });

    let slug = slugify(name);
    const [existing] = await conn.query('SELECT id FROM organizations WHERE slug LIKE ?', [`${slug}%`]);
    if (existing.length) slug = `${slug}-${Date.now()}`;

    const [result] = await conn.query(
      'INSERT INTO organizations (name, slug, description, currency, created_by) VALUES (?, ?, ?, ?, ?)',
      [name, slug, description, currency, req.user.id]
    );
    const orgId = result.insertId;

    // Creator becomes owner
    await conn.query(
      'INSERT INTO org_members (org_id, user_id, role) VALUES (?, ?, ?)',
      [orgId, req.user.id, 'owner']
    );

    // Seed default categories
    const defaultCats = [
      ['Iuran Anggota', 'income', '#10b981', 'dollar-sign'],
      ['Donasi', 'income', '#3b82f6', 'heart'],
      ['Sponsor', 'income', '#8b5cf6', 'briefcase'],
      ['Operasional', 'expense', '#ef4444', 'settings'],
      ['Konsumsi', 'expense', '#f59e0b', 'coffee'],
      ['Perlengkapan', 'expense', '#ec4899', 'package'],
      ['Transport', 'expense', '#14b8a6', 'truck'],
      ['Lain-lain', 'expense', '#94a3b8', 'more-horizontal'],
    ];
    for (const [catName, type, color, icon] of defaultCats) {
      await conn.query(
        'INSERT INTO categories (org_id, name, type, color, icon, created_by) VALUES (?, ?, ?, ?, ?, ?)',
        [orgId, catName, type, color, icon, req.user.id]
      );
    }

    await conn.commit();
    await writeLog({ req, orgId, action: 'CREATE', module: 'organizations', targetId: orgId, description: `Buat organisasi: ${name}` });

    res.status(201).json({ success: true, message: 'Organization created', data: { id: orgId, name, slug, currency } });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
};

// GET /api/organizations/my — list user's orgs
exports.myOrgs = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT o.id, o.name, o.slug, o.description, o.logo, o.currency, o.is_active,
              om.role, o.created_at,
              (SELECT COUNT(*) FROM org_members WHERE org_id = o.id) AS member_count
       FROM organizations o
       JOIN org_members om ON o.id = om.org_id
       WHERE om.user_id = ?
       ORDER BY o.name`,
      [req.user.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/org/:id — org detail
exports.getOne = async (req, res) => {
  try {
    const [members] = await pool.query(
      `SELECT u.id, u.name, u.email, u.avatar, om.role, om.joined_at
       FROM org_members om JOIN users u ON om.user_id = u.id
       WHERE om.org_id = ?
       ORDER BY FIELD(om.role,'owner','admin','treasurer','member','viewer'), u.name`,
      [req.org.id]
    );
    res.json({ success: true, data: { ...req.org, orgRole: req.orgRole, members } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/org/:id — update org settings
exports.update = async (req, res) => {
  try {
    const { name, description, currency, logo } = req.body;
    await pool.query(
      'UPDATE organizations SET name=?, description=?, currency=?, logo=? WHERE id=?',
      [name, description, currency, logo, req.org.id]
    );
    await writeLog({ req, orgId: req.org.id, action: 'UPDATE', module: 'organizations', targetId: req.org.id, description: 'Update org settings' });
    res.json({ success: true, message: 'Organization updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/org/:id — delete org (owner/super_admin only)
exports.remove = async (req, res) => {
  try {
    await pool.query('UPDATE organizations SET is_active = 0 WHERE id = ?', [req.org.id]);
    await writeLog({ req, orgId: req.org.id, action: 'DELETE', module: 'organizations', targetId: req.org.id, description: `Hapus org: ${req.org.name}` });
    res.json({ success: true, message: 'Organization deactivated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ---- MEMBERS ----

// GET /api/org/:id/members
exports.listMembers = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.email, u.avatar, u.is_active, om.role, om.joined_at
       FROM org_members om JOIN users u ON om.user_id = u.id
       WHERE om.org_id = ?
       ORDER BY FIELD(om.role,'owner','admin','treasurer','member','viewer'), u.name`,
      [req.org.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/org/:id/members — add existing user by email
exports.addMember = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { email, role = 'member' } = req.body;

    // Find user
    const [users] = await conn.query('SELECT id, name, email FROM users WHERE email = ? AND is_active = 1', [email]);
    if (!users.length) return res.status(404).json({ success: false, message: 'User with that email not found' });

    const targetUser = users[0];
    const [existing] = await conn.query('SELECT id FROM org_members WHERE org_id = ? AND user_id = ?', [req.org.id, targetUser.id]);
    if (existing.length) return res.status(400).json({ success: false, message: 'User is already a member' });

    // Can't assign owner via this endpoint
    const safeRole = role === 'owner' ? 'admin' : role;

    await conn.query(
      'INSERT INTO org_members (org_id, user_id, role, invited_by) VALUES (?, ?, ?, ?)',
      [req.org.id, targetUser.id, safeRole, req.user.id]
    );
    await conn.commit();
    await writeLog({ req, orgId: req.org.id, action: 'ADD_MEMBER', module: 'members', targetId: targetUser.id, description: `Tambah anggota: ${targetUser.name} sebagai ${safeRole}` });

    // WA Notif
    try {
      const { sendNotif } = require('../utils/waNotif');
      const ROLE_LABELS = { owner:'Pemilik', admin:'Admin', treasurer:'Bendahara', member:'Anggota', viewer:'Penonton' };
      await sendNotif({
        orgId: req.org.id, eventType: 'member.joined', templateKey: 'member.joined',
        templateData: {
          orgName: req.org.name, memberName: targetUser.name, memberEmail: targetUser.email,
          role: safeRole, roleLabel: ROLE_LABELS[safeRole], actor: req.user?.name,
        },
      });
    } catch (e) { console.error('[WA member]', e.message); }

    res.status(201).json({ success: true, message: 'Member added', data: { ...targetUser, role: safeRole } });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
};

// POST /api/org/:id/members/invite-new — create new user and add to org
exports.inviteNewMember = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { name, email, password, wa_number, role = 'member' } = req.body;

    // Validation
    if (!name || !email || !password) 
      return res.status(400).json({ success: false, message: 'Name, email, and password required' });

    // Check if email exists
    const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length) 
      return res.status(400).json({ success: false, message: 'Email already registered' });

    // Hash password
    const hashed = await bcrypt.hash(password, 10);

    // Create user
    const [result] = await conn.query(
      'INSERT INTO users (name, email, password, wa_number) VALUES (?, ?, ?, ?)',
      [name, email, hashed, wa_number || null]
    );
    const newUserId = result.insertId;

    // Add to organization
    const safeRole = role === 'owner' ? 'admin' : role;
    await conn.query(
      'INSERT INTO org_members (org_id, user_id, role, invited_by) VALUES (?, ?, ?, ?)',
      [req.org.id, newUserId, safeRole, req.user.id]
    );

    await conn.commit();
    await writeLog({ 
      req, orgId: req.org.id, action: 'CREATE_AND_ADD_MEMBER', module: 'members', 
      targetId: newUserId, description: `Buat dan tambah anggota: ${name} sebagai ${safeRole}` 
    });

    // WA Notif
    try {
      const { sendNotif } = require('../utils/waNotif');
      const ROLE_LABELS = { owner:'Pemilik', admin:'Admin', treasurer:'Bendahara', member:'Anggota', viewer:'Penonton' };
      await sendNotif({
        orgId: req.org.id, eventType: 'member.joined', templateKey: 'member.joined',
        templateData: {
          orgName: req.org.name, memberName: name, memberEmail: email,
          role: safeRole, roleLabel: ROLE_LABELS[safeRole], actor: req.user?.name,
        },
      });
    } catch (e) { console.error('[WA member]', e.message); }

    res.status(201).json({ 
      success: true, message: 'Member created and added', 
      data: { id: newUserId, name, email, wa_number, role: safeRole } 
    });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
};

// PUT /api/org/:id/members/:userId — change role
exports.updateMemberRole = async (req, res) => {
  try {
    const { role } = req.body;
    const { userId } = req.params;

    // Can't change owner role unless you're the owner
    const [target] = await pool.query('SELECT role FROM org_members WHERE org_id = ? AND user_id = ?', [req.org.id, userId]);
    if (!target.length) return res.status(404).json({ success: false, message: 'Member not found' });

    if (target[0].role === 'owner' && req.orgRole !== 'owner' && !req.user.is_super_admin)
      return res.status(403).json({ success: false, message: 'Cannot change owner role' });

    const safeRole = (role === 'owner' && !req.user.is_super_admin) ? 'admin' : role;
    await pool.query('UPDATE org_members SET role = ? WHERE org_id = ? AND user_id = ?', [safeRole, req.org.id, userId]);
    await writeLog({ req, orgId: req.org.id, action: 'UPDATE_ROLE', module: 'members', targetId: userId, description: `Ubah role menjadi ${safeRole}` });

    res.json({ success: true, message: 'Role updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/org/:id/members/:userId — remove member
exports.removeMember = async (req, res) => {
  try {
    const { userId } = req.params;
    if (parseInt(userId) === req.user.id)
      return res.status(400).json({ success: false, message: 'Cannot remove yourself. Transfer ownership first.' });

    const [target] = await pool.query('SELECT role FROM org_members WHERE org_id = ? AND user_id = ?', [req.org.id, userId]);
    if (!target.length) return res.status(404).json({ success: false, message: 'Member not found' });
    if (target[0].role === 'owner')
      return res.status(403).json({ success: false, message: 'Cannot remove owner' });

    await pool.query('DELETE FROM org_members WHERE org_id = ? AND user_id = ?', [req.org.id, userId]);
    await writeLog({ req, orgId: req.org.id, action: 'REMOVE_MEMBER', module: 'members', targetId: userId, description: `Hapus anggota #${userId}` });

    res.json({ success: true, message: 'Member removed' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/org/:id/members/:userId/transfer-ownership
exports.transferOwnership = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { userId } = req.params;

    await conn.query('UPDATE org_members SET role = ? WHERE org_id = ? AND user_id = ?', ['admin', req.org.id, req.user.id]);
    await conn.query('UPDATE org_members SET role = ? WHERE org_id = ? AND user_id = ?', ['owner', req.org.id, userId]);
    await conn.commit();

    await writeLog({ req, orgId: req.org.id, action: 'TRANSFER_OWNERSHIP', module: 'organizations', targetId: userId, description: `Transfer kepemilikan ke user #${userId}` });
    res.json({ success: true, message: 'Ownership transferred' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
};

// GET /api/super/organizations — super admin: list all orgs
exports.superListAll = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT o.*, u.name AS owner_name,
              (SELECT COUNT(*) FROM org_members WHERE org_id = o.id) AS member_count,
              (SELECT COUNT(*) FROM transactions WHERE org_id = o.id) AS transaction_count
       FROM organizations o
       LEFT JOIN org_members om ON o.id = om.org_id AND om.role = 'owner'
       LEFT JOIN users u ON om.user_id = u.id
       ORDER BY o.created_at DESC`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
