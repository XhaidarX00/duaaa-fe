const RAW_DEBUG_FLAG = String(import.meta.env?.VITE_DEBUG_LOG || '')
  .trim()
  .toLowerCase();

export function isDebugLogEnabled() {
  return RAW_DEBUG_FLAG === 'true' || RAW_DEBUG_FLAG === '1';
}

function formatArgs(scope, message, data) {
  const prefix = `[Duaan][${scope}] ${message}`;
  return data !== undefined ? [prefix, data] : [prefix];
}

export function createLogger(scope = 'App') {
  return {
    debug(message, data) {
      if (!isDebugLogEnabled()) return;
      console.debug(...formatArgs(scope, message, data));
    },
    info(message, data) {
      if (!isDebugLogEnabled()) return;
      console.info(...formatArgs(scope, message, data));
    },
    warn(message, data) {
      if (!isDebugLogEnabled()) return;
      console.warn(...formatArgs(scope, message, data));
    },
    error(message, data) {
      if (!isDebugLogEnabled()) return;
      console.error(...formatArgs(scope, message, data));
    },
  };
}
