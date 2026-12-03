export class DatabaseToolError extends Error {
  constructor(public readonly code: string, message: string) {
    super(message);
    this.name = 'DatabaseToolError';
  }
}

export function databaseErrorCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error && typeof error.code === 'string') return error.code;
  return 'DATABASE_OPERATION_FAILED';
}

export function databaseErrorMessage(error: unknown): string {
  return error instanceof DatabaseToolError ? error.message
    : 'Database operation failed. Check XAMPP, credentials, and grants. No credentials or SQL parameters have been logged.';
}
