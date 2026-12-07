// Gerenciador de armazenamento seguro com fallback para AsyncStorage, localStorage (Web) ou memória
let memoryStorage = {};

let asyncStorageModule = null;
try {
  asyncStorageModule = require("@react-native-async-storage/async-storage").default || require("@react-native-async-storage/async-storage");
} catch {
  asyncStorageModule = null;
}

const TOKEN_KEY = "@hemoconnect_hemocentro:token";
const USER_KEY = "@hemoconnect_hemocentro:user";

export async function salvarToken(token) {
  try {
    if (asyncStorageModule) {
      await asyncStorageModule.setItem(TOKEN_KEY, token);
      return;
    }
  } catch {}

  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.setItem(TOKEN_KEY, token);
    return;
  }

  memoryStorage[TOKEN_KEY] = token;
}

export async function obterToken() {
  try {
    if (asyncStorageModule) {
      const token = await asyncStorageModule.getItem(TOKEN_KEY);
      if (token) return token;
    }
  } catch {}

  if (typeof window !== "undefined" && window.localStorage) {
    const token = window.localStorage.getItem(TOKEN_KEY);
    if (token) return token;
  }

  return memoryStorage[TOKEN_KEY] || null;
}

export async function removerToken() {
  try {
    if (asyncStorageModule) {
      await asyncStorageModule.removeItem(TOKEN_KEY);
    }
  } catch {}

  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.removeItem(TOKEN_KEY);
  }

  delete memoryStorage[TOKEN_KEY];
}

export async function salvarDadosSessao(dados) {
  const jsonStr = JSON.stringify(dados);
  try {
    if (asyncStorageModule) {
      await asyncStorageModule.setItem(USER_KEY, jsonStr);
      return;
    }
  } catch {}

  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.setItem(USER_KEY, jsonStr);
    return;
  }

  memoryStorage[USER_KEY] = jsonStr;
}

export async function obterDadosSessao() {
  let jsonStr = null;
  try {
    if (asyncStorageModule) {
      jsonStr = await asyncStorageModule.getItem(USER_KEY);
    }
  } catch {}

  if (!jsonStr && typeof window !== "undefined" && window.localStorage) {
    jsonStr = window.localStorage.getItem(USER_KEY);
  }

  if (!jsonStr) {
    jsonStr = memoryStorage[USER_KEY];
  }

  if (jsonStr) {
    try {
      return JSON.parse(jsonStr);
    } catch {
      return null;
    }
  }
  return null;
}

export async function limparSessao() {
  await removerToken();
  try {
    if (asyncStorageModule) {
      await asyncStorageModule.removeItem(USER_KEY);
    }
  } catch {}

  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.removeItem(USER_KEY);
  }

  delete memoryStorage[USER_KEY];
}
