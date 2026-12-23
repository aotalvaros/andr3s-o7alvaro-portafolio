import { useLoadingStore } from "@/store/loadingStore";
import { useMutation } from "@tanstack/react-query"
import { useEffect } from "react";
import { toast } from "sonner";
import { appHttpClient } from '@/core/infrastructure/http/httpClientFactory';
import { LoginResponse } from '@/services/login/models/loginResponse.interface';

export const useLogin = () => {

    const setLoading = useLoadingStore((state) => state.setLoading);

    const { 
        mutateAsync: auth, 
        isPending: isLoading 
    } = useMutation({
        // El servidor de Next guarda los tokens en cookies httpOnly; aquí no llegan.
        mutationFn: (payload: { email: string; password: string }) => appHttpClient.post<LoginResponse>('/auth/login', payload),
        onSuccess: (data) => {
            // Restos de la versión anterior, que guardaba el token en localStorage.
            localStorage.removeItem('token');
            localStorage.removeItem('refreshToken');

            toast.success(data?.message || 'Inicio de sesión exitoso');

            if (data?.mustChangePassword) {
                toast.warning('Debes cambiar tu contraseña antes de continuar.');
            }
        },
    });

    useEffect(() => {
        setLoading(isLoading);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLoading]);
    
    
    return {
        auth,
        isLoading,
    };

}
