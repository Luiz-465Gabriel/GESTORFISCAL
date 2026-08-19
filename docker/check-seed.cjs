const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

prisma.user
  .count()
  .then((count) => {
    process.exit(count > 0 ? 0 : 1);
  })
  .catch(() => {
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
