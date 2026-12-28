/**
 * Express server entry point.
 * Bootstraps the Modular Monolith API, enforces security headers & CORS,
 * schedules midnight task rollover for daily recurring quests,
 * and serves the built React SPA in production.
 */

// Must stay first: captures errors thrown while the modules below load.
import './shared/logger/processHandlers.ts';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import fs from 'node:fs';
import { apiRouter } from './routes/api.ts';
import { store } from './shared/database/store.ts';
import { ensureJwtSecret } from './modules/auth/jwt.ts';
import { authService } from './modules/auth/auth.service.ts';
import { createLogger } from './shared/logger/logger.ts';
import { requestContext } from './shared/logger/requestContext.ts';

const log = createLogger('server');
const schedulerLog = createLogger('scheduler');

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const IS_PROD = process.env.NODE_ENV === 'production';
const ALLOWED_ORIGIN = (process.env.APP_ORIGIN || 'http://localhost:5173').replace(/\/$/, '');

app.set('trust proxy', 1);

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

// First, so rejected requests also get an ID and a log line.
app.use(requestContext);

// Enforce HTTPS in production
if (IS_PROD) {
  app.use((req, res, next) => {
    const proto = req.headers['x-forwarded-proto'];
    if (proto && proto !== 'https') {
      res.status(403).json({ error: 'HTTPS is required in production.' });
      return;
    }
    next();
  });
}

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'"
  );
  if (IS_PROD) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// Restricted CORS (no wildcard) with credentials for HttpOnly cookies
app.use(
  cors({
    origin: ALLOWED_ORIGIN,
    credentials: true,
    exposedHeaders: ['X-Request-Id'],
  })
);
app.use(cookieParser());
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
  ensureJwtSecret();
  await store.initialize();
  await authService.migrateLegacyPins();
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
