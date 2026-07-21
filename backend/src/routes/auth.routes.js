const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const prisma = require('../lib/prisma');
const { requireAuth, requireRole } = require('../middleware/auth');
const { logActivity } = require('../middleware/activityLogger');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;

// Limits login attempts per IP to slow down brute-force password guessing.
// 10 attempts per 15 minutes is generous for a real user who mistypes their
// password a few times, but meaningfully throttles automated guessing.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { error: 'Too many login attempts. Please wait 15 minutes and try again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// POST /api/auth/login
router.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isActive) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign(
    { id: user.id, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: '8h' }
  );

  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, avatarUrl: user.avatarUrl },
  });
});

// POST /api/auth/register  (Admin only — creates Staff or Admin accounts)
router.post('/register', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return res.status(409).json({ error: 'Email already in use' });

  const hashed = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { name, email, password: hashed, role: role === 'ADMIN' ? 'ADMIN' : 'STAFF' },
  });

  await logActivity({
    userId: req.user.id,
    action: 'CREATE',
    entityType: 'User',
    entityId: user.id,
    details: `Created ${user.role} account for ${user.name}`,
  });

  res.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role });
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { id: true, name: true, email: true, role: true, avatarUrl: true },
  });
  res.json(user);
});

// PATCH /api/auth/avatar
// body: { avatarUrl } — the URL comes from POST /api/uploads/image, this just attaches it to the user
router.patch('/avatar', requireAuth, async (req, res) => {
  const { avatarUrl } = req.body;

  const user = await prisma.user.update({
    where: { id: req.user.id },
    data: { avatarUrl: avatarUrl || null },
    select: { id: true, name: true, email: true, role: true, avatarUrl: true },
  });

  await logActivity({
    userId: req.user.id,
    action: 'UPDATE',
    entityType: 'User',
    entityId: req.user.id,
    details: avatarUrl ? 'Updated their profile photo' : 'Removed their profile photo',
  });

  res.json(user);
});

// PATCH /api/auth/change-password
router.patch('/change-password', requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current and new password are required' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters' });
  }

  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  const valid = await bcrypt.compare(currentPassword, user.password);
  if (!valid) return res.status(401).json({ error: 'Current password is incorrect' });

  const hashed = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({ where: { id: req.user.id }, data: { password: hashed } });

  await logActivity({
    userId: req.user.id,
    action: 'UPDATE',
    entityType: 'User',
    entityId: req.user.id,
    details: 'Changed their own password',
  });

  res.json({ success: true });
});

module.exports = router;
