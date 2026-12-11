/**
 * Express server entry point.
 * Bootstraps the Modular Monolith API, schedules midnight task rollover for
 * daily recurring quests, and serves the built React SPA in production.
 */

import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { apiRouter } from './routes/api.ts';
import { store } from './shared/database/store.ts';

const app = express();
const PORT = Number(process.env.PORT) || 3001;

/** Synchronizes daily task resets and archives yesterday's one-time tasks for all families. */
function syncAllFamilyTasks(): void {
  for (const family of store.data.families) {
    store.syncTasksForFamily(family._id);
  }
}

/** Schedules a recurring timer that triggers `syncAllFamilyTasks` right after local midnight. */
function scheduleMidnightTaskRollover(): void {
  const nextMidnight = new Date();
  nextMidnight.setHours(24, 0, 0, 0);

  setTimeout(() => {
    try {
      syncAllFamilyTasks();
    } catch (err) {
      console.error('Failed to roll over tasks at midnight:', err);
    } finally {
      scheduleMidnightTaskRollover();
    }
  }, nextMidnight.getTime() - Date.now());
}

syncAllFamilyTasks();
scheduleMidnightTaskRollover();

app.use(cors());
app.use(express.json());
app.use('/api', apiRouter);

// Serve built frontend in production if dist/ exists
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`QuestBoard API server running on http://localhost:${PORT}`);
});
