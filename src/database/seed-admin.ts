import "dotenv/config";
import { prisma } from "./prisma";
import { hashPassword } from "../utils/password";
import { UserRole, AccountStatus } from "../utils/types/user-role";

async function seedAdmin() {
  const adminEmail = (process.env.INITIAL_ADMIN_EMAIL || process.env.ADMIN_EMAIL || "admin@rsbackend.com").toLowerCase();
  const adminPassword = process.env.INITIAL_ADMIN_PASSWORD || "Admin@123456";
  const adminName = process.env.INITIAL_ADMIN_NAME || "System Administrator";
  const adminMobile = process.env.INITIAL_ADMIN_MOBILE || "+10000000000";

  console.log(`Checking if administrator exists (${adminEmail})...`);

  const existingAdmin = await prisma.user.findFirst({
    where: {
      OR: [{ email: adminEmail }, { role: UserRole.Admin }],
    },
  });

  if (existingAdmin) {
    console.log(`Administrator already exists: id=${existingAdmin.id}, email=${existingAdmin.email}, role=${existingAdmin.role}`);
    return;
  }

  const passwordHash = await hashPassword(adminPassword);

  const admin = await prisma.user.create({
    data: {
      name: adminName,
      email: adminEmail,
      mobile: adminMobile,
      role: UserRole.Admin,
      passwordHash,
      isEmailVerified: true,
      accountStatus: AccountStatus.Active,
    },
  });

  console.log(`Initial administrator created successfully!`);
  console.log(`ID: ${admin.id}`);
  console.log(`Email: ${admin.email}`);
  console.log(`Role: ${admin.role}`);
  console.log(`Status: ${admin.accountStatus}`);
  console.log(`\nNote: If you used default seed credentials, please change the password immediately.`);
}

seedAdmin()
  .catch((e) => {
    console.error("Error seeding administrator:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
