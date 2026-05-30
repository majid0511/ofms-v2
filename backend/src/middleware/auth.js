// middleware/auth.js — JWT + Org-scoped RBAC

const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');

// Role hierarchy levels (higher = more power)
const ROLE_LEVEL = {
  viewer: 0,
  member: 1,
  treasurer: 2,
  admin: 3,
  owner: 4,
  super_admin: 99,
};

const authenticate = async (req, res, next) => {
  try {
    const token = req.headers['authorization']?.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'Access token required' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const [rows] = await pool.query(
      'SELECT id, name, email, avatar, wa_number, is_active, is_super_admin FROM users WHERE id = ?',
      [decoded.id]
    );
    if (!rows.length || !rows[0].is_active)
      return res.status(401).json({ success: false, message: 'User not found or inactive' });

    req.user = rows[0];
    next();
  } catch (err) {
    const msg = err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token';
    return res.status(401).json({ success: false, message: msg });
  }
};

// Attach org context + member role to req
const requireOrg = async (req, res, next) => {
  try {
    const orgId = req.params.id || req.headers['x-org-id'] || req.query.org_id;
    if (!orgId) return res.status(400).json({ success: false, message: 'Organization ID required' });

    // Super admin bypasses membership check
    if (req.user.is_super_admin) {
      const [orgs] = await pool.query('SELECT * FROM organizations WHERE id = ? AND is_active = 1', [orgId]);
      if (!orgs.length) return res.status(404).json({ success: false, message: 'Organization not found' });
      req.org = orgs[0];
      req.orgRole = 'super_admin';
      req.orgRoleLevel = ROLE_LEVEL.super_admin;
      return next();
    }

    const [rows] = await pool.query(
      `SELECT o.*, om.role AS member_role
       FROM organizations o
       JOIN org_members om ON o.id = om.org_id
       WHERE o.id = ? AND om.user_id = ? AND o.is_active = 1`,
      [orgId, req.user.id]
    );

    if (!rows.length)
      return res.status(403).json({ success: false, message: 'Not a member of this organization' });

    req.org = rows[0];
    req.orgRole = rows[0].member_role;
    req.orgRoleLevel = ROLE_LEVEL[rows[0].member_role] ?? 0;
    next();
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Minimum role check (within org context)
const minRole = (role) => (req, res, next) => {
  const required = ROLE_LEVEL[role] ?? 0;
  if (req.orgRoleLevel < required) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Minimum role required: ${role}`
    });
  }
  next();
};

// Exact roles check
const authorize = (...roles) => (req, res, next) => {
  const allowed = [...roles, 'super_admin'];
  if (!allowed.includes(req.orgRole)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Required: ${roles.join(' or ')}`
    });
  }
  next();
};

// Platform-level super admin only
const superAdminOnly = (req, res, next) => {
  if (!req.user.is_super_admin)
    return res.status(403).json({ success: false, message: 'Super admin access required' });
  next();
};

module.exports = { authenticate, requireOrg, minRole, authorize, superAdminOnly, ROLE_LEVEL };
