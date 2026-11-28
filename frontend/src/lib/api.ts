import { Pharmacy, Doctor, AppointmentSlot, ChatMessage } from './types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

async function fetchJSON<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const detailedMessage =
        errData.details && errData.details.length > 0
          ? errData.details.map((d: any) => d.message).join(' · ')
          : errData.error || `Erreur HTTP ${res.status}`;
      throw new Error(detailedMessage);
    }

    return await res.json();
  } catch (err: any) {
    console.warn(`[API fetchJSON fallback triggered for ${endpoint}]`, err.message);
    throw err;
  }
}

export const api = {
  // Module 1 : Pharmacies
  getPharmacies: async (params?: {
    latitude?: number;
    longitude?: number;
    radius_km?: number;
    city?: string;
    on_duty_only?: boolean;
    open_now_only?: boolean;
    service?: string;
  }): Promise<{ success: boolean; data: Pharmacy[] }> => {
    const query = new URLSearchParams();
    if (params?.latitude) query.set('latitude', params.latitude.toString());
    if (params?.longitude) query.set('longitude', params.longitude.toString());
    if (params?.radius_km) query.set('radius_km', params.radius_km.toString());
    if (params?.city) query.set('city', params.city);
    if (params?.on_duty_only) query.set('on_duty_only', 'true');
    if (params?.open_now_only) query.set('open_now_only', 'true');
    if (params?.service) query.set('service', params.service);

    return fetchJSON(`/pharmacies/search?${query.toString()}`);
  },

  getPharmacyById: async (id: string): Promise<{ success: boolean; data: Pharmacy & { opening_hours: any[]; upcoming_duties: any[] } }> => {
    return fetchJSON(`/pharmacies/${id}`);
  },

  getPharmaciesOnDuty: async (region?: string, date?: string): Promise<{ success: boolean; data: Pharmacy[] }> => {
    const query = new URLSearchParams();
    if (region) query.set('region', region);
    if (date) query.set('date', date);
    return fetchJSON(`/pharmacies/on-duty?${query.toString()}`);
  },

  // Module 2 : Médecins
  getDoctors: async (params?: {
    specialty?: string;
    city?: string;
    name?: string;
    max_rate?: number;
    sector?: 1 | 2;
    teleconsult_only?: boolean;
    conventioned_only?: boolean;
  }): Promise<{ success: boolean; data: Doctor[] }> => {
    const query = new URLSearchParams();
    if (params?.specialty) query.set('specialty', params.specialty);
    if (params?.city) query.set('city', params.city);
    if (params?.name) query.set('name', params.name);
    if (params?.max_rate) query.set('max_rate', params.max_rate.toString());
    if (params?.sector) query.set('sector', params.sector.toString());
    if (params?.teleconsult_only) query.set('teleconsult_only', 'true');
    if (params?.conventioned_only) query.set('conventioned_only', 'true');

    return fetchJSON(`/doctors/search?${query.toString()}`);
  },

  getDoctorById: async (id: string): Promise<{ success: boolean; data: Doctor & { reviews: any[]; opening_hours: any[]; available_slots: AppointmentSlot[] } }> => {
    return fetchJSON(`/doctors/${id}`);
  },

  submitReview: async (doctorId: string, data: { rating: number; comment: string; patient_name: string }): Promise<any> => {
    return fetchJSON(`/doctors/${doctorId}/reviews`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Module 3 : Rendez-vous
  lockSlot: async (slot_id: string): Promise<any> => {
    return fetchJSON('/appointments/lock-slot', {
      method: 'POST',
      body: JSON.stringify({ slot_id }),
    });
  },

  bookAppointment: async (data: {
    slot_id: string;
    patient_name: string;
    patient_email: string;
    patient_phone: string;
    reason: string;
    is_teleconsult?: boolean;
  }): Promise<{ success: boolean; data: any; message?: string }> => {
    return fetchJSON('/appointments/book', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  cancelAppointment: async (id: string, reason?: string): Promise<any> => {
    return fetchJSON(`/appointments/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  // Module 4 : Chatbot
  startChatbot: async (consent_given: boolean, language: 'fr' | 'en' | 'ar' = 'fr') => {
    return fetchJSON<{
      success: boolean;
      data: {
        session: { session_token: string };
        disclaimer: string;
        initialMessage: ChatMessage;
      };
    }>('/chatbot/start', {
      method: 'POST',
      body: JSON.stringify({ consent_given, language }),
    });
  },

  sendChatMessage: async (session_token: string, message: string, context_cluster_id?: string, external_ai_consent = false, language: 'fr' | 'en' | 'ar' = 'fr') => {
    return fetchJSON<{
      success: boolean;
      data: {
        botMessage: ChatMessage;
        isEmergency: boolean;
        recommendedSpecialty?: string;
        aiUsed: boolean;
      };
    }>('/chatbot/message', {
      method: 'POST',
      body: JSON.stringify({ session_token, message, context_cluster_id, external_ai_consent, language }),
    });
  },

  getChatbotConfig: async (): Promise<{ success: boolean; data: { ai_enabled: boolean } }> => {
    return fetchJSON('/chatbot/config');
  },
};
