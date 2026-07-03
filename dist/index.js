import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import userRoutes from "./routes/user.routes.js";
import authRoutes from "./routes/auth.routes.js";
import menuRoutes from "./routes/menu.routes.js";
import roleRoutes from "./routes/role.routes.js";
import { errorHandler } from "./middlewares/error.middleware.js";
dotenv.config();
const app = express();
const prisma = new PrismaClient();
const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim())
    : ["http://localhost:3000", "http://localhost:5173"];
app.use(cors({
    origin: allowedOrigins,
    credentials: true,
}));
app.use(express.json());
app.use(cookieParser());
// Database Connection Test
async function testDatabaseConnection() {
    try {
        console.log("🔄 Testing database connection...");
        await prisma.$connect();
        console.log("✅ Database connected successfully!");
        // Test query to verify tables exist
        const userCount = await prisma.user.count();
        console.log(`✅ Database tables exist. Current user count: ${userCount}`);
        return true;
    }
    catch (error) {
        console.error("❌ Database connection failed:", error);
        console.error("\n🔍 Troubleshooting steps:");
        console.error("1. Check if PostgreSQL is running");
        console.error("2. Verify DATABASE_URL in .env file");
        console.error("3. Run: npx prisma db push");
        console.error("4. Check your database credentials\n");
        return false;
    }
}
// ROUTES
app.get("/", (_, res) => {
    res.json({
        message: "NeuroSync API Running",
        status: "online",
    });
});
// Health check with database status
app.get("/health", async (_, res) => {
    try {
        await prisma.$queryRaw `SELECT 1`;
        res.json({
            status: "healthy",
            database: "connected",
            timestamp: new Date().toISOString(),
        });
    }
    catch (error) {
        res.status(503).json({
            status: "unhealthy",
            database: "disconnected",
            error: error instanceof Error ? error.message : "Unknown error",
        });
    }
});
app.use("/api/users", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/menus", menuRoutes);
app.use("/api/roles", roleRoutes);
// ERROR HANDLER
app.use(errorHandler);
const PORT = process.env.PORT || 5000;
// Start server only after database connection is verified
async function startServer() {
    const dbConnected = await testDatabaseConnection();
    if (!dbConnected) {
        console.log("\n⚠️  Starting server without database connection...");
        console.log("Some features may not work until database is connected.\n");
    }
    app.listen(PORT, () => {
        console.log(`\n🚀 Server running on http://localhost:${PORT}`);
        console.log(`📝 Health check: http://localhost:${PORT}/health`);
        console.log(`🔑 API base URL: http://localhost:${PORT}/api\n`);
    });
}
// Handle graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n👋 Shutting down gracefully...');
    await prisma.$disconnect();
    process.exit(0);
});
startServer();
export { prisma };
//# sourceMappingURL=index.js.map