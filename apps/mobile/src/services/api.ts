import Constants from 'expo-constants';
import { fetch as expoFetch } from 'expo/fetch';
import { ApiClient } from '@santhana/api-client';
import { mobileTokenStore } from './mobile-token-store';

const configuredUrl = Constants.expoConfig?.extra?.apiUrl;

export const apiClient = new ApiClient({
  baseUrl: typeof configuredUrl === 'string' ? configuredUrl : '',
  refreshTokenStore: mobileTokenStore,
  fetcher: expoFetch,
});
