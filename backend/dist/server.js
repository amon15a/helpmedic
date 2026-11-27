"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app");
const env_1 = require("./config/env");
const app = (0, app_1.createApp)();
app.listen(env_1.ENV.PORT, () => {
    console.log(`====================================================`);
    console.log(`🏥 Plateforme Médicale - Backend Sécurisé HDS & RGPD`);
    console.log(`🚀 Serveur actif sur le port ${env_1.ENV.PORT}`);
    console.log(`🌐 Environnement : ${env_1.ENV.NODE_ENV}`);
    console.log(`📍 Module 1 : Pharmacies & PostGIS (/api/pharmacies)`);
    console.log(`🩺 Module 2 : Annuaire Médecins & Avis (/api/doctors)`);
    console.log(`⏰ Module 3 : Horaires & Prise de RDV (/api/appointments)`);
    console.log(`🤖 Module 4 : Chatbot d'Orientation (/api/chatbot)`);
    console.log(`====================================================`);
});
