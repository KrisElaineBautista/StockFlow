const express = require('express');
const prisma = require('../lib/prisma');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/activity-logs?page=&limit=  (Admin only)
router.get('/', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const { page = 1, limit = 30 } = req.query;

  const [logs, total] = await Promise.all([
    prisma.activityLog.findMany({
      include: { user: { select: { name: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
    }),
    prisma.activityLog.count(),
  ]);

  res.json({ logs, total, page: Number(page), limit: Number(limit) });
});

module.exports = router;
