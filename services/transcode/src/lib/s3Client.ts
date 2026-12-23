import { S3Client, ListBucketsCommand } from "@aws-sdk/client-s3";
import env from "../config/envConfig.js"

export const s3Client = new S3Client({
  region: env.awsRegion,
  credentials: {
    accessKeyId: env.awsAccessKeyId,
    secretAccessKey: env.awsSecretAccessKey,
  },
});
