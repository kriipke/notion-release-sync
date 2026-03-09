export function createLogger(debug = false) {
  return {
    info(message, meta) {
      if (meta) {
        console.log(`[info] ${message}`, meta);
        return;
      }
      console.log(`[info] ${message}`);
    },
    warn(message, meta) {
      if (meta) {
        console.warn(`[warn] ${message}`, meta);
        return;
      }
      console.warn(`[warn] ${message}`);
    },
    error(message, meta) {
      if (meta) {
        console.error(`[error] ${message}`, meta);
        return;
      }
      console.error(`[error] ${message}`);
    },
    debug(message, meta) {
      if (!debug) return;
      if (meta) {
        console.log(`[debug] ${message}`, meta);
        return;
      }
      console.log(`[debug] ${message}`);
    },
  };
}
