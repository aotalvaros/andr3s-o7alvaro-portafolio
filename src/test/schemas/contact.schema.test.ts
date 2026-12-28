import { describe, it, expect } from 'vitest';
import { contactSchema } from '@/schemas/contact.schema';

const valid = { name: 'Ana', email: 'ana@example.com', message: 'Hola, me interesa tu trabajo.' };

const firstError = (data: Record<string, string>) => {
  const result = contactSchema.safeParse(data);
  return result.success ? null : result.error.issues[0];
};

describe('contactSchema', () => {
  it('accepts valid data', () => {
    expect(contactSchema.safeParse(valid).success).toBe(true);
  });

  it('accepts values exactly at the limits', () => {
    const data = { name: 'a'.repeat(100), email: `${'a'.repeat(242)}@example.com`, message: 'a'.repeat(5000) };

    expect(data.email).toHaveLength(254);
    expect(contactSchema.safeParse(data).success).toBe(true);
  });

  it.each([
    ['name', 'a'.repeat(101), 'El nombre no puede superar los 100 caracteres'],
    ['email', `${'a'.repeat(243)}@example.com`, 'El correo no puede superar los 254 caracteres'],
    ['message', 'a'.repeat(5001), 'El mensaje no puede superar los 5000 caracteres'],
  ])('rejects a %s over the limit with a clear message', (field, value, message) => {
    expect(firstError({ ...valid, [field]: value })).toMatchObject({ path: [field], message });
  });

  it.each([
    ['name', 'A', 'El nombre es obligatorio'],
    ['email', 'no-es-correo', 'El correo no es válido, ejemplo: usuario@dominio.com'],
    ['message', 'corto', 'El mensaje debe tener al menos 10 caracteres'],
  ])('keeps the existing minimum rule for %s', (field, value, message) => {
    expect(firstError({ ...valid, [field]: value })).toMatchObject({ path: [field], message });
  });
});
