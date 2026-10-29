import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import authRouter from "./routers/auth.router";
import packageRouter from "./routers/package.router";
import { errorHandler } from "./middlewares/error.middleware";
import { config } from "./configs";

const app = express();

app.use(express.json());
app.use(cookieParser());

// Main Auth routes (mounted at /api/auth and /api)
app.use("/api/auth", authRouter);
app.use("/api", authRouter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1", authRouter);

// Package CRUD routes
app.use("/api/packages", packageRouter);
app.use("/api/v1/packages", packageRouter);

// Global Error Handler
app.use(errorHandler);

const PORT = config.PORT;

if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

export default app;