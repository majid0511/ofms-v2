// src/utils/logger.js
// Logging sederhana untuk development dan production

const isDev = process.env.NODE_ENV !== 'production';

const log = {
  info: (msg, data = null) => {
    if (isDev) {
      console.log(`[INFO] ${new Date().toISOString()} — ${msg}`, data ? JSON.stringify(data) : '');
    }
  },
  error: (msg, err = null) => {
    console.error(`[ERROR] ${new Date().toISOString()} — ${msg}`, err?.message || '');
    if (isDev && err?.stack) console.error(err.stack);
  },
  warn: (msg, data = null) => {
    console.warn(`[WARN] ${new Date().toISOString()} — ${msg}`, data ? JSON.stringify(data) : '');
  },
  debug: (msg, data = null) => {
    if (isDev) {
      console.debug(`[DEBUG] ${new Date().toISOString()} — ${msg}`, data || '');
    }
  },
  request: (req) => {
    if (isDev) {
      console.log(`[REQ] ${req.method} ${req.url} | User: ${req.user?.id || 'anon'}`);
    }
  },
};

module.exports = log;
