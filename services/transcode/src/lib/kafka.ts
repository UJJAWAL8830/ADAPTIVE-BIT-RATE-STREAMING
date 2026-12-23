import fs from "node:fs";
import { Kafka, Consumer, EachMessagePayload } from "kafkajs";
import env  from "../config/envConfig.js";
import { createLogger } from "@hls/shared/logger";

const logger = createLogger("transcode-service");

// Matches the exact JSON shape sent by upload-service's kafkaProducer.produce()
export interface VideoUploadEvent {
  videoId: string;
  videoKey: string;
  userId: string;
}

class KafkaConsumer {
  private consumer: Consumer;
  private connected = false;

  constructor(groupId: string) {
    // 1. Initialize Kafka client with broker, SSL CA cert, and SASL credentials
    const kafka = new Kafka({
      clientId: "transcode-service",
      connectionTimeout: 30000,
      brokers: [env.kafkaBroker],
      ssl: {
        ca: [fs.readFileSync(env.kafkaCaCert, "utf8")],
      },
      sasl: {
        mechanism: "scram-sha-256",
        username: env.kafkaUsername,
        password: env.kafkaPassword,
      },
    });

    // 2. Create a consumer belonging to a consumer group.
    // All instances sharing the same groupId split partitions automatically (1:1 work queue).
    this.consumer = kafka.consumer({ groupId });
  }

  /**
   * Connects to Kafka,
   * subscribes to the topic, and 
   * runs the message loop.
   * @param onMessage Callback function from TranscodeService that processes each video
   */
  async consume(onMessage: (data: VideoUploadEvent) => Promise<void>): Promise<void> {
    try {
      // Connect only once
      if (!this.connected) {
        await this.consumer.connect();
        this.connected = true;
        logger.info("Kafka consumer connected");
      }

      // Subscribe to your topic (fromBeginning: false skips old backlog on fresh groups)
      await this.consumer.subscribe({
        topic: env.kafkaTopic,
        fromBeginning: false,
      });

      // Start continuous polling loop for incoming messages
      await this.consumer.run({
        eachMessage: async ({ topic, partition, message }: EachMessagePayload) => {
          // Ignore empty/tombstone messages
          if (!message.value) return;

          try {
            // Convert raw Buffer from Kafka into a typed JS object
            const rawString = message.value.toString("utf8");
            const data: VideoUploadEvent = JSON.parse(rawString);

            logger.info({ topic, partition, videoId: data.videoId }, "Kafka event received");

            // Hand off the lightweight JSON payload to TranscodeService
            await onMessage(data);
          } catch (msgError) {
            // Catch per-message errors (bad JSON or FFmpeg failure) so the consumer
            // stays alive and doesn't crash the entire Node.js service
            logger.error({ err: msgError, offset: message.offset }, "Kafka message processing failed");
          }
        },
      });
    } catch (error) {
      logger.error({ err: error }, "Kafka consumer connection failed");
      throw error;
    }
  }

  /**
   * Cleanly leaves the consumer group so Kafka rebalances partitions immediately
   */
  async disconnect(): Promise<void> {
    if (!this.connected) return;

    try {
      await this.consumer.disconnect();
      this.connected = false;
      logger.info("Kafka consumer disconnected");
    } catch (error) {
      logger.error({ err: error }, "Kafka consumer disconnect failed");
    }
  }
}

// Export a singleton instance for your transcode consumer group
export const kafkaConsumer = new KafkaConsumer("transcode-service-group");
