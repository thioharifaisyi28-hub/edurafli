const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const validClasses = [
    "X - IPA 1", "X - IPA 2", "X - IPA 3",
    "X - IPS 1", "X - IPS 2", "X - IPS 3",
    "XI - IPA 1", "XI - IPA 2", "XI - IPA 3",
    "XI - IPS 1", "XI - IPS 2", "XI - IPS 3",
    "XII - IPA 1", "XII - IPA 2", "XII - IPA 3",
    "XII - IPS 1", "XII - IPS 2", "XII - IPS 3"
  ];

  const result = await prisma.user.updateMany({
    where: {
      classMajor: {
        notIn: validClasses
      },
      role: "student"
    },
    data: {
      classMajor: "X - IPA 1"
    }
  });

  console.log(`Updated ${result.count} students with invalid classMajor to "X - IPA 1".`);
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
