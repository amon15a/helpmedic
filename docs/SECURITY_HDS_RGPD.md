# Conformité Réglementaire, HDS & Protection des Données (RGPD)

## 1. Cadre d'Hébergement de Données de Santé (HDS)

En France et dans l'Union Européenne, les données de santé à caractère personnel sont strictement protégées (Articles L.1111-8 et R.1111-9 et suivants du Code de la Santé Publique). La plateforme est architecturée conformément aux six activités du référentiel HDS :

1. **Mise à disposition et maintien en conditions opérationnelles de sites physiques** : Hébergement exclusivement au sein de datacenters certifiés ISO 27001 et HDS situés dans l'Espace Économique Européen.
2. **Mise à disposition de l'infrastructure matérielle** : Cloisonnement strict des environnements de préproduction et de production.
3. **Mise à disposition de l'infrastructure logicielle** : Bases de données PostgreSQL managées avec chiffrement natif au repos (AES-256) et extension spatiale PostGIS certifiée.
4. **Mise à disposition et maintien de la plateforme virtuelle** : Conteneurs Docker sans privilège (`non-root user`) et analyse continue des vulnérabilités d'images.
5. **Administration et exploitation de l'infrastructure** : Accès administrateur obligatoirement restreint par clé SSH avec bastion et authentification multi-facteurs (MFA).
6. **Sauvegarde externalisée des données de santé** : Sauvegardes chiffrées quotidiennes avec rétention glissante et tests réguliers de restauration (PRA/PCA).

---

## 2. Conformité au RGPD (Règlement Général sur la Protection des Données)

### 2.1 Principes de Minimisation & Finalité (Art. 5)
- Seules les données strictement requises pour la prise de rendez-vous (nom, prénom, coordonnées, motif général) sont demandées.
- Le chatbot n'exige aucune création de compte préalable pour une simple orientation.

### 2.2 Gestion Explicite du Consentement (Art. 7)
- À l'initialisation du chatbot, l'utilisateur choisit explicitement entre :
  - Un mode anonyme éphémère (aucune conservation de session).
  - Un mode avec historique local consenti (enregistré dans `consent_records` avec horodatage UTC et IP).

### 2.3 Droits des Personnes Concernées
- **Droit d'accès et à la portabilité (Art. 20)** : Téléchargement direct d'une archive JSON de toutes les interactions via `/api/users/me/export`.
- **Droit à l'oubli / Rectification (Art. 17)** : Suppression immédiate et irréversible de l'identité via `/api/users/me/delete`. Les rendez-vous passés conservés pour des obligations de tenue comptable sont automatiquement purgés de tout nom, numéro de téléphone ou adresse email.

---

## 3. Sécurité Applicative (OWASP Top 10)

- **Injection SQL** : Protection native via requêtes paramétrées du driver SQL PostgreSQL et ORM.
- **Cross-Site Scripting (XSS)** : En-têtes HTTP `Content-Security-Policy` stricts et assainissement systématique des entrées utilisateurs (Zod schemas).
- **Broken Access Control** : Middleware RBAC `requireRole` combiné au gardien `require2FA` garantissant qu'un patient ne peut accéder à la modération ou qu'un praticien ne peut modifier les créneaux d'un confrère.
- **Anti-Concurrence / Race Conditions** : Mécanisme de verrou atomique de créneau (`lockSlot`) avec expiration automatique, interdisant le sur-booking.
