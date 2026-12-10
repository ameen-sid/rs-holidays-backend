"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const prisma_1 = require("./prisma");
const password_1 = require("../utils/password");
const user_role_1 = require("../utils/types/user-role");
async function seedAdmin() {
    const adminEmail = (process.env.INITIAL_ADMIN_EMAIL || process.env.ADMIN_EMAIL || "admin@rsbackend.com").toLowerCase();
    const adminPassword = process.env.INITIAL_ADMIN_PASSWORD || "Admin@123456";
    const adminName = process.env.INITIAL_ADMIN_NAME || "System Administrator";
    const adminMobile = process.env.INITIAL_ADMIN_MOBILE || "+10000000000";
    console.log(`Checking if administrator exists (${adminEmail})...`);
    const existingAdmin = await prisma_1.prisma.user.findFirst({
        where: {
            OR: [{ email: adminEmail }, { role: user_role_1.UserRole.Admin }],
        },
    });
    if (existingAdmin) {
        console.log(`Administrator already exists: id=${existingAdmin.id}, email=${existingAdmin.email}, role=${existingAdmin.role}`);
        return;
    }
    const passwordHash = await (0, password_1.hashPassword)(adminPassword);
    const admin = await prisma_1.prisma.user.create({
        data: {
            name: adminName,
            email: adminEmail,
            mobile: adminMobile,
            role: user_role_1.UserRole.Admin,
            passwordHash,
            isEmailVerified: true,
            accountStatus: user_role_1.AccountStatus.Active,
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
    await prisma_1.prisma.$disconnect();
});
//# sourceMappingURL=seed-admin.js.map