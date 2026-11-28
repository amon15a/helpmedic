-- ============================================================================
-- DONNÉES DE DÉMONSTRATION RÉALISTES POUR ENVIRONNEMENT DE TEST & DEV
-- Passwords par défaut : 'Password123!' (haché bcrypt $2b$10$...)
-- ============================================================================

-- 1. Utilisateurs démo (Admin, Médecin, Pharmacien, Patient)
INSERT INTO users (id, email, password_hash, role, first_name, last_name, phone, two_factor_secret, two_factor_enabled)
VALUES
('a0000000-0000-0000-0000-000000000001', 'admin@medproximite.fr', '$2a$10$N.ZpP5Yx5d7hI3Qy9aF9eeV2G47Zt7VfBqGeqr1pB010qB8b0xXhW', 'admin', 'Alexandre', 'Admin', '+33140000001', 'JBSWY3DPEHPK3PXP', TRUE),
('d0000000-0000-0000-0000-000000000001', 'dr.martin@medproximite.fr', '$2a$10$N.ZpP5Yx5d7hI3Qy9aF9eeV2G47Zt7VfBqGeqr1pB010qB8b0xXhW', 'doctor', 'Sophie', 'Martin', '+33140000002', 'JBSWY3DPEHPK3PXP', TRUE),
('d0000000-0000-0000-0000-000000000002', 'dr.benali@medproximite.fr', '$2a$10$N.ZpP5Yx5d7hI3Qy9aF9eeV2G47Zt7VfBqGeqr1pB010qB8b0xXhW', 'doctor', 'Karim', 'Benali', '+33140000003', NULL, FALSE),
('p0000000-0000-0000-0000-000000000001', 'pharma.centrale@medproximite.fr', '$2a$10$N.ZpP5Yx5d7hI3Qy9aF9eeV2G47Zt7VfBqGeqr1pB010qB8b0xXhW', 'pharmacist', 'Pierre', 'Lemoine', '+33140000004', 'JBSWY3DPEHPK3PXP', TRUE),
('u0000000-0000-0000-0000-000000000001', 'patient@medproximite.fr', '$2a$10$N.ZpP5Yx5d7hI3Qy9aF9eeV2G47Zt7VfBqGeqr1pB010qB8b0xXhW', 'patient', 'Claire', 'Dubois', '+33612345678', NULL, FALSE)
ON CONFLICT (email) DO NOTHING;

