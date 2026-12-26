import { config as loadEnv } from 'dotenv';
import type { ExpoConfig, ConfigContext } from 'expo/config';
import { resolve } from 'node:path';

loadEnv({ path: resolve(process.cwd(), '../../.env') });

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? 'Santhana Lakshmi',
  slug: config.slug ?? 'santhana-lakshmi-mobile',
  version: config.version ?? '1.0.0',
  extra: {
    ...config.extra,
    apiUrl: process.env.EXPO_PUBLIC_API_URL ?? '',
  },
});
