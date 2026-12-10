"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    try {
        await prisma.$executeRawUnsafe(`
      IF NOT EXISTS (
        SELECT 1 FROM sys.columns 
        WHERE object_id = OBJECT_ID(N'[dbo].[VerificationToken]') 
          AND name = N'type'
      )
      ALTER TABLE [dbo].[VerificationToken] ADD [type] NVARCHAR(50) NULL CONSTRAINT DF_VerificationToken_type DEFAULT 'EMAIL_VERIFICATION'
    `);
        console.log("✅ Column 'type' added to VerificationToken table (or already exists).");
    }
    catch (err) {
        console.error("❌ Migration error:", err.message);
    }
    finally {
        await prisma.$disconnect();
    }
}
main();
//# sourceMappingURL=add-token-type-column.js.map