-- 2. Pharmacies (Paris centre, Lyon, Marseille)
INSERT INTO pharmacies (id, name, address, city, postal_code, latitude, longitude, geom, phone, email, photo_url, services)
VALUES
('f1000000-0000-0000-0000-000000000001', 'Pharmacie Centrale de l''Opéra', '14 Boulevard des Capucines', 'Paris', '75009', 48.8708, 2.3322, ST_SetSRID(ST_MakePoint(2.3322, 48.8708), 4326), '01 42 65 24 59', 'contact@pharma-opera.fr', 'https://images.unsplash.com/photo-1586015555751-63bb77f4322a?w=600&auto=format&fit=crop&q=80', ARRAY['Vaccination', 'Tests antigéniques', 'Orthopédie', 'Téléconsultation assistée', 'Borne mise à jour Vitale']),
('f1000000-0000-0000-0000-000000000002', 'Pharmacie Saint-Germain 24h/24', '45 Rue de Rennes', 'Paris', '75006', 48.8525, 2.3308, ST_SetSRID(ST_MakePoint(2.3308, 48.8525), 4326), '01 45 48 53 44', 'urgences@pharmasaintgermain.fr', 'https://images.unsplash.com/photo-1576602976047-174e57a47881?w=600&auto=format&fit=crop&q=80', ARRAY['Garde de nuit permanente', 'Vaccination', 'Matériel médical', 'Livraison à domicile']),
('f1000000-0000-0000-0000-000000000003', 'Pharmacie des Cordeliers', '12 Place des Cordeliers', 'Lyon', '69002', 45.7634, 4.8360, ST_SetSRID(ST_MakePoint(4.8360, 45.7634), 4326), '04 78 42 12 34', 'cordeliers@pharmalyon.fr', 'https://images.unsplash.com/photo-1631549916768-4119b2e5f926?w=600&auto=format&fit=crop&q=80', ARRAY['Vaccination', 'Herboristerie', 'Orthopédie']),
('f1000000-0000-0000-0000-000000000004', 'Pharmacie du Vieux-Port', '8 Quai du Port', 'Marseille', '13002', 43.2965, 5.3698, ST_SetSRID(ST_MakePoint(5.3698, 43.2965), 4326), '04 91 90 20 20', 'vieuxport@pharmamarseille.fr', 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=600&auto=format&fit=crop&q=80', ARRAY['Vaccination', 'Téléconsultation assistée', 'Premiers secours']),
('f2000000-0000-0000-0000-000000000001', 'Pharmacie Centrale de Gafsa', 'Avenue Habib Bourguiba', 'Gafsa', '2100', 34.4250, 8.7842, ST_SetSRID(ST_MakePoint(8.7842, 34.4250), 4326), '76 22 55 10', 'pharma.gafsa@medproximite.tn', 'https://images.unsplash.com/photo-1586015555751-63bb77f4322a?w=600&auto=format&fit=crop&q=80', ARRAY['Garde de nuit', 'Vaccination', 'Matériel médical', 'Premiers secours']),
('f2000000-0000-0000-0000-000000000002', 'Pharmacie de la Gare - El Ksar', 'Route de Tozeur, El Ksar', 'Gafsa', '2111', 34.3980, 8.8020, ST_SetSRID(ST_MakePoint(8.8020, 34.3980), 4326), '76 21 00 44', 'gare.elksar@medproximite.tn', 'https://images.unsplash.com/photo-1631549916768-4119b2e5f926?w=600&auto=format&fit=crop&q=80', ARRAY['Vaccination', 'Tests rapides', 'Orthopédie'])
ON CONFLICT (id) DO NOTHING;

-- 3. Pharmacies de Garde (Aujourd'hui et à venir)
INSERT INTO pharmacy_on_duty (pharmacy_id, region, duty_date, start_time, end_time, is_night_duty, is_sunday_duty, notes)
VALUES
('f1000000-0000-0000-0000-000000000001', 'Île-de-France', CURRENT_DATE, '20:00:00', '08:00:00', TRUE, FALSE, 'Sonnette d''urgence à l''entrée avec ordonnance obligatoire la nuit.'),
('f1000000-0000-0000-0000-000000000002', 'Île-de-France', CURRENT_DATE, '00:00:00', '23:59:59', TRUE, TRUE, 'Garde 24/24 en continu.'),
('f1000000-0000-0000-0000-000000000003', 'Auvergne-Rhône-Alpes', CURRENT_DATE, '20:00:00', '08:00:00', TRUE, FALSE, 'Garde de nuit secteur Lyon 2ème.'),
('f2000000-0000-0000-0000-000000000001', 'Gafsa', CURRENT_DATE, '20:00:00', '08:00:00', TRUE, FALSE, 'Pharmacie de garde de nuit - Gafsa Centre')
ON CONFLICT DO NOTHING;

-- 4. Médecins
INSERT INTO doctors (id, user_id, name, specialty, address, city, postal_code, latitude, longitude, geom, phone, email, rpps_number, diplomas, languages, rates_consultation, rates_teleconsult, sector, is_conventioned, teleconsultation_available, photo_url, biography)
VALUES
('d1000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'Dr. Sophie Martin', 'Médecin généraliste', '28 Rue Tronchet', 'Paris', '75008', 48.8732, 2.3255, ST_SetSRID(ST_MakePoint(2.3255, 48.8732), 4326), '01 42 68 55 10', 'dr.martin@medproximite.fr', '10003487291', ARRAY['Diplôme d''État de docteur en médecine (Paris Descartes)', 'DU Santé de l''enfant et pédiatrie'], ARRAY['Français', 'Anglais'], 26.50, 25.00, 1, TRUE, TRUE, 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=600&auto=format&fit=crop&q=80', 'Prise en charge globale des adultes et des enfants. Suivi des pathologies chroniques, médecine préventive et bilans de santé.'),
('d1000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000002', 'Dr. Karim Benali', 'Cardiologue', '10 Rue de la Paix', 'Paris', '75002', 48.8698, 2.3301, ST_SetSRID(ST_MakePoint(2.3301, 48.8698), 4326), '01 40 20 89 77', 'dr.benali@medproximite.fr', '10008472910', ARRAY['Ancien Interne des Hôpitaux de Paris', 'DIU Échocardiographie Doppler'], ARRAY['Français', 'Arabe', 'Anglais'], 75.00, 60.00, 2, TRUE, TRUE, 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=600&auto=format&fit=crop&q=80', 'Cardiologie clinique, hypertension artérielle, bilan d''effort, échographie cardiaque transthoracique.'),
('d1000000-0000-0000-0000-000000000003', NULL, 'Dr. Hélène Roussel', 'Dermatologue', '18 Rue Victor Hugo', 'Lyon', '69002', 45.7538, 4.8315, ST_SetSRID(ST_MakePoint(4.8315, 45.7538), 4326), '04 72 32 11 00', 'dr.roussel@cabinetlyon.fr', '10009182374', ARRAY['DES Dermatologie et Vénérologie', 'DU Dermoscopie optique'], ARRAY['Français'], 60.00, 50.00, 2, TRUE, FALSE, 'https://images.unsplash.com/photo-1594824813583-04ef975d9333?w=600&auto=format&fit=crop&q=80', 'Dépistage des tumeurs cutanées, dermatologie générale, acné, eczéma et psoriasis.'),
('d1000000-0000-0000-0000-000000000004', NULL, 'Dr. Marc Legrand', 'Pédiatre', '5 Rue Paradis', 'Marseille', '13001', 43.2933, 5.3768, ST_SetSRID(ST_MakePoint(5.3768, 43.2933), 4326), '04 91 33 44 55', 'dr.legrand@pediatrie-marseille.fr', '10001928374', ARRAY['DES Pédiatrie', 'DIU Néonatologie'], ARRAY['Français', 'Anglais'], 38.00, 35.00, 1, TRUE, TRUE, 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=600&auto=format&fit=crop&q=80', 'Suivi du nouveau-né, de l''enfant et de l''adolescent. Vaccinations et bilans réguliers de croissance.'),
('d2000000-0000-0000-0000-000000000001', NULL, 'Dr. Mohamed Trabelsi', 'Cardiologue', 'Avenue Habib Bourguiba', 'Gafsa', '2100', 34.4245, 8.7838, ST_SetSRID(ST_MakePoint(8.7838, 34.4245), 4326), '76 22 40 80', 'dr.trabelsi@med-gafsa.tn', '21008472910', ARRAY['Faculté de Médecine de Sousse', 'Cardiologie clinique'], ARRAY['Arabe', 'Français'], 50.00, 40.00, 1, TRUE, TRUE, 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=600&auto=format&fit=crop&q=80', 'Cardiologie clinique, hypertension artérielle, épreuve d’effort et échocardiographie Doppler.'),
('d2000000-0000-0000-0000-000000000002', NULL, 'Dr. Leila Mansour', 'Médecin généraliste', 'Cité Ennour, Boulevard 14 Janvier', 'Gafsa', '2100', 34.4290, 8.7890, ST_SetSRID(ST_MakePoint(8.7890, 34.4290), 4326), '76 22 70 15', 'dr.mansour@med-gafsa.tn', '21003487291', ARRAY['Faculté de Médecine de Monastir', 'Médecine générale'], ARRAY['Arabe', 'Français'], 35.00, 30.00, 1, TRUE, TRUE, 'https://images.unsplash.com/photo-1594824813583-04ef975d9333?w=600&auto=format&fit=crop&q=80', 'Consultations adultes et enfants, suivi diabète, médecine préventive et bilans annuels.')
ON CONFLICT (id) DO NOTHING;

-- 5. Horaires d'Ouverture (Lundi=1 à Samedi=6)
-- Pharmacie Centrale de l'Opéra (Lundi au Samedi 08:30-19:30 continu)
INSERT INTO opening_hours (entity_type, entity_id, day_of_week, open_morning, close_morning, open_afternoon, close_afternoon, is_closed)
VALUES
('pharmacy', 'f1000000-0000-0000-0000-000000000001', 1, '08:30', '12:30', '14:00', '19:30', FALSE),
('pharmacy', 'f1000000-0000-0000-0000-000000000001', 2, '08:30', '12:30', '14:00', '19:30', FALSE),
('pharmacy', 'f1000000-0000-0000-0000-000000000001', 3, '08:30', '12:30', '14:00', '19:30', FALSE),
('pharmacy', 'f1000000-0000-0000-0000-000000000001', 4, '08:30', '12:30', '14:00', '19:30', FALSE),
('pharmacy', 'f1000000-0000-0000-0000-000000000001', 5, '08:30', '12:30', '14:00', '19:30', FALSE),
('pharmacy', 'f1000000-0000-0000-0000-000000000001', 6, '09:00', '12:30', '14:00', '19:00', FALSE),
('pharmacy', 'f1000000-0000-0000-0000-000000000001', 0, NULL, NULL, NULL, NULL, TRUE)
ON CONFLICT DO NOTHING;

-- Pharmacie 24/24 (Ouverte 7j/7)
INSERT INTO opening_hours (entity_type, entity_id, day_of_week, open_morning, close_morning, open_afternoon, close_afternoon, is_closed)
SELECT 'pharmacy', 'f1000000-0000-0000-0000-000000000002', generate_series(0, 6), '00:00', '12:00', '12:00', '23:59', FALSE
ON CONFLICT DO NOTHING;

-- Dr. Sophie Martin (Lundi au Vendredi)
INSERT INTO opening_hours (entity_type, entity_id, day_of_week, open_morning, close_morning, open_afternoon, close_afternoon, is_closed)
VALUES
('doctor', 'd1000000-0000-0000-0000-000000000001', 1, '09:00', '12:30', '14:00', '18:30', FALSE),
('doctor', 'd1000000-0000-0000-0000-000000000001', 2, '09:00', '12:30', '14:00', '18:30', FALSE),
('doctor', 'd1000000-0000-0000-0000-000000000001', 3, '09:00', '12:30', '14:00', '18:30', FALSE),
('doctor', 'd1000000-0000-0000-0000-000000000001', 4, '09:00', '12:30', '14:00', '18:30', FALSE),
('doctor', 'd1000000-0000-0000-0000-000000000001', 5, '09:00', '12:30', '14:00', '18:00', FALSE),
('doctor', 'd1000000-0000-0000-0000-000000000001', 6, '09:00', '12:00', NULL, NULL, FALSE),
('doctor', 'd1000000-0000-0000-0000-000000000001', 0, NULL, NULL, NULL, NULL, TRUE),
-- Dr Mohamed Trabelsi (Gafsa)
('doctor', 'd2000000-0000-0000-0000-000000000001', 1, '08:30', '13:00', '14:30', '18:00', FALSE),
('doctor', 'd2000000-0000-0000-0000-000000000001', 2, '08:30', '13:00', '14:30', '18:00', FALSE),
('doctor', 'd2000000-0000-0000-0000-000000000001', 3, '08:30', '13:00', '14:30', '18:00', FALSE),
('doctor', 'd2000000-0000-0000-0000-000000000001', 4, '08:30', '13:00', '14:30', '18:00', FALSE),
('doctor', 'd2000000-0000-0000-0000-000000000001', 5, '08:30', '13:00', '14:30', '18:00', FALSE),
('doctor', 'd2000000-0000-0000-0000-000000000001', 6, '08:30', '12:30', NULL, NULL, FALSE),
('doctor', 'd2000000-0000-0000-0000-000000000001', 0, NULL, NULL, NULL, NULL, TRUE)
ON CONFLICT DO NOTHING;

-- 6. Créneaux de RDV disponibles
INSERT INTO appointment_slots (id, doctor_id, start_time, end_time, is_teleconsult, status)
VALUES
('s1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', NOW() + INTERVAL '1 day 9 hours', NOW() + INTERVAL '1 day 9 hours 30 minutes', FALSE, 'available'),
('s1000000-0000-0000-0000-000000000002', 'd1000000-0000-0000-0000-000000000001', NOW() + INTERVAL '1 day 10 hours', NOW() + INTERVAL '1 day 10 hours 30 minutes', TRUE, 'available'),
('s1000000-0000-0000-0000-000000000003', 'd1000000-0000-0000-0000-000000000001', NOW() + INTERVAL '1 day 14 hours', NOW() + INTERVAL '1 day 14 hours 30 minutes', FALSE, 'available'),
('s1000000-0000-0000-0000-000000000004', 'd1000000-0000-0000-0000-000000000002', NOW() + INTERVAL '2 days 10 hours', NOW() + INTERVAL '2 days 10 hours 45 minutes', FALSE, 'available'),
('s1000000-0000-0000-0000-000000000005', 'd1000000-0000-0000-0000-000000000002', NOW() + INTERVAL '2 days 14 hours', NOW() + INTERVAL '2 days 14 hours 45 minutes', TRUE, 'available'),
('s2000000-0000-0000-0000-000000000001', 'd2000000-0000-0000-0000-000000000001', NOW() + INTERVAL '1 day 9 hours', NOW() + INTERVAL '1 day 9 hours 30 minutes', FALSE, 'available'),
('s2000000-0000-0000-0000-000000000002', 'd2000000-0000-0000-0000-000000000001', NOW() + INTERVAL '1 day 10 hours', NOW() + INTERVAL '1 day 10 hours 30 minutes', TRUE, 'available'),
('s2000000-0000-0000-0000-000000000003', 'd2000000-0000-0000-0000-000000000001', NOW() + INTERVAL '1 day 14 hours', NOW() + INTERVAL '1 day 14 hours 30 minutes', FALSE, 'available')
ON CONFLICT DO NOTHING;
    
-- 7. Avis modérés
INSERT INTO reviews (doctor_id, patient_name, rating, comment, status)
VALUES
('d1000000-0000-0000-0000-000000000001', 'Julien M.', 5, 'Médecin à l''écoute, prend le temps d''expliquer la prescription en détail. Très ponctuelle.', 'approved'),
('d1000000-0000-0000-0000-000000000001', 'Nathalie B.', 5, 'Cabinet moderne et prise en charge rapide. Je recommande vivement pour les enfants.', 'approved'),
('d1000000-0000-0000-0000-000000000002', 'Ahmed K.', 5, 'Diagnostic très précis et matériel d''échocardiographie moderne. Très rassurant.', 'approved'),
('d1000000-0000-0000-0000-000000000002', 'Béatrice L.', 4, 'Excellent cardiologue. Un peu de retard mais la qualité de la consultation compense.', 'approved')
ON CONFLICT DO NOTHING;
