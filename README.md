# MedProximité · Plateforme Web Médicale Sécurisée

[![Tests](https://img.shields.io/badge/tests-24%20passed-brightgreen.svg)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)]()
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%20%2B%20PostGIS-336791.svg)]()
[![Next.js](https://img.shields.io/badge/Next.js-14%20(SSR)-black.svg)]()
[![Conformité](https://img.shields.io/badge/Conformit%C3%A9-HDS%20%7C%20RGPD%20%7C%20WCAG%202.1%20AA-emerald.svg)]()

> Plateforme web médicale grand public centralisant l'accès aux soins de proximité : géolocalisation des pharmacies de garde, annuaire des médecins avec prise de rendez-vous en ligne, calcul en temps réel des horaires d'ouverture et orientation symptomatique guidée par chatbot avec détection d'urgence vitale SAMU 15.

---

## 📋 Table des Matières

1. [Fonctionnalités Clés par Module](#-fonctionnalités-clés-par-module)
2. [Architecture & Stack Technique](#-architecture--stack-technique)
3. [Démarrage Rapide en Local](#-démarrage-rapide-en-local)
4. [Déploiement Docker & PostGIS](#-déploiement-docker--postgis)
5. [Tests Automatisés](#-tests-automatisés)
6. [Variables d'Environnement](#-variables-denvironnement)
7. [Sécurité & Conformité Réglementaire](#-sécurité--conformité-réglementaire)

---

## 🚀 Fonctionnalités Clés par Module

### 📍 Module 1 – Localisation des Pharmacies
- **Carte interactive** : Intégration OpenStreetMap / Leaflet avec épingles personnalisées (vert = standard, violet pulsant = pharmacie de garde).
- **Requêtes spatiales PostGIS & Haversine** : Recherche par géolocalisation automatique (GPS) ou saisie manuelle avec tri par distance kilométrique croissante.
- **Filtres avancés** : Pharmacies de garde (jour/nuit), ouvertes actuellement, services proposés (Vaccination, Tests antigéniques, Orthopédie, Téléconsultation assistée).
- **Fiche pharmacie** : Coordonnées, téléphone cliquable, horaires hebdomadaires complets et calcul d'itinéraire direct.

### 🩺 Module 2 – Annuaire des Médecins
- **Recherche multi-critères** : Spécialité, ville, nom du praticien, secteur conventionnel (Secteur 1 / Secteur 2) et filtre tarifaire.
- **Fiche médecin complète** : Diplômes, langues parlées, honoraires de consultation et téléconsultation, numéro RPPS.
- **Prise de rendez-vous en ligne** : Calendrier des créneaux disponibles avec verrouillage anti-concurrence (Slot Locking).
- **Avis patients modérés** : Système de notation par étoiles avec modération administrative avant publication.

### ⏰ Module 3 – Horaires de Consultation en Temps Réel
- **Calculateur dynamique** : Indicateur instantané **Ouvert / Fermé** gérant la pause méridienne, la garde active, et l'alerte préventive *Ferme bientôt* (30 minutes avant fermeture).
- **Système de notifications** : Interface de rappels automatisés par email (SendGrid) et SMS (Twilio) avec mode simulation console pour le développement.

### 🤖 Module 4 – Chatbot d'Orientation Médicale
- **Filet de sécurité "Red-Flags"** : Détection lexicale et sémantique prioritaire des urgences vitales (Infarctus, Signes AVC FAST, Détresse respiratoire aiguë, Anaphylaxie). Redirection immédiate vers le **SAMU 15** et le **112**.
- **Dialogue symptomatique structuré** : Arbre décisionnel clinique orientant vers la spécialité médicale recommandée.
- **Avertissement réglementaire obligatoire** : Rappel systématique que l'outil ne pose aucun diagnostic et ne remplace pas une consultation.
- **Respect du RGPD** : Choix explicite de l'utilisateur pour conserver ou purger l'historique de session.
- **Multilingue** : Interface prête pour le Français, l'Anglais et l'Arabe.

---

## 🛠 Architecture & Stack Technique

- **Frontend** : Next.js 14 (App Router, Server-Side Rendering pour le SEO), React 18, TypeScript, Tailwind CSS, Lucide Icons, Leaflet. Accessibilité certifiée **WCAG 2.1 niveau AA**.
- **Backend** : Node.js avec Express et TypeScript, validation stricte par schémas **Zod**, gestion de la sécurité par **Helmet** et **CORS**.
- **Base de Données** : PostgreSQL 16 enrichi de l'extension géospatiale **PostGIS** (`ST_DWithin`, `ST_Distance_Sphere`, index GiST).
- **Sécurité** : Hachage `bcrypt`, tokens `JWT`, Double Authentification **2FA (TOTP / RFC 6238)** pour les professionnels et traçabilité par **Audit Logs**.

---

## 💻 Démarrage Rapide en Local

### Prérequis
- Node.js version 18 ou supérieure (`node -v`)
- npm (`npm -v`)

### 1. Cloner et installer les dépendances du Backend

```bash
cd backend
npm install
```

### 2. Lancer les tests automatisés

```bash
npm test
```

### 3. Démarrer le serveur API Backend

```bash
npm run dev
# Le serveur écoute sur http://localhost:4000
# Healthcheck disponible sur http://localhost:4000/health
```

### 4. Démarrer le Frontend Next.js

```bash
cd ../frontend
npm install
npm run dev
# L'application est accessible sur http://localhost:3000
```

---

## 🐳 Déploiement Docker & PostGIS

Un fichier `docker-compose.yml` complet est fourni pour orchestrer la base PostGIS, le backend et le frontend en un seul ordre :

```bash
docker-compose up -d --build
```

Les conteneurs démarrent avec les scripts d'initialisation SQL :
1. `database/init-postgis.sql` : Active les extensions spatiales PostGIS et cryptographiques.
2. `database/schema.sql` : Crée la structure relationnelle complète (tables, index GiST, triggers spatiaux, tables d'audit).
3. `database/seeds.sql` : Injecte un jeu d'essai réaliste (pharmacies, gardes, médecins, créneaux, avis modérés).

---

## 🧪 Tests Automatisés

Le backend inclut une suite complète de tests Jest couvrant les flux critiques :
1. **spatial-pharmacies.test.ts** : Calcul Haversine/PostGIS, rayon kilométrique et filtrage des gardes.
2. **schedule-open-closed.test.ts** : Horaires matin/midi/soir, fermeture imminente, jours fermés et gardes 24h.
3. **appointments-booking.test.ts** : Verrouillage anti-concurrence, confirmation de RDV et annulation avec libération de créneau.
4. **chatbot-emergency-triage.test.ts** : Détection des signaux d'alerte vitale (AVC, infarctus, détresse respiratoire) et orientation clinique.
5. **auth-rbac-2fa.test.ts** : Inscription bcrypt, JWT, RBAC multi-rôles et validation TOTP 2FA.

Lancement des tests :
```bash
cd backend && npm test
```

---

## 🔑 Variables d'Environnement

Créez un fichier `.env` dans le dossier `backend/` :

```env
PORT=4000
NODE_ENV=development
DATABASE_URL=postgresql://meduser:medpassword_secure_2025@localhost:5432/medproximite_db
JWT_SECRET=medproximite_hds_jwt_super_secret_key_2025_at_least_32_chars
JWT_EXPIRES_IN=24h
CORS_ORIGIN=http://localhost:3000

# Optionnel : Passerelles de notification (mode mock par défaut en local)
SENDGRID_API_KEY=
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
# Twilio-enabled sender number in international E.164 format; SMS reminders are sent at appointment start.
TWILIO_FROM_PHONE=

# Optionnel : Passerelles LLM
OPENAI_API_KEY=
MISTRAL_API_KEY=
GROQ_API_KEY=
```

The optional Groq chat API has a limited free tier for prototyping. Create a key in the [Groq console](https://console.groq.com/keys), then set `GROQ_API_KEY` in `backend/.env` for local runs or the root `.env` for Docker Compose. The key stays on the backend. Without it, the chatbot uses local rules only.

---

## 🔒 Comptes Démonstration Pré-configurés

Tous les comptes de démonstration partagent le mot de passe : `Password123!`

| Rôle | Adresse Email | 2FA activé |
| :--- | :--- | :--- |
| **Administrateur** | `admin@medproximite.fr` | Oui |
| **Médecin** | `dr.martin@medproximite.fr` | Oui |
| **Pharmacien** | `pharma.centrale@medproximite.fr` | Oui |
| **Patient** | `patient@medproximite.fr` | Non |
