import axios, { type AxiosInstance } from 'axios';
import type { AuthResponse } from '../types/pedido.types';

const API_BASE_URL = 'http://108.60.201.12/WebApiLicitacionesCaasim';

class ApiService {
  private api: AxiosInstance;
  private token: string | null = null;

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Interceptor para agregar el token a todas las peticiones
    this.api.interceptors.request.use(
      (config) => {
        if (this.token) {
          config.headers.Authorization = `Bearer ${this.token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Interceptor para manejar respuestas de error
    this.api.interceptors.response.use(
      (response) => response,
      async (error) => {
        // Si el token expiró, intentar renovarlo
        if (error.response?.status === 401 && !error.config._retry) {
          error.config._retry = true;
          try {
            await this.authenticate();
            error.config.headers.Authorization = `Bearer ${this.token}`;
            return this.api.request(error.config);
          } catch (authError) {
            return Promise.reject(authError);
          }
        }
        return Promise.reject(error);
      }
    );
  }

  async authenticate(username: string = 'admin', password: string = 'admin'): Promise<string> {
    try {
      const params = new URLSearchParams();
      params.append('grant_type', 'password');
      params.append('username', username);
      params.append('password', password);

      const response = await axios.post<AuthResponse>(`${API_BASE_URL}/oauth/token`, params, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      this.token = response.data.access_token;
      return this.token;
    } catch (error) {
      console.error('Error de autenticación:', error);
      throw new Error('No se pudo autenticar. Verifique las credenciales.');
    }
  }

  getApi(): AxiosInstance {
    return this.api;
  }

  getToken(): string | null {
    return this.token;
  }

  setToken(token: string): void {
    this.token = token;
  }
}

export const apiService = new ApiService();
export default apiService;
