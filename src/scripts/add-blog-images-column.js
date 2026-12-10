"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    try {
        // Add images column if it doesn't already exist
        await prisma.$executeRawUnsafe(`
      IF NOT EXISTS (
        SELECT 1 FROM sys.columns 
        WHERE object_id = OBJECT_ID(N'[dbo].[Blogs]') 
          AND name = N'images'
      )
      ALTER TABLE [dbo].[Blogs] ADD [images] NVARCHAR(MAX) NULL
    `);
        console.log("✅ Column 'images' added to Blogs table (or already existed).");
    }
    catch (err) {
        console.error("❌ Migration failed:", err.message);
        process.exit(1);
    }
    finally {
        await prisma.$disconnect();
    }
}
main();
//# sourceMappingURL=add-blog-images-column.js.map