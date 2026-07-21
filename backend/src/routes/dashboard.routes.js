const express = require('express');
const prisma = require('../lib/prisma');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard/stats
// Returns KPIs + chart-ready data for the Dashboard page
router.get('/stats', requireAuth, async (req, res) => {
  const [totalProducts, lowStockProducts, totalSuppliers, totalCategories] = await Promise.all([
    prisma.product.count({ where: { isActive: true } }),
    prisma.$queryRaw`SELECT COUNT(*)::int AS count FROM products WHERE "isActive" = true AND quantity <= "reorderLevel"`,
    prisma.supplier.count(),
    prisma.category.count(),
  ]);

  // Sales for the last 7 days, grouped by day, for the trend chart
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const recentSales = await prisma.sale.findMany({
    where: { createdAt: { gte: sevenDaysAgo } },
    select: { total: true, quantity: true, createdAt: true },
  });

  // Build a map of the last 7 days (so days with 0 sales still show up on the chart)
  const dayBuckets = {};
  for (let i = 0; i < 7; i++) {
    const d = new Date(sevenDaysAgo);
    d.setDate(d.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    dayBuckets[key] = { date: key, revenue: 0, unitsSold: 0 };
  }
  for (const sale of recentSales) {
    const key = sale.createdAt.toISOString().slice(0, 10);
    if (dayBuckets[key]) {
      dayBuckets[key].revenue += Number(sale.total);
      dayBuckets[key].unitsSold += sale.quantity;
    }
  }
  const salesTrend = Object.values(dayBuckets);

  const totalRevenue7d = salesTrend.reduce((sum, d) => sum + d.revenue, 0);

  // Top 5 products by current stock, for a quick "inventory levels" chart
  const topProducts = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: { quantity: 'desc' },
    take: 5,
    select: { name: true, quantity: true, reorderLevel: true },
  });

  res.json({
    totalProducts,
    lowStockCount: lowStockProducts[0]?.count ?? 0,
    totalSuppliers,
    totalCategories,
    totalRevenue7d,
    salesTrend,
    topProducts,
  });
});

// GET /api/dashboard/low-stock  (full list, for a "view all" link)
router.get('/low-stock', requireAuth, async (req, res) => {
  const products = await prisma.$queryRaw`
    SELECT * FROM products WHERE "isActive" = true AND quantity <= "reorderLevel" ORDER BY quantity ASC
  `;
  res.json(products);
});

module.exports = router;
