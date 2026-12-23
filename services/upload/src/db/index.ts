import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema.js";
import env  from "../config/envConfig.js";

const pool = new Pool({
  connectionString: env.dbUrl,
});

export const db = drizzle(pool, { schema });
