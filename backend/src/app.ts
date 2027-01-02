import express from "express";
import cors, { CorsOptions } from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import path from "path";
import { env, corsOrigins } from "./config/env";
import { logger } from "./logger";
import { apiRouter } from "./routes";
import { webhookRouter } from "./modules/payments/payment.routes";
import { errorHandler, notFoundHandler, ApiError } from "./middleware/errorHandler";
import { globalLimiter } from "./middleware/rateLimit";
import { originGuard } from "./middleware/originGuard";
import { auditAdmin } from "./middleware/audit";
import { prisma } from "./config/prisma";

export const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);

const corsOptions: CorsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    if (corsOrigins.includes(origin) || origin === env.FRONTEND_URL) {
      return callback(null, true);
    }
    return callback(ApiError.forbidden("Not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
};
app.use(cors(corsOptions));

app.use(
  pinoHttp({
    logger,
    autoLogging: {
      ignore: (req) => req.url === "/health" || req.url?.startsWith("/uploads"),
    },
  }),
);

// Razorpay webhooks must receive the raw body for signature verification.
app.use("/api/payments/webhook", express.raw({ type: "application/json", limit: "1mb" }), webhookRouter);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());
app.use(originGuard);
app.use(globalLimiter);

app.use(
  "/uploads",
  express.static(path.resolve(__dirname, "../uploads"), {
    maxAge: "7d",
    fallthrough: true,
  }),
);

const healthHandler = async (_req: express.Request, res: express.Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ success: true, message: "Maharaja Cycle Stores API healthy", data: { database: "up" } });
  } catch {
    res.status(503).json({ success: false, message: "Database unavailable", errors: [] });
  }
};

app.get("/", (_req, res) => {
  res.json({ service: "Maharaja Cycle Stores API", status: "ok" });
});

app.get("/health", healthHandler);
app.get("/api/health", healthHandler);

app.use("/api/admin", auditAdmin);
app.use("/api", apiRouter);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
