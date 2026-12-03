import { config } from './config.js';
import { createDatabase } from './db/database.js';
import { createApp } from './app.js';

async function main() {
  const db = createDatabase(config.dbPath);
  await db.init();

  const { app, duelManager } = createApp({ db });
  const server = app.listen(config.port, () => {
    console.log(`🔔 Doraemon Banana Lab server listening on http://localhost:${config.port}`);
  });

  const shutdown = async () => {
    duelManager.shutdown();
    server.close();
    await db.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
