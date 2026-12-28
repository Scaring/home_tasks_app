/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** `off` stops the browser from sending logs to the server. */
  readonly VITE_CLIENT_LOG_ENDPOINT?: string;
}
