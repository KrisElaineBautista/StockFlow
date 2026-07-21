const express = require('express');
const prisma = require('../lib/prisma');
const { requireAuth } = require('../middleware/auth');
const { logActivity } = require('../middleware/activityLogger');

const router = express.Router();

// GET /api/purchase-orders
router.get('/', requireAuth, async (req, res) => {
  const orders = await prisma.purchaseOrder.findMany({
    include: {
      supplier: { select: { name: true } },
      user: { select: { name: true } },
      items: { include: { product: { select: { name: true, sku: true } } } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(orders);
});

// POST /api/purchase-orders
// body: { supplierId, notes, items: [{ productId, quantity, unitCost }] }
router.post('/', requireAuth, async (req, res) => {
  const { supplierId, notes, items } = req.body;
  if (!supplierId || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'supplierId and at least one item are required' });
  }

  const count = await prisma.purchaseOrder.count();
  const poNumber = `PO-${String(count + 1).padStart(5, '0')}`;

  const order = await prisma.purchaseOrder.create({
    data: {
      poNumber,
      supplierId,
      notes,
      userId: req.user.id,
      items: {
        create: items.map((i) => ({
          productId: i.productId,
          quantity: Number(i.quantity),
          unitCost: Number(i.unitCost),
        })),
      },
    },
    include: { items: true, supplier: true },
  });

  await logActivity({
    userId: req.user.id,
    action: 'CREATE',
    entityType: 'PurchaseOrder',
    entityId: order.id,
    details: `Created ${order.poNumber} with ${items.length} item(s)`,
  });

  res.status(201).json(order);
});

// PATCH /api/purchase-orders/:id  (edit items/notes — only while still PENDING)
router.patch('/:id', requireAuth, async (req, res) => {
  const { supplierId, notes, items } = req.body;

  try {
    const existing = await prisma.purchaseOrder.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Purchase order not found' });
    if (existing.status !== 'PENDING') {
      return res.status(409).json({ error: 'Only pending orders can be edited' });
    }

    const order = await prisma.$transaction(async (tx) => {
      await tx.purchaseOrderItem.deleteMany({ where: { purchaseOrderId: req.params.id } });
      return tx.purchaseOrder.update({
        where: { id: req.params.id },
        data: {
          supplierId,
          notes,
          items: {
            create: (items || []).map((i) => ({
              productId: i.productId,
              quantity: Number(i.quantity),
              unitCost: Number(i.unitCost),
            })),
          },
        },
        include: { items: true, supplier: true },
      });
    });

    await logActivity({
      userId: req.user.id,
      action: 'UPDATE',
      entityType: 'PurchaseOrder',
      entityId: order.id,
      details: `Edited ${order.poNumber}`,
    });

    res.json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update purchase order' });
  }
});

// PATCH /api/purchase-orders/:id/receive
// Marks the PO received AND performs a stock-in for every line item, atomically
router.patch('/:id/receive', requireAuth, async (req, res) => {
  try {
    const order = await prisma.$transaction(async (tx) => {
      const po = await tx.purchaseOrder.findUnique({
        where: { id: req.params.id },
        include: { items: true },
      });
      if (!po) throw { code: 'P2025' };
      if (po.status !== 'PENDING') throw { code: 'ALREADY_PROCESSED' };

      for (const item of po.items) {
        await tx.stockMovement.create({
          data: {
            type: 'IN',
            productId: item.productId,
            quantity: item.quantity,
            unitCost: item.unitCost,
            supplierId: po.supplierId,
            reference: po.poNumber,
            userId: req.user.id,
          },
        });
        await tx.product.update({
          where: { id: item.productId },
          data: { quantity: { increment: item.quantity }, unitCost: item.unitCost },
        });
      }

      return tx.purchaseOrder.update({
        where: { id: req.params.id },
        data: { status: 'RECEIVED', receivedAt: new Date() },
      });
    });

    await logActivity({
      userId: req.user.id,
      action: 'UPDATE',
      entityType: 'PurchaseOrder',
      entityId: order.id,
      details: `Received ${order.poNumber} — stock levels updated`,
    });

    res.json(order);
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Purchase order not found' });
    if (err.code === 'ALREADY_PROCESSED') return res.status(409).json({ error: 'This order was already processed' });
    console.error(err);
    res.status(500).json({ error: 'Failed to receive purchase order' });
  }
});

// PATCH /api/purchase-orders/:id/cancel
router.patch('/:id/cancel', requireAuth, async (req, res) => {
  const order = await prisma.purchaseOrder.update({
    where: { id: req.params.id },
    data: { status: 'CANCELLED' },
  });

  await logActivity({
    userId: req.user.id,
    action: 'UPDATE',
    entityType: 'PurchaseOrder',
    entityId: order.id,
    details: `Cancelled ${order.poNumber}`,
  });

  res.json(order);
});

module.exports = router;
