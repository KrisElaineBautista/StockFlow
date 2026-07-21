// Creates the first Admin account so you can log in for the first time.
// Run with: node prisma/seed.js
const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const email = 'admin@stockflow.com';
  const password = 'admin123'; // change this after first login!

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log('Admin already exists:', email);
    return;
  }

  const hashed = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      name: 'Admin',
      email,
      password: hashed,
      role: 'ADMIN',
    },
  });

  console.log('✅ Admin account created!');
  console.log('   Email:', email);
  console.log('   Password:', password);
  console.log('   (Please log in and change this password)');
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());
