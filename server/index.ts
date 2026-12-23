/**
 * Express server entry point.
 * Bootstraps the Modular Monolith API, schedules midnight task rollover for
 * daily recurring quests, and serves the built React SPA in production.
 */

// Must stay first: captures errors thrown while the modules below load.
import './shared/logger/processHandlers.ts';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { apiRouter } from './routes/api.ts';
import { store } from './shared/database/store.ts';
import { createLogger } from './shared/logger/logger.ts';
import { requestContext } from './shared/logger/requestContext.ts';

const log = createLogger('server');
const schedulerLog = createLogger('scheduler');

const app = express();
const PORT = Number(process.env.PORT) || 3001;

/** Synchronizes daily task resets and archives yesterday's one-time tasks for all families. */
async function syncAllFamilyTasks(): Promise<void> {
  for (const family of store.data.families) {
    await store.syncTasksForFamily(family._id);
  }
}

/** Schedules a recurring timer that triggers `syncAllFamilyTasks` right after local midnight. */
function scheduleMidnightTaskRollover(): void {
  const nextMidnight = new Date();
  nextMidnight.setHours(24, 0, 0, 0);

  schedulerLog.info(
    { event: 'scheduler.next_run', nextRun: nextMidnight.toISOString() },
    'scheduler.next_run'
  );

  setTimeout(async () => {
    try {
      await syncAllFamilyTasks();
    } catch (err) {
      schedulerLog.error({ event: 'scheduler.rollover_failed', err }, 'Failed to roll over tasks at midnight');
    } finally {
      scheduleMidnightTaskRollover();
    }
  }, nextMidnight.getTime() - Date.now());
}

app.use(requestContext);
app.use(cors({ exposedHeaders: ['X-Request-Id'] }));
app.use('/api', apiRouter);

// Serve built frontend in production if dist/ exists
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

async function start(): Promise<void> {
  await store.initialize();
  await syncAllFamilyTasks();
  scheduleMidnightTaskRollover();

  // Express 5 reports listen errors (e.g. port in use) to this callback.
  app.listen(PORT, (error) => {
    if (error) {
      log.fatal({ event: 'server.listen_failed', err: error }, 'Failed to start QuestBoard');
      process.exit(1);
    }
    log.info(
      { event: 'server.started', port: PORT },
      `QuestBoard API server running on http://localhost:${PORT}`
    );
  });
}

async function shutdown(): Promise<void> {
  await store.close();
  process.exit(0);
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

start().catch((error) => {
  log.fatal({ event: 'server.start_failed', err: error }, 'Failed to start QuestBoard');
  process.exit(1);
});
