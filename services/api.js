import axios from 'axios';
import { obterToken } from './authStorage';

// No Expo, variáveis definidas no .env com prefixo EXPO_PUBLIC_ são acessíveis em process.env
const IP_CONFIGURADO = process.env.EXPO_PUBLIC_API_URL || '192.168.15.9';

const api = axios.create({
  baseURL: `http://${IP_CONFIGURADO}:8000/api/v1`,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para injetar o Token JWT automaticamente em todas as requisições autenticadas
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await obterToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.warn('Erro ao carregar token no interceptor:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
