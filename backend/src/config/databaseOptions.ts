import type { ConnectionConfig } from 'mariadb';

// XAMPP may have permissive global SQL settings. Enforce strict behavior per
// application connection without changing the user's global server settings.
export const databaseOptions: ConnectionConfig = {
  connectTimeout: 5000,
  timezone: '+00:00',
  charset: 'utf8mb4',
  dateStrings: true,
  bigIntAsNumber: false,
  insertIdAsNumber: false,
  multipleStatements: false,
  initSql: [
    "SET SESSION sql_mode = 'STRICT_TRANS_TABLES,ERROR_FOR_DIVISION_BY_ZERO,NO_ZERO_DATE,NO_ZERO_IN_DATE,NO_ENGINE_SUBSTITUTION'",
    "SET SESSION time_zone = '+00:00'",
  ],
};
