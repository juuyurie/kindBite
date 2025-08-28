import { PERFORMANCE } from './constants';

// Performance-optimized logger
export const logger = {
  log: (...args) => {
    if (PERFORMANCE.ENABLE_CONSOLE_LOGS) {
      console.log(...args);
    }
  },
  
  warn: (...args) => {
    if (PERFORMANCE.ENABLE_CONSOLE_LOGS) {
      console.warn(...args);
    }
  },
  
  error: (...args) => {
    // Always log errors for debugging
    console.error(...args);
  },
  
  debug: (...args) => {
    if (PERFORMANCE.ENABLE_DEBUG_LOGS) {
      console.log('[DEBUG]', ...args);
    }
  }
};
