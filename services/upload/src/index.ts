import express from 'express';
import crypto from "node:crypto";
// import uploadRouter from '../src/routes/upload.route.js'
const PORT = 3001;
import cors from "cors";
import uploadRouter from "./routes/upload.route.js";
import { createLogger } from "@hls/shared/logger";
import { createErrorHandler, sendFailure, sendSuccess } from "@hls/shared/http";
import env from "./config/envConfig.js";

const logger = createLogger("upload-service");


const app = express();

app.use(cors({
    allowedHeaders: ['*'],
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}))

app.use(express.json());

app.use('/api', (req, res, next) => {
  const actual = Buffer.from(req.header("x-internal-key") || "");
  const expected = Buffer.from(env.internalApiKey);
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) {
    return sendFailure(res, 403, "Gateway access required");
  }
  if (!req.header("x-user-id")) return sendFailure(res, 401, "Verified user required");
  next();
}, uploadRouter);

app.get('/' , (_req, res) => {
  sendSuccess(res, { message: 'Hello, World!' });
});

app.use(createErrorHandler(logger));

app.listen(PORT, () => {
  logger.info({ port: PORT }, "Upload service started");
});
