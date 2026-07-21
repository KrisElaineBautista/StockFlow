const { PrismaClient } = require('@prisma/client');

// Reuse a single instance across the app (avoids exhausting DB connections in dev)
const prisma = global.prisma || new PrismaClient();
if (process.env.NODE_ENV !== 'production') global.prisma = prisma;

module.exports = prisma;
