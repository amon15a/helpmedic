export type UserRole = 'patient' | 'doctor' | 'pharmacist' | 'admin';

export interface User {
  id: string;
  email: string;
  password_hash: string;
  role: UserRole;
  first_name: string;
  last_name: string;
  phone?: string;
  two_factor_secret?: string;
  two_factor_enabled: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserProfileDTO {
  id: string;
  email: string;
  role: UserRole;
  first_name: string;
  last_name: string;
  phone?: string;
  two_factor_enabled: boolean;
}

export interface Pharmacy {
  id: string;
  user_id?: string;
  name: string;
  address: string;
  city: string;
  postal_code: string;
  latitude: number;
  longitude: number;
  phone: string;
  email?: string;
  photo_url?: string;
  services: string[];
  is_verified: boolean;
  created_at: string;
}

export interface PharmacyOnDuty {
  id: string;
  pharmacy_id: string;
  region: string;
  duty_date: string; // YYYY-MM-DD
  start_time: string;
  end_time: string;
  is_night_duty: boolean;
  is_sunday_duty: boolean;
  notes?: string;
}

export interface Doctor {
  id: string;
  user_id?: string;
  name: string;
  specialty: string;
  address: string;
  city: string;
  postal_code: string;
  latitude: number;
  longitude: number;
  phone: string;
  email?: string;
  rpps_number?: string;
  diplomas: string[];
  languages: string[];
  rates_consultation: number;
  rates_teleconsult: number;
  sector: 1 | 2;
  is_conventioned: boolean;
  teleconsultation_available: boolean;
  photo_url?: string;
  biography?: string;
  is_verified: boolean;
  created_at: string;
}

export interface OpeningHour {
  id: string;
  entity_type: 'pharmacy' | 'doctor';
  entity_id: string;
  day_of_week: number; // 0=Sunday, 1=Monday ... 6=Saturday
  open_morning?: string;  // "08:30"
  close_morning?: string; // "12:30"
  open_afternoon?: string;// "14:00"
  close_afternoon?: string;// "19:30"
  is_closed: boolean;
}

export interface RealtimeScheduleStatus {
  isOpen: boolean;
  statusText: string;
  badgeVariant: 'open' | 'closed' | 'closing_soon' | 'duty';
  nextOpening?: string;
  isDutyActive?: boolean;
}

export type SlotStatus = 'available' | 'locked' | 'reserved' | 'cancelled';

export interface AppointmentSlot {
  id: string;
  doctor_id: string;
  start_time: string;
  end_time: string;
  is_teleconsult: boolean;
  status: SlotStatus;
  locked_until?: string;
}

export interface Appointment {
  id: string;
  slot_id: string;
  doctor_id: string;
  patient_id?: string;
  patient_name: string;
  patient_email: string;
  patient_phone: string;
  reason: string;
  is_teleconsult: boolean;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  cancellation_reason?: string;
  google_calendar_event_id?: string;
  created_at: string;
}

export interface Review {
  id: string;
  doctor_id: string;
  patient_id?: string;
  patient_name: string;
  rating: number; // 1-5
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface ConsentRecord {
  id: string;
  user_id?: string;
  consent_type: string;
  granted: boolean;
  ip_address: string;
  user_agent?: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  user_id?: string;
  action: string;
  resource: string;
  resource_id?: string;
  ip_address: string;
  user_agent?: string;
  details?: Record<string, unknown>;
  created_at: string;
}

export interface ChatbotMessage {
  id: string;
  session_id: string;
  sender: 'user' | 'bot' | 'system';
  content: string;
  is_emergency_alert?: boolean;
  metadata?: {
    recommended_specialty?: string;
    quick_replies?: string[];
    urgency_level?: 'low' | 'moderate' | 'emergency';
    cluster_id?: string;
    response_source?: 'groq' | 'local';
    ai_requested?: boolean;
  };
  created_at: string;
}

export interface ChatbotSession {
  id: string;
  session_token: string;
  user_id?: string;
  consent_given: boolean;
  language: 'fr' | 'ar' | 'en';
  is_emergency: boolean;
  emergency_trigger?: string;
  recommended_specialty?: string;
  created_at: string;
  messages: ChatbotMessage[];
}
