export const VIDEO_STATUS = {
  UPLOADING: "UPLOADING",
  QUEUED: "QUEUED",
  PROCESSING: "PROCESSING",
  COMPLETED: "COMPLETED",
  FAILED: "FAILED",
} as const;

// Extracts the union type: "UPLOADING" | "QUEUED" | "PROCESSING" | "COMPLETED" | "FAILED"
export type VideoStatus = (typeof VIDEO_STATUS)[keyof typeof VIDEO_STATUS];
