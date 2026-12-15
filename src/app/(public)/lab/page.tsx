import { redirect } from 'next/navigation';

// /lab no tiene contenido propio: redirige al inicio desde el servidor.
export default function LabPage() {
  redirect('/');
}
