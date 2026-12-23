import express from 'express';
// import uploadRouter from '../src/routes/upload.route.js'
const PORT = 3001;
import cors from "cors";
import uploadRouter from "./routes/upload.route.js";
import { createLogger } from "@hls/shared/logger";
import { createErrorHandler, sendSuccess } from "@hls/shared/http";

const logger = createLogger("upload-service");


const app = express();

app.use(cors({
    allowedHeaders: ['*'],
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}))

app.use(express.json());

app.use('/api', uploadRouter);

app.get('/' , (_req, res) => {
  sendSuccess(res, { message: 'Hello, World!' });
});

app.use(createErrorHandler(logger));

app.listen(PORT, () => {
  logger.info({ port: PORT }, "Upload service started");
});
