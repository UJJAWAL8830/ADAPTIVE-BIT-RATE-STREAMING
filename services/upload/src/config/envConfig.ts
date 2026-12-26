import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

function getEnvVar(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value; // TypeScript now knows this is strictly 'string'
}

const env = {
  awsRegion: getEnvVar("AWS_REGION"),
  awsAccessKeyId: getEnvVar("AWS_ACCESS_KEY_ID"),
  awsSecretAccessKey: getEnvVar("AWS_SECRET_ACCESS_KEY"),
  awsS3BucketName: getEnvVar("AWS_S3_BUCKET_NAME"),
  kafkaBroker: getEnvVar("KAFKA_BROKER"),
  kafkaUsername: getEnvVar("KAFKA_USERNAME"),
  kafkaPassword: getEnvVar("KAFKA_PASSWORD"),
  kafkaCaCert: getEnvVar("KAFKA_CA_CERT"),
  kafkaTopic: getEnvVar("KAFKA_TOPIC"),
  internalApiKey: getEnvVar("INTERNAL_API_KEY"),
  dbUrl: getEnvVar("DATABASE_URL")
};

export default env;
