import * as dotenv from "dotenv";
import { existsSync } from "fs";
import { resolve } from "path";

// Load .env from monorepo root before any other imports
const envPaths = [
  resolve(process.cwd(), ".env"),
  resolve(process.cwd(), "../../.env"),
];

for (const envPath of envPaths) {
  if (existsSync(envPath)) {
    dotenv.config({ path: envPath });
    break;
  }
}
