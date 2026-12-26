import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { z } from "zod";

dotenv.config({ path: fileURLToPath(new URL("../../.env", import.meta.url)) });

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(8080),
  AUTH_SERVICE_URL: z.url(),
  UPLOAD_SERVICE_URL: z.url(),
  JWT_ACCESS_SECRET: z.string().min(32),
  INTERNAL_API_KEY: z.string().min(32),
  APP_ORIGIN: z.url(),
});
const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid gateway environment: ${parsed.error.issues.map(issue => issue.path.join(".")).join(", ")}`);
}
export const env = parsed.data;
