import * as SecureStore from 'expo-secure-store';
import type { RefreshTokenStore } from '@santhana/api-client';

const refreshTokenKey = 'santhana.mobile.refresh-token';

export const mobileTokenStore: RefreshTokenStore = {
  get: () => SecureStore.getItemAsync(refreshTokenKey),
  set: (token) => SecureStore.setItemAsync(refreshTokenKey, token),
  clear: () => SecureStore.deleteItemAsync(refreshTokenKey),
};
