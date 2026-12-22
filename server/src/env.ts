import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url));

// Absolute path, so it doesn't matter which folder the server is started from.
dotenv.config({ path: path.resolve(here, "../.env") });