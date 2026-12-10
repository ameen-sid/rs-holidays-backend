"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = require("../database/prisma");
const password_1 = require("../utils/password");
async function seedAdmin() {
    const email = "admin@gmail.com";
    const rawPassword = "admin";
    const mobile = "10101010";
    const name = "admin";
    const role = "ADMIN";
    console.log(`Checking admin user: ${email}...`);
    const passwordHash = await (0, password_1.hashPassword)(rawPassword);
    const existing = await prisma_1.prisma.user.findFirst({
        where: {
            OR: [{ email }, { mobile }],
        },
    });
    if (existing) {
        const updated = await prisma_1.prisma.user.update({
            where: { id: existing.id },
            data: {
                name,
                email,
                mobile,
                role,
                passwordHash,
                isEmailVerified: true,
                accountStatus: "ACTIVE",
            },
        });
        console.log("✅ Admin user updated successfully:", {
            id: updated.id,
            name: updated.name,
            email: updated.email,
            role: updated.role,
            accountStatus: updated.accountStatus,
        });
    }
    else {
        const created = await prisma_1.prisma.user.create({
            data: {
                name,
                email,
                mobile,
                role,
                passwordHash,
                isEmailVerified: true,
                accountStatus: "ACTIVE",
            },
        });
        console.log("✅ Admin user created successfully:", {
            id: created.id,
            name: created.name,
            email: created.email,
            role: created.role,
            accountStatus: created.accountStatus,
        });
    }
}
seedAdmin()
    .catch((err) => {
    console.error("❌ Error seeding admin:", err);
    process.exit(1);
})
    .finally(async () => {
    await prisma_1.prisma.$disconnect();
});
//# sourceMappingURL=seed-admin.js.map