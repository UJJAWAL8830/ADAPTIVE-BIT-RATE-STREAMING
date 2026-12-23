import fs from "node:fs";
import { Kafka, Producer } from "kafkajs";
import env  from "../config/envConfig.js";
import { createLogger } from "@hls/shared/logger";

const logger = createLogger("upload-service");

class KafkaProducer {
  private producer: Producer;
  private connected = false;

  constructor() {
    const kafka = new Kafka({
      clientId: "upload-service",
      connectionTimeout: 30000,
      brokers: [env.kafkaBroker],
      ssl: { ca: [fs.readFileSync(env.kafkaCaCert, "utf8")] },
      sasl: {
        mechanism: "scram-sha-256",
        username: env.kafkaUsername,
        password: env.kafkaPassword,
      },
    });

    this.producer = kafka.producer();
  }

  async produce(data: { videoId: string; videoKey: string; userId: string }) {
    try {
      if (!this.connected) {
        await this.producer.connect();
        this.connected = true;
      }

      await this.producer.send({
        topic: env.kafkaTopic,
        messages: [{ key: data.videoKey, value: JSON.stringify(data) }],
      });

      logger.info({ videoId: data.videoId }, "Kafka event sent");
    } catch (error) {
      logger.error({ err: error }, "Kafka send error");
      throw error;
    } finally {
        // Optionally disconnect after sending, depending on your use case , if we want to keep the connection open for multiple sends, we can remove this disconnect logic and manage the connection lifecycle differently.
        // await this.producer.disconnect();
        // this.connected = false;
        logger.debug("Kafka producer connection remains open for future messages");
      }
    }
  }

  
  
  export const kafkaProducer = new KafkaProducer();
  
// the differnce in the above code and the below code is that in the above code we are using the kafkajs library to create a kafka producer and send messages to a kafka topic, while in the below code we are creating a kafka instance and providing helper functions to create a producer and consumer. The above code is more focused on sending messages to kafka, while the below code is more focused on creating a reusable kafka instance and providing helper functions for producer and consumer creation.
// for ouw case the above code is more suitable because we are only interested in sending messages to kafka when a file is uploaded, and we don't need to create a consumer in this service. The below code is more suitable for a service that needs to both produce and consume messages from kafka, such as a microservice that processes uploaded files and sends notifications or updates based on the processing results.
// in other words below code only helps for creating a kafka instance and providing helper functions for producer and consumer creation, but it does not handle the actual sending of messages to kafka. The above code is more focused on sending messages to kafka when a file is uploaded, which is the main requirement for our upload service.

// import fs from "node:fs";
// import { Kafka, KafkaConfig, Producer, Consumer } from "kafkajs";
// import env  from "../config/envConfig";

// const kafkaConfig: KafkaConfig = {
//   clientId: "video-platform",
//   connectionTimeout: 30000,
//   brokers: [env.kafkaBroker],
//   ssl: {
//     ca: [fs.readFileSync(env.kafkaCaCert, "utf8")],
//   },
//   sasl: {
//     mechanism: "scram-sha-256",
//     username: env.kafkaUsername,
//     password: env.kafkaPassword,
//   },
// };


// // creating a kafka instance with the above configuration
// export const kafka = new Kafka(kafkaConfig);
// // Selecting an appropriate topic for the producer and consumer to communicate through
// export const KAFKA_TOPIC = env.kafkaTopic;


// // Reusable helper so Producer/Consumer modules so we won't repeat connection logic
// export async function createProducer(): Promise<Producer> {
//   const producer = kafka.producer();
//   await producer.connect();
//   return producer;
// }


// // this group id is used to identify the consumer group that this consumer belongs to.
// //  All consumers in the same group share the same group id and will receive messages 
// // from the same topic in a round-robin fashion. This allows for load balancing and fault tolerance,
// //  as if one consumer fails, another consumer in the same group can take over and 
// // continue processing messages.
// export async function createConsumer(groupId: string): Promise<Consumer> {
//   const consumer = kafka.consumer({ groupId });
//   await consumer.connect();
//   return consumer;
// }
