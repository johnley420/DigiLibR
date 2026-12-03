type LogData = Record<string, string | number | boolean | undefined>;

// Pass explicit, non-sensitive fields. Do not log bodies, cookies, or tokens.
export const logger = {
  info(message: string, data: LogData = {}): void {
    console.info(JSON.stringify({ timestamp: new Date().toISOString(), level: 'info', message, ...data }));
  },
  error(message: string, data: LogData = {}): void {
    console.error(JSON.stringify({ timestamp: new Date().toISOString(), level: 'error', message, ...data }));
  },
};
