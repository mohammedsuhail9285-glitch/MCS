import { app } from "./app";
import { env } from "./config/env";
import { prisma } from "./config/prisma";
import { logger } from "./logger";

const server = app.listen(env.PORT, "0.0.0.0", () => {
  logger.info(
    `Maharaja Cycle Stores API listening on http://localhost:${env.PORT}/api (${env.NODE_ENV})`,
  );
});

async function shutdown(signal: string) {
  logger.info({ signal }, "Shutting down API…");
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
  logger.error({ reason }, "Unhandled promise rejection");
});
