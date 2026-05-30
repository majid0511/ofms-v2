// controllers/authController.js

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');
const { writeLog } = require('../utils/auditLog');

const generateToken = (user) =>
  jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

// POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email and password required' });

    const [rows] = await pool.query(
      'SELECT * FROM users WHERE email = ? AND is_active = 1', [email]
    );
    if (!rows.length) return res.status(401).json({ success: false, message: 'Invalid email or password' });

    const user = rows[0];
    if (!await bcrypt.compare(password, user.password))
      return res.status(401).json({ success: false, message: 'Invalid email or password' });

    // Load user's organizations with their roles
    const [orgs] = await pool.query(
      `SELECT o.id, o.name, o.slug, o.logo, o.currency, om.role
       FROM organizations o
       JOIN org_members om ON o.id = om.org_id
       WHERE om.user_id = ? AND o.is_active = 1
       ORDER BY o.name`,
      [user.id]
    );

    const token = generateToken(user);
    await writeLog({ req, orgId: null, action: 'LOGIN', module: 'auth', targetId: user.id, description: `${user.name} login` });

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
          id: user.id, name: user.name, email: user.email,
          avatar: user.avatar, is_super_admin: !!user.is_super_admin
        },
        organizations: orgs
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/auth/me
exports.me = async (req, res) => {
  const [orgs] = await pool.query(
    `SELECT o.id, o.name, o.slug, o.logo, o.currency, om.role
     FROM organizations o JOIN org_members om ON o.id = om.org_id
     WHERE om.user_id = ? AND o.is_active = 1 ORDER BY o.name`,
    [req.user.id]
  );
  res.json({ success: true, data: { ...req.user, organizations: orgs } });
};

// POST /api/auth/register (public self-registration)
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length) return res.status(400).json({ success: false, message: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password) VALUES (?, ?, ?)', [name, email, hashed]
    );

    res.status(201).json({
      success: true, message: 'Registered successfully. Create or join an organization to get started.',
      data: { id: result.insertId, name, email }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/auth/change-password
exports.changePassword = async (req, res) => {
  try {
    const { current_password, new_password } = req.body;
    const [rows] = await pool.query('SELECT password FROM users WHERE id = ?', [req.user.id]);
    if (!await bcrypt.compare(current_password, rows[0].password))
      return res.status(400).json({ success: false, message: 'Current password incorrect' });

    const hashed = await bcrypt.hash(new_password, 10);
    await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashed, req.user.id]);
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/auth/profile
exports.updateProfile = async (req, res) => {
  try {
    const { name, avatar, wa_number } = req.body;
    await pool.query('UPDATE users SET name = ?, avatar = ?, wa_number = ? WHERE id = ?', [name, avatar, wa_number || null, req.user.id]);
    res.json({ success: true, message: 'Profile updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
