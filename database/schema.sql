-- ============================================================================
-- PLATEFORME WEB MÉDICALE - SCHÉMA POSTGRESQL + POSTGIS (PRODUCTION READY)
-- Compatible HDS (Hébergement Données de Santé) & RGPD
-- ============================================================================

-- 1. Extensions requises
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Types Énumérés
DO $$ BEGIN
    CREATE TYPE user_role_enum AS ENUM ('patient', 'doctor', 'pharmacist', 'admin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE slot_status_enum AS ENUM ('available', 'locked', 'reserved', 'cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE appointment_status_enum AS ENUM ('pending', 'confirmed', 'completed', 'cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE review_status_enum AS ENUM ('pending', 'approved', 'rejected');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE entity_type_enum AS ENUM ('pharmacy', 'doctor');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 3. Utilisateurs & Authentification Sécurisée
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role_enum NOT NULL DEFAULT 'patient',
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(30),
    two_factor_secret VARCHAR(255),
    two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- 4. Traçabilité, Consentements & Journalisation RGPD / HDS
CREATE TABLE IF NOT EXISTS consent_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    consent_type VARCHAR(100) NOT NULL, -- 'data_processing', 'chatbot_history', 'sms_notifications'
    granted BOOLEAN NOT NULL,
    ip_address VARCHAR(45) NOT NULL,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,       -- 'LOGIN', 'VIEW_HEALTH_DATA', 'UPDATE_SLOT', 'EXPORT_DATA'
    resource VARCHAR(100) NOT NULL,     -- 'appointments', 'chatbot_sessions', 'reviews'
    resource_id VARCHAR(100),
    ip_address VARCHAR(45) NOT NULL,
    user_agent TEXT,
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);

-- 5. Pharmacies & Géolocalisation PostGIS
CREATE TABLE IF NOT EXISTS pharmacies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    address VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    postal_code VARCHAR(20) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    geom GEOMETRY(Point, 4326),
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(255),
    photo_url TEXT,
    services TEXT[] DEFAULT ARRAY[]::TEXT[], -- ex: 'Vaccination', 'Tests COVID', 'Orthopédie', 'Téléconsultation assistée'
    is_verified BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index spatial pour requêtes de proximité rapides
CREATE INDEX IF NOT EXISTS idx_pharmacies_geom ON pharmacies USING GIST(geom);
CREATE INDEX IF NOT EXISTS idx_pharmacies_city ON pharmacies(city);

-- 6. Pharmacies de Garde
CREATE TABLE IF NOT EXISTS pharmacy_on_duty (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pharmacy_id UUID NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
    region VARCHAR(100) NOT NULL,
    duty_date DATE NOT NULL,
    start_time TIME NOT NULL DEFAULT '20:00:00',
    end_time TIME NOT NULL DEFAULT '08:00:00',
    is_night_duty BOOLEAN DEFAULT TRUE,
    is_sunday_duty BOOLEAN DEFAULT FALSE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_duty_per_date_pharmacy UNIQUE (pharmacy_id, duty_date, start_time)
);

CREATE INDEX IF NOT EXISTS idx_duty_date ON pharmacy_on_duty(duty_date);
CREATE INDEX IF NOT EXISTS idx_duty_region ON pharmacy_on_duty(region);

-- 7. Médecins & Annuaire Médical
CREATE TABLE IF NOT EXISTS doctors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE REFERENCES users(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    specialty VARCHAR(100) NOT NULL,
    address VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    postal_code VARCHAR(20) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    geom GEOMETRY(Point, 4326),
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(255),
    rpps_number VARCHAR(20) UNIQUE, -- Numéro d'identification professionnel
    diplomas TEXT[] DEFAULT ARRAY[]::TEXT[],
    languages TEXT[] DEFAULT ARRAY['Français']::TEXT[],
    rates_consultation NUMERIC(7,2) NOT NULL DEFAULT 25.00,
    rates_teleconsult NUMERIC(7,2) DEFAULT 25.00,
    sector INTEGER NOT NULL DEFAULT 1 CHECK (sector IN (1, 2)),
    is_conventioned BOOLEAN NOT NULL DEFAULT TRUE,
    teleconsultation_available BOOLEAN NOT NULL DEFAULT FALSE,
    photo_url TEXT,
    biography TEXT,
    is_verified BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_doctors_geom ON doctors USING GIST(geom);
CREATE INDEX IF NOT EXISTS idx_doctors_specialty ON doctors(specialty);
CREATE INDEX IF NOT EXISTS idx_doctors_city ON doctors(city);

-- 8. Horaires d'Ouverture Universels (Pharmacies & Médecins)
CREATE TABLE IF NOT EXISTS opening_hours (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type entity_type_enum NOT NULL,
    entity_id UUID NOT NULL,
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0 = Dimanche, 1 = Lundi, ...
    open_morning TIME,
    close_morning TIME,
    open_afternoon TIME,
    close_afternoon TIME,
    is_closed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_schedule_per_day UNIQUE (entity_type, entity_id, day_of_week)
);

CREATE INDEX IF NOT EXISTS idx_opening_hours_entity ON opening_hours(entity_type, entity_id);

-- 9. Créneaux et Prise de Rendez-vous
CREATE TABLE IF NOT EXISTS appointment_slots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    is_teleconsult BOOLEAN NOT NULL DEFAULT FALSE,
    status slot_status_enum NOT NULL DEFAULT 'available',
    locked_until TIMESTAMP WITH TIME ZONE, -- Gestion des locks anti-concurrence
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_doctor_slot UNIQUE (doctor_id, start_time)
);

CREATE INDEX IF NOT EXISTS idx_slots_doctor_time ON appointment_slots(doctor_id, start_time);
CREATE INDEX IF NOT EXISTS idx_slots_status ON appointment_slots(status);

CREATE TABLE IF NOT EXISTS appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slot_id UUID UNIQUE NOT NULL REFERENCES appointment_slots(id) ON DELETE RESTRICT,
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES users(id) ON DELETE SET NULL,
    patient_name VARCHAR(200) NOT NULL,
    patient_email VARCHAR(255) NOT NULL,
    patient_phone VARCHAR(30) NOT NULL,
    reason TEXT NOT NULL,
    is_teleconsult BOOLEAN NOT NULL DEFAULT FALSE,
    status appointment_status_enum NOT NULL DEFAULT 'confirmed',
    cancellation_reason TEXT,
    sms_reminder_sent BOOLEAN DEFAULT FALSE,
    email_reminder_sent BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor ON appointments(doctor_id);

-- 10. Avis Patients Modérés
CREATE TABLE IF NOT EXISTS reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES users(id) ON DELETE SET NULL,
    patient_name VARCHAR(100) NOT NULL, -- Prénom ou pseudo anonymisé
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT NOT NULL,
    status review_status_enum NOT NULL DEFAULT 'pending',
    moderated_by UUID REFERENCES users(id),
    moderation_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_reviews_doctor ON reviews(doctor_id);
CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews(status);

-- 11. Chatbot d'Orientation Médicale (Sans Diagnostic, Conforme RGPD)
CREATE TABLE IF NOT EXISTS chatbot_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_token VARCHAR(100) UNIQUE NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    consent_given BOOLEAN NOT NULL DEFAULT FALSE,
    language VARCHAR(5) NOT NULL DEFAULT 'fr',
    is_emergency BOOLEAN NOT NULL DEFAULT FALSE,
    emergency_trigger VARCHAR(255),
    recommended_specialty VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS chatbot_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES chatbot_sessions(id) ON DELETE CASCADE,
    sender VARCHAR(10) NOT NULL CHECK (sender IN ('user', 'bot', 'system')),
    content TEXT NOT NULL,
    is_emergency_alert BOOLEAN NOT NULL DEFAULT FALSE,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_chatbot_messages_session ON chatbot_messages(session_id);

-- 12. Trigger PostGIS pour synchronisation automatique des géométries
CREATE OR REPLACE FUNCTION update_spatial_point()
RETURNS TRIGGER AS $$
BEGIN
    NEW.geom = ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_pharmacies_geom ON pharmacies;
CREATE TRIGGER trg_pharmacies_geom
BEFORE INSERT OR UPDATE OF latitude, longitude ON pharmacies
FOR EACH ROW EXECUTE FUNCTION update_spatial_point();

DROP TRIGGER IF EXISTS trg_doctors_geom ON doctors;
CREATE TRIGGER trg_doctors_geom
BEFORE INSERT OR UPDATE OF latitude, longitude ON doctors
FOR EACH ROW EXECUTE FUNCTION update_spatial_point();
