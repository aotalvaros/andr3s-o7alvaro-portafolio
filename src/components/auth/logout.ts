import { appHttpClient } from '@/core/infrastructure/http/httpClientFactory';

export const logout = async () => {
  try {
    // Las cookies son httpOnly: solo el servidor puede borrarlas.
    await appHttpClient.post('/auth/logout', undefined, { skipErrorToast: true });
  } catch (error) {
    console.error('Error during logout:', error);
  } finally {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    // replace evita volver al panel con el botón "atrás"
    window.location.replace('/login');
  }
};
