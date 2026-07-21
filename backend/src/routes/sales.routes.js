const express = require('express');
const prisma = require('../lib/prisma');
const { requireAuth } = require('../middleware/auth');
const { logActivity } = require('../middleware/activityLogger');

const router = express.Router();

// POST /api/sales
// body: { productId, quantity, price? }
// price defaults to the product's current unitPrice if not overridden
router.post('/', requireAuth, async (req, res) => {
  const { productId, quantity } = req.body;
  let { price } = req.body;

  if (!productId || !quantity || quantity <= 0) {
    return res.status(400).json({ error: 'productId and a positive quantity are required' });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product) throw { code: 'P2025' };
      if (product.quantity < quantity) {
        throw { code: 'INSUFFICIENT_STOCK', available: product.quantity };
      }

      const finalPrice = price != null ? price : Number(product.unitPrice);
      const total = finalPrice * quantity;

      const sale = await tx.sale.create({
        data: { productId, quantity, price: finalPrice, total, userId: req.user.id },
      });

      // Mirror the sale into the stock ledger so history/reports stay unified
      await tx.stockMovement.create({
        data: {
          type: 'OUT',
          productId,
          quantity,
          unitPrice: finalPrice,
          reference: `SALE-${sale.id}`,
          userId: req.user.id,
        },
      });

      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: { quantity: { decrement: quantity } },
      });

      return { sale, product: updatedProduct };
    });

    await logActivity({
      userId: req.user.id,
      action: 'CREATE',
      entityType: 'Sale',
      entityId: result.sale.id,
      details: `Sale: ${quantity}x ${result.product.name} for $${result.sale.total}`,
    });

    res.status(201).json({ sale: result.sale, newQuantity: result.product.quantity });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Product not found' });
    if (err.code === 'INSUFFICIENT_STOCK') {
      return res.status(409).json({ error: `Only ${err.available} in stock` });
    }
    console.error(err);
    res.status(500).json({ error: 'Failed to record sale' });
  }
});

// GET /api/sales?from=&to=  (for reports)
router.get('/', requireAuth, async (req, res) => {
  const { from, to, page = 1, limit = 20 } = req.query;

  const where = {
    ...(from || to
      ? {
          createdAt: {
            ...(from && { gte: new Date(from) }),
            ...(to && { lte: new Date(to) }),
          },
        }
      : {}),
  };

  const [sales, total] = await Promise.all([
    prisma.sale.findMany({
      where,
      include: { product: { select: { name: true, sku: true } }, user: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
    }),
    prisma.sale.count({ where }),
  ]);

  res.json({ sales, total, page: Number(page), limit: Number(limit) });
});

module.exports = router;
