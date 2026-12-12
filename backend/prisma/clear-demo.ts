import { prisma } from "../src/lib/prisma.js";

async function main() {
  const deletedQuotations = await prisma.quotation.deleteMany({
    where: { isDemo: true },
  });
  const deletedEnquiries = await prisma.enquiry.deleteMany({
    where: { isDemo: true },
  });
  const deletedUsers = await prisma.user.deleteMany({
    where: { isDemo: true },
  });

  console.log(
    `Cleared demo records: ${deletedQuotations.count} quotations, ${deletedEnquiries.count} enquiries, ${deletedUsers.count} users. Catalogue data untouched.`
  );
}

main()
  .catch((err) => {
    console.error("Failed to clear demo records:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
