import type { Metadata } from "next";

// La página de login es de cliente y no puede exportar metadata; se define aquí.
export const metadata: Metadata = {
  title: "Iniciar sesión",
  robots: { index: false, follow: false },
};

export default function LoginLayout({ children }: { readonly children: React.ReactNode }) {
  return children;
}
