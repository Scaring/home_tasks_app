import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { log } from './logger';

/** Logs route changes at `debug`. */
export function RouteLogger() {
  const { pathname } = useLocation();
  useEffect(() => {
    log.debug('ui.navigate', { path: pathname });
  }, [pathname]);
  return null;
}
