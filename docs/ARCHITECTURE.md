# Architecture Technique & Guide de Conception
## Plateforme Web Médicale Sécurisée (HDS & RGPD)

---

## 1. Vue d'Ensemble de l'Architecture

La plateforme adopte une architecture modulaire, découplée et prête pour la production :

```mermaid
flowchart TD
    Client["Clients Web & Mobiles (Patients / Pros / Admins)"]
    CDN["Cloud CDN / Reverse Proxy (TLS 1.3 - HSTS)"]
    NextJS["Frontend Next.js (SSR / React 18 / Tailwind / Leaflet)"]
    API["Backend Express + TypeScript (API REST Sécurisée)"]
    PostgreSQL[("PostgreSQL 16 + Extension PostGIS")]
    Redis[("Cache Redis / Rate-Limiting")]
    Twilio["Twilio SMS Gateway"]
    SendGrid["SendGrid Email Gateway"]

    Client -->|HTTPS / WSS| CDN
    CDN --> NextJS
    NextJS -->|Appels REST Typés| API
    API -->|Index Spatial GIST| PostgreSQL
    API -->|Sessions & Rate Limiting| Redis
    API -.-> Twilio
    API -.-> SendGrid
```

---

## 2. Principes Fondamentaux de Sécurité & Conformité

### 2.1 Hébergement de Données de Santé (HDS)
- **Chiffrement en transit** : Forçage systématique de TLS 1.3, en-têtes HSTS (`Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`).
- **Chiffrement au repos** : Clés de partitionnement transparentes (AES-256) sur les tables d'audiences médicales.
- **Journalisation d'audit immuable** : La table `audit_logs` trace chaque consultation, mise à jour ou suppression de donnée avec adresse IP, User-Agent, horodatage UTC et identifiant d'opérateur.

### 2.2 Authentification & 2FA (Double Facteur)
- **Hachage des mots de passe** : `bcrypt` avec facteur de travail (salt rounds = 10 minimum).
- **Jetons d'authentification** : JWT (JSON Web Tokens) signés avec secret cryptographique 256 bits, durée de vie maximale de 24 heures.
- **2FA TOTP (Time-based One-Time Password)** : Obligatoire pour les professionnels de santé (médecins, pharmaciens) et administrateurs conformément au référentiel PGSSI-S.

### 2.3 Droits RGPD
- **Minimisation des données** : Pas de collecte de données de santé identifiantes superflues.
- **Gestion du consentement** : Enregistrement crypté du consentement pour l'historique du chatbot (`consent_records`).
- **Droit à la portabilité (Art. 20)** : Endpoint `/api/users/me/export` exportant l'intégralité du profil, des créneaux et des avis au format JSON structuré.
- **Droit à l'oubli / Effacement (Art. 17)** : Endpoint `/api/users/me/delete` anonymisant de manière irréversible les rendez-vous et avis passés et purgeant les données de profil.

---

## 3. Conception des Modules Métier

### Module 1 – Localisation Spatiale des Pharmacies (PostGIS)
- **Requêtes spatiales optimisées** : Utilisation de l'opérateur spatial `ST_DWithin` et `ST_Distance_Sphere` avec index GiST sur la colonne `geom GEOMETRY(Point, 4326)`.
- **Formule de Haversine intégrée** : Calcul trigonométrique précis de la distance orthodromique en kilomètres avec tri croissant (les officines les plus proches apparaissent en tête).
- **Régime de garde dynamique** : Table `pharmacy_on_duty` indexée par date et région pour injecter instantanément le statut de garde (de nuit ou dominicale).

### Module 2 – Annuaire des Médecins & Prise de Rendez-vous
- **Recherche multi-critères** : Filtrage par spécialité médicale, ville, nom, conventionnement (Secteur 1 / 2) et disponibilité en téléconsultation.
- **Anti-Concurrence (Slot Locking)** : Verrouillage temporaire de 5 minutes (`locked_until`) dès qu'un patient sélectionne un créneau, empêchant les réservations simultanées conflictuelles.
- **Modération des avis** : Circuit de validation obligatoire par un administrateur (`pending` -> `approved` ou `rejected`) pour éviter les contenus diffamatoires ou non conformes au code de déontologie médicale.

### Module 3 – Calcul Temps Réel "Ouvert / Fermé"
L'algorithme de calcul évalue en continu :
1. Le jour de la semaine (`0` pour dimanche à `6` pour samedi).
2. L'heure de référence courante convertie en minutes depuis minuit.
3. Les sous-créneaux de la journée :
   - Matinée : `open_morning` à `close_morning`
   - Pause méridienne : `close_morning` à `open_afternoon` -> Déclenche `Fermé · Réouverture à 14:00`
   - Après-midi : `open_afternoon` à `close_afternoon`
   - Pré-fermeture : si $\le$ 30 minutes avant fermeture -> Déclenche `Ferme bientôt`
   - Après fermeture : Calcul automatique du jour et de l'heure de prochaine ouverture (`nextOpening`).
4. **Priorité absolue de garde** : Si l'officine est d'astreinte, le statut `De garde (Urgences)` outrepasse les horaires habituels.

### Module 4 – Chatbot d'Orientation & Filet de Sécurité
- **Cadre réglementaire** : Outil d'orientation stricte sans acte de diagnostic médical. Avertissement affiché de façon proéminente à l'entrée de la conversation.
- **Moteur Red-Flag (Urgences Vitales)** : Analyse lexicale et sémantique prioritaire détectant instantanément les motifs d'urgence (Infarctus, Signes AVC FAST, Détresse respiratoire aiguë, Anaphylaxie, Hémorragies).
- **Routage d'urgence** : Interruption immédiate du questionnaire, alerte rouge clignotante et boutons d'appel direct vers le 15 (SAMU) et le 112.
- **Arbre décisionnel clinique** : Groupement symptomatique orientant vers la spécialité la plus pertinente (Dermatologue, Cardiologue, Ophtalmologue, Pédiatre, etc.).
- **Multilingue** : Support natif du Français, de l'Anglais et de l'Arabe.

---

## 4. Stratégie de Montée en Charge (1 000 Utilisateurs Simultanés)

1. **Base de données** :
   - Index GiST spatiaux sur les coordonnées GPS.
   - Pool de connexions dimensionné (`max: 20` par réplica backend).
   - Lecture répliquée (Read Replicas) pour la consultation des annuaires.
2. **Frontend** :
   - Rendu hybride Next.js (SSR pour le SEO des fiches praticiens + SSG pour les pages statiques).
   - Mise en cache CDN des tuiles cartographiques OpenStreetMap.
3. **Backend** :
   - Stateless (pas de session en mémoire vive serveur) grâce aux JWT.
   - Clustering Node.js via PM2 ou déploiement Kubernetes horizontal (HPA).
