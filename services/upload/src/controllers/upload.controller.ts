// 1st approach (implemented)
// below code directly put the video file using multer 
// frontend ->  express server's ram ->  s3 
// it is inefficient approach because we need to store whole video on the memory
// of our server , which will eventually creates a bottleneck

// 2nd approach 
// get pre-signed urls and put the video from the frontend directly
// what if wifi gets down , and only 1% of video is remaining 
// when network gets stable , we need to again process the whole video 
// instead here we will use multi-part approach , which will sends chunks to the s3
// s3 combines it using etag 

import { Request, Response, NextFunction } from "express";
import { multipartUploadService } from "../services/multipartUpload.service.js";
import { HttpError, sendSuccess, sendFailure } from "@hls/shared/http";

export const initiateMultipartUpload = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { fileName, contentType } = req.body;
    if (!fileName || !contentType) {
      return sendFailure(res, 400, "fileName and contentType are required");
    }

    const result = await multipartUploadService.initiateUpload(fileName, contentType);
    return sendSuccess(res, result);
  } catch (error) {
    return next(new HttpError(500, "Failed to initiate upload", { cause: error }));
  }
};

export const getPartUploadUrl = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { videoKey, uploadId, partNumber } = req.body;
    if (!videoKey || !uploadId || !partNumber) {
      return sendFailure(res, 400, "videoKey, uploadId, and partNumber are required");
    }

    const result = await multipartUploadService.getPartPreSignedUrl(
      videoKey,
      uploadId,
      Number(partNumber)
    );
    return sendSuccess(res, result);
  } catch (error) {
    return next(new HttpError(500, "Failed to sign part URL", { cause: error }));
  }
};

export const completeMultipartUpload = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { videoId, videoKey, uploadId, parts } = req.body;
    const userId = req.header("x-user-id");
    if (!videoId || !videoKey || !uploadId || !Array.isArray(parts)) {
      return sendFailure(res, 400, "Missing required completion fields");
    }

    const result = await multipartUploadService.completeUpload(
      videoId,
      videoKey,
      uploadId,
      parts,
      userId!
    );
    return sendSuccess(res, {
      message: "Multipart upload completed and queued for transcoding",
      ...result,
    });
  } catch (error) {
    return next(new HttpError(500, "Failed to complete upload", { cause: error }));
  }
};




// 1st Approach
// export const uploadFileToS3 = async (req: Request, res: Response) => {
//   try {
//     // Implementation for uploading file to S3
//     if (!req.file) {
//       return res.status(400).json({ message: "No file uploaded" });
//     }

//     // Log RAM usage when file is held in memory buffer (USE THIS LATER FOR WRITING THE BLOG)
//     //     const mem = process.memoryUsage();
//     //     console.log("RAM with file in buffer:", {
//     //       rssMB: `${(mem.rss / 1024 / 1024).toFixed(2)} MB`,
//     //       externalBufferMB: `${(mem.external / 1024 / 1024).toFixed(2)} MB`,
//     //     });

//     const videoId = crypto.randomUUID();
//     const fileKey = `documents/${Date.now()}-${req.file.originalname}`;

//     const command = new PutObjectCommand({
//       Bucket: env.awsS3BucketName,
//       Key: fileKey,
//       Body: req.file.buffer,
//       ContentType: req.file.mimetype,
//     });

//     s3Client.send(command);

//     await kafkaProducer.produce({
//       videoId,
//       videoKey :fileKey,
//       userId : "narmis"
//     })


//     return res
//       .status(200)
//       .json({ message: "File uploaded successfully", fileKey });
//   } catch (error) {
//     console.error("Upload Error:", error);
//     return res.status(500).json({
//       message: "Upload failed",
//       error: error instanceof Error ? error.message : "Unknown error",
//     });
//   }
// };

