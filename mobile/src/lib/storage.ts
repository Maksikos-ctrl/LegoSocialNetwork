import { Platform } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as SecureStore from 'expo-secure-store'
import { createJSONStorage } from 'zustand/middleware'

/** Plain app state (cart, wishlist, settings). */
export const appStorage = createJSONStorage(() => AsyncStorage)

/** The JWT goes to the Keychain / Keystore; the web build falls back to AsyncStorage. */
export const secureStorage = createJSONStorage(() =>
  Platform.OS === 'web'
    ? AsyncStorage
    : {
        getItem: (key: string) => SecureStore.getItemAsync(key),
        setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
        removeItem: (key: string) => SecureStore.deleteItemAsync(key),
      },
)
