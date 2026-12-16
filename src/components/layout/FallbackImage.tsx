"use client";

import Image, { ImageProps } from "next/image";
import { useState } from "react";

interface FallbackImageProps extends ImageProps {
  fallbackSrc?: string;
}

export function FallbackImage({
  src,
  fallbackSrc = "/assets/iconNofound.png",
  alt,
  ...rest
}: FallbackImageProps) {
  // Se guarda qué src falló: si cambia el src, el error deja de aplicar solo,
  // sin necesidad de un efecto que reinicie el estado.
  const [failedSrc, setFailedSrc] = useState<FallbackImageProps["src"] | null>(null);
  const hasError = failedSrc === src;

  return (
    <Image
      {...rest}
      src={hasError ? fallbackSrc : src}
      alt={alt}
      onError={() => {
        if (!hasError) setFailedSrc(src);
      }}
    />
  );
}
