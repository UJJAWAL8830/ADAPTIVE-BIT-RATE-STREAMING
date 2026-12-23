import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  jsonb,
  timestamp,
} from "drizzle-orm/pg-core";

// 1. Native PostgreSQL ENUM matching your VideoStatus type
export const videoStatusEnum = pgEnum("video_status", [
  "UPLOADING",
  "QUEUED",
  "PROCESSING",
  "COMPLETED",
  "FAILED",
]);

// 2. Strongly typed shape for the JSONB metadata column
export interface VideoMetadata {
  originalFileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  durationSec?: number;
  resolutions?: string[]; // e.g., ["1080p", "720p", "480p"]
  errorMessage?: string;
}

// 3. Videos Table
export const videos = pgTable("videos", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: varchar("user_id", { length: 255 }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  
  // S3 Storage & Multipart Tracking
  rawKey: text("raw_key").notNull(),
  uploadId: text("upload_id"), // Stored on /initiate, cleared on /complete
  hlsUrl: text("hls_url"),     // Populated when transcoding completes

  // State Machine & Flexible JSONB Metadata
  status: videoStatusEnum("status").default("UPLOADING").notNull(),
  metadata: jsonb("metadata").$type<VideoMetadata>().default({}).notNull(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
