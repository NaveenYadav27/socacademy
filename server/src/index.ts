import { config } from './config.js';
import { getDb } from './db/adapter.js';
import { seedDatabase } from './db/seed.js';
import { createApp } from './app.js';

async function bootstrap() {
  const db = getDb();
  await seedDatabase(db, false);
  const app = createApp();

  const server = app.listen(config.port, () => {
    console.log(`SOC LEAD OS API listening on http://localhost:${config.port} (DB driver: ${db.driver})`);
  });

  const shutdown = async () => {
    server.close();
    await db.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('Failed to start SOC LEAD OS server:', err);
  process.exit(1);
});
