import { AuthFormData, authSchema } from "@/schemas/auth.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useLogin } from "./useLogin";
import { useState } from "react";
import { useIsMobile } from '@/hooks/useIsMobile';
import { useRecaptcha } from '@/hooks/useRecaptcha';

export const useLoginForm = () => {

    const { recaptchaRef, isVerified, onChangeReCaptcha } = useRecaptcha();

    const { auth } = useLogin()
     const isMobile = useIsMobile()

    const [showPassword, setShowPassword] = useState(false);
    const captchaSize: 'normal' | 'compact' = isMobile ? 'compact' : 'normal';

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting }
    } = useForm<AuthFormData>({
        resolver: zodResolver(authSchema)
    });

    const onSubmit = async (data: AuthFormData) => {
        if (isVerified) {
            return;
        }
        try {
            await auth(data);
            // Navegación completa: el servidor arma /admin con las cookies nuevas
            // y el cliente arranca limpio (una sola navegación, sin carreras).
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- navegación completa intencional tras el login
            window.location.assign("/admin");
        } catch {
            // El ErrorInterceptor ya mostró el mensaje (p. ej. "Contraseña incorrecta").
        }
    };

    return {
        register,
        handleSubmit,
        errors,
        isSubmitting,
        onSubmit,
        showPassword,
        setShowPassword,
        recaptchaRef,
        onChangeReCaptcha,
        captchaSize,
        isButtonDisabled: isVerified
    };

}
