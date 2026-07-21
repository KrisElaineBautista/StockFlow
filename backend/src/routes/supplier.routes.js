const express = require('express');
const prisma = require('../lib/prisma');
const { requireAuth } = require('../middleware/auth');
const { logActivity } = require('../middleware/activityLogger');

const router = express.Router();

// GET /api/suppliers
router.get('/', requireAuth, async (req, res) => {
  const suppliers = await prisma.supplier.findMany({ orderBy: { name: 'asc' } });
  res.json(suppliers);
});

// POST /api/suppliers
router.post('/', requireAuth, async (req, res) => {
  const { name, contactPerson, email, phone, address } = req.body;
  if (!name) return res.status(400).json({ error: 'Supplier name is required' });

  const supplier = await prisma.supplier.create({
    data: { name, contactPerson, email, phone, address },
  });

  await logActivity({
    userId: req.user.id,
    action: 'CREATE',
    entityType: 'Supplier',
    entityId: supplier.id,
    details: `Created supplier "${supplier.name}"`,
  });

  res.status(201).json(supplier);
});

// PUT /api/suppliers/:id
router.put('/:id', requireAuth, async (req, res) => {
  const { name, contactPerson, email, phone, address } = req.body;
  if (!name) return res.status(400).json({ error: 'Supplier name is required' });

  const supplier = await prisma.supplier.update({
    where: { id: req.params.id },
    data: { name, contactPerson, email, phone, address },
  });

  await logActivity({
    userId: req.user.id,
    action: 'UPDATE',
    entityType: 'Supplier',
    entityId: supplier.id,
    details: `Updated supplier "${supplier.name}"`,
  });

  res.json(supplier);
});

// GET /api/suppliers/:id  (detail view: supplier info + their purchase orders + stock-in history)
router.get('/:id', requireAuth, async (req, res) => {
  const supplier = await prisma.supplier.findUnique({ where: { id: req.params.id } });
  if (!supplier) return res.status(404).json({ error: 'Supplier not found' });

  const [purchaseOrders, stockMovements] = await Promise.all([
    prisma.purchaseOrder.findMany({
      where: { supplierId: req.params.id },
      include: { items: { include: { product: { select: { name: true } } } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.stockMovement.findMany({
      where: { supplierId: req.params.id, type: 'IN' },
      include: { product: { select: { name: true } }, user: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
  ]);

  res.json({ supplier, purchaseOrders, stockMovements });
});

module.exports = router;
