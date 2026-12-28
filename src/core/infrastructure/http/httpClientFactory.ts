import { HttpClient, HttpConfig } from './HttpClient';
import { LoadingInterceptor } from './interceptors/LoadingInterceptor';
import { ErrorInterceptor } from './interceptors/ErrorInterceptor';
import { SessionInterceptor } from './interceptors/SessionInterceptor';
import { LoadingService } from '../services/LoadingService';
import { ToastNotificationService } from '../services/ToastNotificationService';
import { useLoadingStore } from '@/store/loadingStore';
import { useToastMessageStore } from '@/store/ToastMessageStore';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

function createServices() {
  return {
    loadingService: new LoadingService(useLoadingStore.getState()?.setLoading),
    notificationService: new ToastNotificationService(useToastMessageStore.getState()?.setParams),
  };
}

/**
 * Cliente para las rutas públicas del backend (contacto, estado de módulos).
 * No envía credenciales: la sesión vive en cookies httpOnly de este dominio.
 */
export function createHttpClient(): HttpClient {
  const { loadingService, notificationService } = createServices();
  const config: HttpConfig = { baseURL: process.env.NEXT_PUBLIC_BASE_URL!, timeout: 60000, headers: JSON_HEADERS };

  return new HttpClient(config, [new LoadingInterceptor(loadingService), new ErrorInterceptor(notificationService)]);
}

/**
 * Cliente para las rutas /api de este mismo sitio: /auth/* (login, logout)
 * y /backend/* (rutas con sesión que Next reenvía al backend con el token).
 */
export function createAppHttpClient(): HttpClient {
  const { loadingService, notificationService } = createServices();
  const config: HttpConfig = { baseURL: '/api', timeout: 60000, headers: JSON_HEADERS };

  // SessionInterceptor va antes que ErrorInterceptor para ver el 401 original.
  return new HttpClient(config, [
    new LoadingInterceptor(loadingService),
    new SessionInterceptor(),
    new ErrorInterceptor(notificationService),
  ]);
}

export const httpClient = createHttpClient();
export const appHttpClient = createAppHttpClient();
