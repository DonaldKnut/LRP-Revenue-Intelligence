import { resolve } from 'path';
import { config as loadEnv } from 'dotenv';

// Loaded before any module that evaluates entity decorators (main.ts / data-source.ts),
// so dialect-aware column types see DB_TYPE at decoration time.
loadEnv({ path: resolve(process.cwd(), '.env') });
