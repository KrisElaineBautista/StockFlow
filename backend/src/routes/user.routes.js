const express = require('express');
const bcrypt = require('bcrypt');
const prisma = require('../lib/prisma');
const { requireAuth, requireRole } = require('../middleware/auth');
const { logActivity } = require('../middleware/activityLogger');

const router = express.Router();

// GET /api/users  (Admin only)
router.get('/', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, isActive: true, avatarUrl: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  });
  res.json(users);
});

// POST /api/users  (Admin only — same as /api/auth/register, kept here for a cleaner Users page API)
router.post('/', requireAuth, requireRole('ADMIN'), async (req, res) => {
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

// PATCH /api/users/:id/toggle-active  (Admin only)
router.patch('/:id/toggle-active', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const target = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!target) return res.status(404).json({ error: 'User not found' });

  if (target.id === req.user.id) {
    return res.status(400).json({ error: "You can't deactivate your own account" });
  }

  const updated = await prisma.user.update({
    where: { id: req.params.id },
    data: { isActive: !target.isActive },
  });

  await logActivity({
    userId: req.user.id,
    action: 'UPDATE',
    entityType: 'User',
    entityId: updated.id,
    details: `${updated.isActive ? 'Reactivated' : 'Deactivated'} account for ${updated.name}`,
  });

  res.json({ id: updated.id, isActive: updated.isActive });
});

module.exports = router;
