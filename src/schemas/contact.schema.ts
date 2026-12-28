import { z } from 'zod';

export const contactSchema = z.object({
  // Los máximos son los mismos que valida el backend.
  name: z
    .string()
    .min(2, 'El nombre es obligatorio')
    .max(100, 'El nombre no puede superar los 100 caracteres'),
  email: z
    .string()
    .max(254, 'El correo no puede superar los 254 caracteres')
    .email('El correo no es válido, ejemplo: usuario@dominio.com'),
  message: z
    .string()
    .min(10, 'El mensaje debe tener al menos 10 caracteres')
    .max(5000, 'El mensaje no puede superar los 5000 caracteres'),
});

export type ContactFormData = z.infer<typeof contactSchema>;
