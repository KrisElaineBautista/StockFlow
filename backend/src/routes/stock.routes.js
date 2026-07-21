const express = require('express');
const prisma = require('../lib/prisma');
const { requireAuth } = require('../middleware/auth');
const { logActivity } = require('../middleware/activityLogger');

const router = express.Router();

// POST /api/stock/in
// body: { productId, quantity, unitCost, supplierId, note }
router.post('/in', requireAuth, async (req, res) => {
  const { productId, quantity, unitCost, supplierId, note } = req.body;

  if (!productId || !quantity || quantity <= 0) {
    return res.status(400).json({ error: 'productId and a positive quantity are required' });
  }

  try {
    // Transaction: create the ledger entry AND bump the cached quantity atomically
    const [movement, product] = await prisma.$transaction(async (tx) => {
      const mv = await tx.stockMovement.create({
        data: {
          type: 'IN',
          productId,
          quantity,
          unitCost,
          supplierId,
          note,
          userId: req.user.id,
        },
      });

      const p = await tx.product.update({
        where: { id: productId },
        data: {
          quantity: { increment: quantity },
          ...(unitCost && { unitCost }), // optionally refresh cost basis
        },
      });

      return [mv, p];
    });

    await logActivity({
      userId: req.user.id,
      action: 'CREATE',
      entityType: 'StockMovement',
      entityId: movement.id,
      details: `Stock In: ${quantity}x ${product.name}`,
    });

    res.status(201).json({ movement, newQuantity: product.quantity });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Product not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to record stock in' });
  }
});

// POST /api/stock/out
// body: { productId, quantity, unitPrice, note }
// Use this for non-sale stock removals (damage, transfer, adjustment).
// Actual customer sales go through /api/sales instead.
router.post('/out', requireAuth, async (req, res) => {
  const { productId, quantity, unitPrice, note } = req.body;

  if (!productId || !quantity || quantity <= 0) {
    return res.status(400).json({ error: 'productId and a positive quantity are required' });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.product.findUnique({ where: { id: productId } });
      if (!existing) throw { code: 'P2025' };
      if (existing.quantity < quantity) {
        throw { code: 'INSUFFICIENT_STOCK', available: existing.quantity };
      }

      const mv = await tx.stockMovement.create({
        data: { type: 'OUT', productId, quantity, unitPrice, note, userId: req.user.id },
      });

      const p = await tx.product.update({
        where: { id: productId },
        data: { quantity: { decrement: quantity } },
      });

      return { mv, p };
    });

    await logActivity({
      userId: req.user.id,
      action: 'CREATE',
      entityType: 'StockMovement',
      entityId: result.mv.id,
      details: `Stock Out: ${quantity}x ${result.p.name}`,
    });

    res.status(201).json({ movement: result.mv, newQuantity: result.p.quantity });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Product not found' });
    if (err.code === 'INSUFFICIENT_STOCK') {
      return res.status(409).json({ error: `Only ${err.available} in stock` });
    }
    console.error(err);
    res.status(500).json({ error: 'Failed to record stock out' });
  }
});

// GET /api/stock/history/:productId
router.get('/history/:productId', requireAuth, async (req, res) => {
  const movements = await prisma.stockMovement.findMany({
    where: { productId: req.params.productId },
    include: { user: { select: { name: true } }, supplier: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json(movements);
});

module.exports = router;
