const express = require('express');
const prisma = require('../lib/prisma');
const { requireAuth } = require('../middleware/auth');
const { logActivity } = require('../middleware/activityLogger');

const router = express.Router();

// GET /api/categories
router.get('/', requireAuth, async (req, res) => {
  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { products: true } } },
  });
  res.json(categories);
});

// POST /api/categories
router.post('/', requireAuth, async (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Category name is required' });

  try {
    const category = await prisma.category.create({ data: { name, description } });
    await logActivity({
      userId: req.user.id,
      action: 'CREATE',
      entityType: 'Category',
      entityId: category.id,
      details: `Created category "${category.name}"`,
    });
    res.status(201).json(category);
  } catch (err) {
    if (err.code === 'P2002') return res.status(409).json({ error: 'Category name already exists' });
    throw err;
  }
});

// PUT /api/categories/:id
router.put('/:id', requireAuth, async (req, res) => {
  const category = await prisma.category.update({
    where: { id: req.params.id },
    data: req.body,
  });
  await logActivity({
    userId: req.user.id,
    action: 'UPDATE',
    entityType: 'Category',
    entityId: category.id,
    details: `Updated category "${category.name}"`,
  });
  res.json(category);
});

// DELETE /api/categories/:id
router.delete('/:id', requireAuth, async (req, res) => {
  await prisma.category.delete({ where: { id: req.params.id } });
  await logActivity({
    userId: req.user.id,
    action: 'DELETE',
    entityType: 'Category',
    entityId: req.params.id,
    details: `Deleted category`,
  });
  res.json({ success: true });
});

module.exports = router;
