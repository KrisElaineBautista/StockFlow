// Adds sample categories, suppliers, and products so you have something
// to search for in the Stock In / Record Sale forms.
// Run with: node prisma/seed-products.js
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // --- Categories ---
  const peripherals = await prisma.category.upsert({
    where: { name: 'Peripherals' },
    update: {},
    create: { name: 'Peripherals', description: 'Mice, keyboards, and input devices' },
  });

  const audio = await prisma.category.upsert({
    where: { name: 'Audio' },
    update: {},
    create: { name: 'Audio', description: 'Headsets and speakers' },
  });

  // --- Suppliers ---
  const techSupplies = await prisma.supplier.create({
    data: {
      name: 'Tech Supplies Inc.',
      contactPerson: 'Maria Santos',
      email: 'sales@techsupplies.example',
      phone: '555-0101',
    },
  });

  const gearHub = await prisma.supplier.create({
    data: {
      name: 'GearHub Distribution',
      contactPerson: 'James Cruz',
      email: 'orders@gearhub.example',
      phone: '555-0102',
    },
  });

  // --- Products ---
  const products = [
    {
      name: 'Gaming Mouse',
      sku: 'PRD-001',
      description: 'Wired RGB gaming mouse, 16000 DPI',
      categoryId: peripherals.id,
      supplierId: techSupplies.id,
      unitCost: 18.0,
      unitPrice: 34.99,
      quantity: 40,
      reorderLevel: 10,
    },
    {
      name: 'Mechanical Keyboard',
      sku: 'PRD-002',
      description: 'Tactile mechanical keyboard, blue switches',
      categoryId: peripherals.id,
      supplierId: techSupplies.id,
      unitCost: 42.0,
      unitPrice: 79.99,
      quantity: 25,
      reorderLevel: 8,
    },
    {
      name: 'Wireless Headset',
      sku: 'PRD-003',
      description: 'Over-ear wireless headset with mic',
      categoryId: audio.id,
      supplierId: gearHub.id,
      unitCost: 30.0,
      unitPrice: 59.99,
      quantity: 15,
      reorderLevel: 10,
    },
    {
      name: 'USB-C Hub',
      sku: 'PRD-004',
      description: '7-in-1 USB-C hub with HDMI',
      categoryId: peripherals.id,
      supplierId: gearHub.id,
      unitCost: 12.0,
      unitPrice: 24.99,
      quantity: 5,
      reorderLevel: 10, // intentionally low, to test low-stock alerts later
    },
  ];

  for (const p of products) {
    await prisma.product.create({ data: p });
  }

  console.log('✅ Sample data created:');
  console.log('   Categories: Peripherals, Audio');
  console.log('   Suppliers: Tech Supplies Inc., GearHub Distribution');
  console.log(`   Products: ${products.map((p) => p.name).join(', ')}`);
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());
