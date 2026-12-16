import { useState } from "react";

export function useImageFallback(initialSrc: string, fallbackSrc: string) {
  // Se guarda qué src falló: si cambia initialSrc, el error deja de aplicar solo.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = failedSrc === initialSrc ? fallbackSrc : initialSrc;

  const handleError = () => {
    if (src !== fallbackSrc) {
      setFailedSrc(initialSrc);
    }
  };

  return { src, handleError };
}
