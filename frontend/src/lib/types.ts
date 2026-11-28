export interface RealtimeScheduleStatus {
  isOpen: boolean;
  statusText: string;
  badgeVariant: 'open' | 'closed' | 'closing_soon' | 'duty';
  nextOpening?: string;
  isDutyActive?: boolean;
}

export interface Pharmacy {
  id: string;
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
  distance_km?: number;
  realtime_status: RealtimeScheduleStatus;
  active_duty?: {
    id: string;
    region: string;
    duty_date: string;
    start_time: string;
    end_time: string;
    notes?: string;
  };
}

export interface Doctor {
  id: string;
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
  average_rating: number;
  reviews_count: number;
  realtime_status: RealtimeScheduleStatus;
  next_available_slot?: {
    id: string;
    start_time: string;
    end_time: string;
    is_teleconsult: boolean;
  };
}

export interface AppointmentSlot {
  id: string;
  doctor_id: string;
  start_time: string;
  end_time: string;
  is_teleconsult: boolean;
  status: 'available' | 'locked' | 'reserved';
}

export interface Review {
  id: string;
  doctor_id: string;
  patient_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface ChatMessage {
  id: string;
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
