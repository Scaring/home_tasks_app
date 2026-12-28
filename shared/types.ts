/**
 * Barrel export for all shared domain entities.
 * Re-exports separated entity modules from `shared/entities/*` so both
 * backend and frontend can import from a single entry point or directly.
 */

export * from './entities/family';
export * from './entities/auth';
export * from './entities/category';
export * from './entities/task';
export * from './entities/reward';
export * from './entities/history';
export * from './entities/dashboard';
