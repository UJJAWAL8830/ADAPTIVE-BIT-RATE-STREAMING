import express, { Request, Response } from "express";
import { kafkaConsumer } from "./lib/kafka.js";
import { transcodeService } from "./services/transcode.service.js";
import { createLogger } from "@hls/shared/logger";
import { createErrorHandler, sendSuccess } from "@hls/shared/http";

const logger = createLogger("transcode-service");

const app = express();
const PORT = 4000; // Different port from upload-service (3000)

app.use(express.json());

// Basic health check endpoint for Docker / Load Balancers / Postman
app.get("/health", (_req: Request, res: Response) => {
  sendSuccess(res, { status: "ok", service: "transcode-service" });
});

app.use(createErrorHandler(logger));

async function startServer() {
  try {
    // 1. Start the Kafka consumer loop in the background
    await kafkaConsumer.consume(
      transcodeService.processVideo.bind(transcodeService) // DOUBT
    );

    // 2. Start the Express server
    app.listen(PORT, () => {
      logger.info({ port: PORT }, "Transcode service started");
    });
  } catch (error) {
    logger.error({ err: error }, "Transcode service failed to start");
    process.exit(1);
  }
}

// Graceful shutdown when pressing Ctrl+C or stopping container
const shutdown = async () => {
  logger.info("Transcode service shutting down");
  await kafkaConsumer.disconnect();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startServer();
