export interface AppConfig {
  appName: string;
  storageKeyPrefix: string;
  defaultRequestRetention: number;
  defaultDailyReviewLimit: number;
}

function parseBoundedNumber(
  rawValue: string | undefined,
  fallbackValue: number,
  minValue: number,
  maxValue: number,
): number {
  if (!rawValue) {
    return fallbackValue;
  }
  const parsed = Number(rawValue);
  if (Number.isNaN(parsed) || parsed < minValue || parsed > maxValue) {
    return fallbackValue;
  }
  return parsed;
}

export const appConfig: AppConfig = {
  appName: import.meta.env.VITE_APP_NAME?.trim() || 'flashStaDs',
  storageKeyPrefix: import.meta.env.VITE_STORAGE_KEY_PREFIX?.trim() || 'flashStaDs',
  defaultRequestRetention: parseBoundedNumber(
    import.meta.env.VITE_DEFAULT_REQUEST_RETENTION,
    0.9,
    0.7,
    0.99,
  ),
  defaultDailyReviewLimit: parseBoundedNumber(
    import.meta.env.VITE_DEFAULT_DAILY_REVIEW_LIMIT,
    100,
    1,
    2000,
  ),
};
