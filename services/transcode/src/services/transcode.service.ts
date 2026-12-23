import { GetObjectCommand } from "@aws-sdk/client-s3";
import { s3Client } from "../lib/s3Client.js"
import env  from "../config/envConfig.js";
import type { VideoUploadEvent } from "../lib/kafka.js";
import { createLogger } from "@hls/shared/logger";

const logger = createLogger("transcode-service");

class TranscodeService {
  /**
   * Main entry point triggered by KafkaConsumer for every uploaded video
   */
  async processVideo(event: VideoUploadEvent): Promise<void> {
    const { videoId, videoKey, userId } = event;

    try {
      logger.info({ videoId, userId }, "Starting transcode job");

      // Step 1: Update status to "PROCESSING" (when DB is connected)
      // await db.video.update({ where: { id: videoId }, data: { status: "PROCESSING" } });

      // Step 2: Verify/fetch the raw video stream from S3 using videoKey
      const response = await s3Client.send(
        new GetObjectCommand({
          Bucket: env.awsS3BucketName,
          Key: videoKey,
        })
      );

      if (!response.Body) {
        throw new Error(`Empty S3 object body for key: ${videoKey}`);
      }

      logger.info({ videoId, videoKey }, "Fetched raw file from S3");

      // Step 3: Run FFmpeg transcoding (e.g., 1080p, 720p, 480p HLS) -> Upload to processed/${videoId}/
      // await this.runFfmpegTranscode(response.Body, videoId);

      // Step 4: Mark status as "COMPLETED"
      // await db.video.update({ where: { id: videoId }, data: { status: "COMPLETED" } });
      logger.info({ videoId }, "Completed transcode job");
    } catch (error) {
      logger.error({ err: error, videoId }, "Transcode job failed");
      // await db.video.update({ where: { id: videoId }, data: { status: "FAILED" } });
      throw error;
    }
  }
}

export const transcodeService = new TranscodeService();
