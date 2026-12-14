// Registers stubs for optional runtime packages (WhatsApp, image, Postgres, web) ONLY when they are not installed,
// so the test-suite can drive the real command router in a bare checkout. With dependencies installed, real packages load.
import { register } from 'node:module';
register('./stub-loader.mjs', import.meta.url);
