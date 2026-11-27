import { createApp } from './app';
import { ENV } from './config/env';

const app = createApp();

app.listen(ENV.PORT, () => {
  console.log(`====================================================`);
  console.log(`🏥 Plateforme Médicale - Backend Sécurisé HDS & RGPD`);
  console.log(`🚀 Serveur actif sur le port ${ENV.PORT}`);
  console.log(`🌐 Environnement : ${ENV.NODE_ENV}`);
  console.log(`📍 Module 1 : Pharmacies & PostGIS (/api/pharmacies)`);
  console.log(`🩺 Module 2 : Annuaire Médecins & Avis (/api/doctors)`);
  console.log(`⏰ Module 3 : Horaires & Prise de RDV (/api/appointments)`);
  console.log(`🤖 Module 4 : Chatbot d'Orientation (/api/chatbot)`);
  console.log(`====================================================`);
});
