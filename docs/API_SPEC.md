# Spécification Technique de l'API REST
## Plateforme Médicale Sécurisée (Format OpenAPI / Endpoints)

---

### Authentification & 2FA (`/api/auth`)

| Méthode | Endpoint | Description | Protection |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Inscription sécurisée (Patient, Médecin, Pharmacien) | Public |
| `POST` | `/api/auth/login` | Connexion par email + mot de passe (retourne `requires2FA`) | Public |
| `POST` | `/api/auth/2fa/setup` | Génère un secret TOTP et un QR Code en base64 | JWT requis |
| `POST` | `/api/auth/2fa/verify` | Valide le code TOTP à 6 chiffres et active le 2FA | JWT requis |
| `GET` | `/api/auth/me` | Récupère le profil de l'utilisateur connecté | JWT requis |

---

### Module 1 – Pharmacies & PostGIS (`/api/pharmacies`)

| Méthode | Endpoint | Description | Paramètres de requête |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/pharmacies/search` | Recherche spatiale et filtres | `latitude`, `longitude`, `radius_km`, `city`, `on_duty_only`, `open_now_only`, `service` |
| `GET` | `/api/pharmacies/on-duty` | Liste des pharmacies de garde | `region`, `date` (YYYY-MM-DD) |
| `GET` | `/api/pharmacies/:id` | Fiche détaillée avec horaires et gardes | `id` (UUID) |
| `POST` | `/api/pharmacies/on-duty` | Enregistrement de créneau de garde | Réservé Pharmacien / Admin (2FA exigé) |

---

### Module 2 – Médecins & Avis Modérés (`/api/doctors`)

| Méthode | Endpoint | Description | Paramètres / Corps |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/doctors/search` | Annuaire multi-critères | `specialty`, `city`, `name`, `max_rate`, `sector`, `teleconsult_only` |
| `GET` | `/api/doctors/:id` | Fiche complète praticien | Profil, diplômes, langues, tarifs, avis approuvés |
| `POST` | `/api/doctors/:id/reviews` | Dépôt d'un avis patient | `{ rating: 1..5, comment: string, patient_name: string }` |
| `GET` | `/api/doctors/admin/reviews/pending` | File de modération des avis | Réservé Admin |
| `PATCH`| `/api/doctors/admin/reviews/:id/moderate` | Approbation ou rejet d'un avis | `{ status: "approved" \| "rejected" }` (Admin) |

---

### Module 3 – Rendez-vous & Anti-Concurrence (`/api/appointments`)

| Méthode | Endpoint | Description | Corps de requête |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/appointments/lock-slot` | Verrouillage temporaire de 5 min | `{ slot_id: string }` |
| `POST` | `/api/appointments/book` | Confirmation et notification | `{ slot_id, patient_name, patient_email, patient_phone, reason }` |
| `POST` | `/api/appointments/:id/cancel`| Annulation et libération du créneau | `{ reason?: string }` |
| `GET` | `/api/appointments/my` | Historique des rendez-vous du patient | JWT patient |

---

### Module 4 – Chatbot d'Orientation Médicale (`/api/chatbot`)

| Méthode | Endpoint | Description | Corps de requête |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/chatbot/start` | Initialise la session & délivre l'avertissement | `{ consent_given: boolean, language: "fr" \| "en" \| "ar" }` |
| `POST` | `/api/chatbot/message` | Évaluation d'urgence + arbre clinique | `{ session_token: string, message: string }` |
| `DELETE`| `/api/chatbot/session/:token` | Droit à l'oubli / Purge de l'historique | Token de session |

---

### Conformité RGPD & Audit (`/api/users`)

| Méthode | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/users/me/consents` | Enregistrement de consentement daté avec IP |
| `GET` | `/api/users/me/export` | Droit à la portabilité (Export JSON complet Art. 20) |
| `DELETE`| `/api/users/me/delete` | Droit à l'oubli : Anonymisation des données de santé (Art. 17) |
| `GET` | `/api/users/admin/audit-logs` | Consultation des logs d'accès audités (Admin) |
