import app from './app';
import { env } from './config/env';
import { connectDatabase } from './config/database';
import { connectRedis } from './config/redis';
import { setupWorkers } from './queue/worker';

async function start(): Promise<void> {
  await connectDatabase();
  await connectRedis();
  setupWorkers();

  app.listen(env.PORT, () => {
    console.log(`Server running on port ${env.PORT}`);
  });
}

start().catch(console.error);
