import Constants from 'expo-constants'
import { Platform } from 'react-native'

/**
 * Where the BrickHouse API lives. Set EXPO_PUBLIC_API_URL to point at a deployed backend.
 * In development the app talks to the machine that runs `expo start` (port 8088), so the
 * same backend the website uses works on a real phone on the same Wi-Fi.
 */
function resolveBase(): string {
  const env = process.env.EXPO_PUBLIC_API_URL
  if (env) return env.replace(/\/+$/, '')
  const host = Constants.expoConfig?.hostUri?.split(':')[0]
  if (host) return `http://${host}:8088/api/v1`
  return Platform.OS === 'android' ? 'http://10.0.2.2:8088/api/v1' : 'http://localhost:8088/api/v1'
}

export const API_BASE = resolveBase()
