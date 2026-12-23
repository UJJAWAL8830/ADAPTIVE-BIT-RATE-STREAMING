import crypto from "node:crypto";
import {
  CreateMultipartUploadCommand,
  UploadPartCommand,
  CompleteMultipartUploadCommand,
  AbortMultipartUploadCommand,
  CompletedPart,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Request, Response } from "express";
import { s3Client } from "../config/s3Client.js";
import env from "../config/envConfig.js";
// import { PutObjectCommand } from "@aws-sdk/client-s3";
import {kafkaProducer} from "../lib/kafka.js"
import {VideoStatus , VIDEO_STATUS} from "../types/video.js"

class MultiPartUploadService {

    // Step 1: Tell S3 we are starting a multipart upload
    async initiateUpload(fileName : string , contentType : string) {
    const videoId = crypto.randomUUID();
    const videoKey = `raw/${videoId}-${fileName}`; 

    const command = new CreateMultipartUploadCommand({
      Bucket: env.awsS3BucketName,
      Key: videoKey,
      ContentType: contentType,
    });

    const response = await s3Client.send(command);

    if (!response.UploadId) {
      throw new Error("Failed to get UploadId from S3");
    }

    return {
      videoId,
      videoKey,
      uploadId: response.UploadId, // this is what all we need form the initiation end point , to uniquely identified the resource(video)
      status : VIDEO_STATUS.UPLOADING as VideoStatus
    };   
}
// Step 2: Generate a Pre-Signed URL for a specific chunk (partNumber starts at 1)
// pre-signed urls for each part (or chunk) so that we can directly send the chunk from the frontend to the s3 without intervention of the backend (just the json part and handshaking part only [light weight task])
async getPartPreSignedUrl(videoKey : string , uploadId : string , partNumber : number) {
    
    const command = new UploadPartCommand({
      Bucket: env.awsS3BucketName,
      Key: videoKey,
      UploadId: uploadId, // unique identifier for whole video , got from initiation
      PartNumber: partNumber, // uniquely identify each chunk in ascending order starts from 1
    })

    const signedUrl = await getSignedUrl(s3Client , command);

    return {signedUrl , partNumber};
  }

  // Step 3: Stitch all uploaded parts together in S3, then queue Kafka job
  async completeUpload(
    videoId: string,
    videoKey: string,
    uploadId: string,
    parts: CompletedPart[],
    userId: string
  ) {
    // S3 strictly requires parts sorted in ascending order by PartNumber
    const sortedParts = [...parts].sort(
      (a, b) => (a.PartNumber ?? 0) - (b.PartNumber ?? 0)
    );

    const command = new CompleteMultipartUploadCommand({
      Bucket: env.awsS3BucketName,
      Key: videoKey,
      UploadId: uploadId,
      MultipartUpload: {
        Parts: sortedParts, // Each item: { PartNumber: 1, ETag: "\"abc...\"" }
      },
    });

    const s3Result = await s3Client.send(command);

    // Only publish to Kafka AFTER S3 confirms the stitched file exists (will be handle in the controller itself)
    await kafkaProducer.produce({
      videoId,
      videoKey,
      userId,
    });

    return {
      videoId,
      videoKey,
      location: s3Result.Location,
      status : VIDEO_STATUS.QUEUED as VideoStatus
    };
  }

  // Clean up unpaid S3 storage if upload fails/cancels
  async abortUpload(videoKey: string, uploadId: string) {
    await s3Client.send(
      new AbortMultipartUploadCommand({
        Bucket: env.awsS3BucketName,
        Key: videoKey,
        UploadId: uploadId,
      })
    );

    return {
        status : VIDEO_STATUS.FAILED as VideoStatus
    }
  }
}

export const multipartUploadService = new MultiPartUploadService();
