'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode, useState } from 'react';
import { CommandPaletteProvider } from '@/providers/CommandPaletteProvider';

export function Providers({ children }: { readonly children: ReactNode }) {
  // Un solo QueryClient por montaje: crearlo en cada render vaciaría la caché
  // y repetiría las consultas al backend.
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <CommandPaletteProvider>
        {children}
      </CommandPaletteProvider>
    </QueryClientProvider>
  );
}
