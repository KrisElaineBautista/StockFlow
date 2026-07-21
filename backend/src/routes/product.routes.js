const express = require('express');
const prisma = require('../lib/prisma');
const { requireAuth, requireRole } = require('../middleware/auth');
const { logActivity } = require('../middleware/activityLogger');

const router = express.Router();

// GET /api/products/search?q=gaming
// Powers the "Search Product" typeahead on Stock In / Record Sale forms
router.get('/search', requireAuth, async (req, res) => {
  const q = (req.query.q || '').trim();
  if (q.length < 1) return res.json([]);

  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { sku: { contains: q, mode: 'insensitive' } },
      ],
    },
    select: {
      id: true,
      name: true,
      sku: true,
      unitPrice: true,
      unitCost: true,
      quantity: true,
      imageUrl: true,
    },
    take: 10,
    orderBy: { name: 'asc' },
  });

  res.json(products);
});

// GET /api/products/low-stock
// Prisma's query builder can't compare two columns to each other directly,
// so we use a small raw query (still fully parameterized/safe).
router.get('/low-stock', requireAuth, async (req, res) => {
  const products = await prisma.$queryRaw`
    SELECT * FROM products
    WHERE "isActive" = true AND quantity <= "reorderLevel"
    ORDER BY quantity ASC
  `;
  res.json(products);
});

// GET /api/products  (paginated list w/ optional category/supplier/low-stock filters)
router.get('/', requireAuth, async (req, res) => {
  const { page = 1, limit = 20, categoryId, supplierId, lowStockOnly } = req.query;

  const where = {
    isActive: true,
    ...(categoryId && { categoryId }),
    ...(supplierId && { supplierId }),
  };

  if (lowStockOnly === 'true') {
    // Prisma can't compare two columns directly, so fetch matching IDs via raw SQL first.
    // categoryId/supplierId filters are applied afterward via the `where` object above.
    const lowStockRows = await prisma.$queryRaw`
      SELECT id FROM products WHERE "isActive" = true AND quantity <= "reorderLevel"
    `;
    where.id = { in: lowStockRows.map((r) => r.id) };
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { category: true, supplier: true },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      orderBy: { createdAt: 'desc' },
    }),
    prisma.product.count({ where }),
  ]);

  res.json({ products, total, page: Number(page), limit: Number(limit) });
});

// GET /api/products/:id
router.get('/:id', requireAuth, async (req, res) => {
  const product = await prisma.product.findUnique({
    where: { id: req.params.id },
    include: { category: true, supplier: true },
  });
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});

// POST /api/products
router.post('/', requireAuth, async (req, res) => {
  const { name, sku, description, categoryId, supplierId, unitCost, unitPrice, reorderLevel, imageUrl } = req.body;
  if (!name) return res.status(400).json({ error: 'Product name is required' });

  const product = await prisma.product.create({
    data: { name, sku, description, categoryId, supplierId, unitCost, unitPrice, reorderLevel, imageUrl },
  });

  await logActivity({
    userId: req.user.id,
    action: 'CREATE',
    entityType: 'Product',
    entityId: product.id,
    details: `Created product "${product.name}"`,
  });

  res.status(201).json(product);
});

// PUT /api/products/:id
router.put('/:id', requireAuth, async (req, res) => {
  const product = await prisma.product.update({
    where: { id: req.params.id },
    data: req.body,
  });

  await logActivity({
    userId: req.user.id,
    action: 'UPDATE',
    entityType: 'Product',
    entityId: product.id,
    details: `Updated product "${product.name}"`,
  });

  res.json(product);
});

// DELETE /api/products/:id  (soft delete)
router.delete('/:id', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const product = await prisma.product.update({
    where: { id: req.params.id },
    data: { isActive: false },
  });

  await logActivity({
    userId: req.user.id,
    action: 'DELETE',
    entityType: 'Product',
    entityId: product.id,
    details: `Deactivated product "${product.name}"`,
  });

  res.json({ success: true });
});

// PATCH /api/products/:id/toggle-favorite
router.patch('/:id/toggle-favorite', requireAuth, async (req, res) => {
  const product = await prisma.product.findUnique({ where: { id: req.params.id } });
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const updated = await prisma.product.update({
    where: { id: req.params.id },
    data: { isFavorite: !product.isFavorite },
  });
  res.json(updated);
});

// POST /api/products/import
// body: { rows: [{ name, sku, category, supplier, unitCost, unitPrice, quantity, reorderLevel }] }
// CSV parsing happens client-side; this endpoint receives plain row objects.
router.post('/import', requireAuth, async (req, res) => {
  const { rows } = req.body;
  if (!Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({ error: 'No rows to import' });
  }

  const results = { created: 0, skipped: 0, errors: [] };

  for (const [index, row] of rows.entries()) {
    const name = (row.name || '').trim();
    if (!name) {
      results.skipped++;
      results.errors.push(`Row ${index + 1}: missing product name`);
      continue;
    }

    try {
      let categoryId = null;
      if (row.category?.trim()) {
        const category = await prisma.category.upsert({
          where: { name: row.category.trim() },
          update: {},
          create: { name: row.category.trim() },
        });
        categoryId = category.id;
      }

      let supplierId = null;
      if (row.supplier?.trim()) {
        let supplier = await prisma.supplier.findFirst({ where: { name: row.supplier.trim() } });
        if (!supplier) {
          supplier = await prisma.supplier.create({ data: { name: row.supplier.trim() } });
        }
        supplierId = supplier.id;
      }

      await prisma.product.create({
        data: {
          name,
          sku: row.sku?.trim() || null,
          categoryId,
          supplierId,
          unitCost: Number(row.unitCost) || 0,
          unitPrice: Number(row.unitPrice) || 0,
          quantity: Number(row.quantity) || 0,
          reorderLevel: Number(row.reorderLevel) || 10,
        },
      });
      results.created++;
    } catch (err) {
      results.skipped++;
      results.errors.push(`Row ${index + 1} (${name}): ${err.code === 'P2002' ? 'duplicate SKU' : 'failed to create'}`);
    }
  }

  await logActivity({
    userId: req.user.id,
    action: 'CREATE',
    entityType: 'Product',
    entityId: 'bulk-import',
    details: `Imported ${results.created} product(s) via CSV (${results.skipped} skipped)`,
  });

  res.status(201).json(results);
});

// PATCH /api/products/bulk-deactivate
// body: { ids: [productId, ...] }
router.patch('/bulk-deactivate', requireAuth, async (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'No product IDs provided' });
  }

  const result = await prisma.product.updateMany({
    where: { id: { in: ids } },
    data: { isActive: false },
  });

  await logActivity({
    userId: req.user.id,
    action: 'DELETE',
    entityType: 'Product',
    entityId: 'bulk',
    details: `Deactivated ${result.count} product(s) in bulk`,
  });

  res.json({ deactivated: result.count });
});

module.exports = router;
