import { redirect } from 'next/navigation';

/** Old e-mail links still point here; the logged-in panel is being rebuilt. */
export default function SegurancaPage() {
  redirect('/conta');
}
