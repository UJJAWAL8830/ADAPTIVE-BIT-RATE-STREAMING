import { Router } from "express";
import {
  initiateMultipartUpload,
  getPartUploadUrl,
  completeMultipartUpload,
} from "../controllers/upload.controller.js";

const router = Router();

router.post("/initiate", initiateMultipartUpload);
router.post("/presign-part", getPartUploadUrl);
router.post("/complete", completeMultipartUpload);

export default router;
