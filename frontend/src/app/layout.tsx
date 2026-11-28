import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { EmergencyBanner } from '../components/EmergencyBanner';
import { MotionEffects } from '../components/MotionEffects';

export const metadata: Metadata = {
  title: 'MedProximité · Accès aux Soins, Pharmacies de Garde & Rendez-vous Médicaux',
  description:
    'Trouvez une pharmacie de garde ouverte en temps réel, prenez rendez-vous avec un médecin conventionné et bénéficiez d\'une orientation médicale préliminaire sécurisée.',
  keywords: [
    'pharmacie de garde',
    'médecin généraliste',
    'prise de rendez-vous médical',
    'urgence médicale SAMU 15',
    'santé de proximité',
    'téléconsultation',
  ],
  authors: [{ name: 'MedProximité Santé' }],
  metadataBase: new URL('https://medproximite.fr'),
  openGraph: {
    title: 'MedProximité - La santé de proximité simplifiée et sécurisée',
    description: 'Pharmacies de garde en temps réel, annuaire des médecins et orientation symptomatique sans attente.',
    type: 'website',
    locale: 'fr_FR',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className="h-full scroll-smooth">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 antialiased selection:bg-medical-200">
        <MotionEffects />
        <EmergencyBanner />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
