import * as SecureStore from "expo-secure-store";

const SESSION_KEY = "produx.auth.session.token";

export async function saveSessionToken(token: string) {
  await SecureStore.setItemAsync(SESSION_KEY, token);
}

export async function readSessionToken() {
  return await SecureStore.getItemAsync(SESSION_KEY);
}

export async function clearSessionToken() {
  await SecureStore.deleteItemAsync(SESSION_KEY);
}
