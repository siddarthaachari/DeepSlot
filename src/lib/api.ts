import { supabase } from './supabase';
import type { Office, Service, Slot, Appointment, UserRole } from '../types';

const isMern = import.meta.env.VITE_USE_MERN === 'true';
const API_BASE =
  (import.meta.env.VITE_API_URL as string) ||
  'https://deepslot-clean.onrender.com';

function getToken() {
  return localStorage.getItem('mern_token');
}

function buildUrl(path: string, params: Record<string, string | undefined> = {}) {
  const url = new URL(`${API_BASE}${path}`);
  Object.entries(params).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value);
  });
  return url.toString();
}

export async function apiGet<T>(
  path: string,
  params: Record<string, string | undefined> = {}
): Promise<T> {
  const res = await fetch(buildUrl(path, params), {
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || 'API request failed');
  }

  return data as T;
}

async function apiPost<T>(path: string, body: any): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(body),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || 'API request failed');
  }

  return data as T;
}

export async function fetchOffices(): Promise<Office[]> {
  if (!isMern) {
    const { data, error } = await supabase.from('offices').select('*').eq('is_active', true);
    if (error) throw error;
    return data as Office[];
  }
  return apiGet<Office[]>('/api/offices');
}

export async function fetchServices(): Promise<Service[]> {
  if (!isMern) {
    const { data, error } = await supabase.from('services').select('*').eq('is_active', true);
    if (error) throw error;
    return data as Service[];
  }
  return apiGet<Service[]>('/api/services');
}

export async function fetchSlots(options: {
  officeId: string;
  serviceId: string;
  startDate?: string;
  endDate?: string;
}): Promise<Slot[]> {
  if (!isMern) {
    const { data, error } = await supabase
      .from('slots')
      .select('*')
      .eq('office_id', options.officeId)
      .eq('service_id', options.serviceId)
      .eq('is_active', true)
      .gte('date', options.startDate || '')
      .lte('date', options.endDate || '9999-12-31')
      .order('date')
      .order('start_time');
    if (error) throw error;
    return data as Slot[];
  }
  return apiGet<Slot[]>('/api/slots', {
    office_id: options.officeId,
    service_id: options.serviceId,
    start_date: options.startDate,
    end_date: options.endDate,
  });
}

export async function createAppointment(payload: {
  office_id: string;
  service_id: string;
  slot_id: string;
  user_id: string;
  status: string;
  scheduled_date: string;
  scheduled_time: string;
  notes: string;
  booking_id: string;
  qr_code: string;
}): Promise<{ id: string }> {
  if (!isMern) {
    const { data, error } = await supabase
      .from('appointments')
      .insert(payload)
      .select()
      .single();
    if (error) throw error;
    return data as { id: string };
  }
  return apiPost<{ id: string }>('/api/appointments', payload);
}

export async function fetchOfficerAppointments(): Promise<Appointment[]> {
  if (!isMern) {
    const { data, error } = await supabase
      .from('appointments')
      .select('*, office:offices(*), service:services(*), profile:profiles!appointments_user_id_fkey(*)')
      .order('scheduled_date');
    if (error) throw error;
    return data as Appointment[];
  }
  return apiGet<Appointment[]>('/api/appointments');
}

export async function fetchMyAppointments(): Promise<Appointment[]> {
  if (!isMern) {
    const { data, error } = await supabase
      .from('appointments')
      .select('*, office:offices(*), service:services(*), profile:profiles!appointments_user_id_fkey(*)')
      .order('scheduled_date');
    if (error) throw error;
    return data as Appointment[];
  }
  return apiGet<Appointment[]>('/api/appointments');
}

export async function fetchAppointmentById(
  id: string
): Promise<Appointment> {

  if (!isMern) {
    const { data, error } = await supabase
      .from('appointments')
      .select(
        '*, office:offices(*), service:services(*), profile:profiles!appointments_user_id_fkey(*)'
      )
      .eq('id', id)
      .single();

    if (error) throw error;

    return data as Appointment;
  }

  const items = await apiGet<Appointment[]>(
    '/api/appointments',
    {
      appointment_id: id
    }
  );

  if (!items.length) {
    throw new Error('Appointment not found');
  }

  return items[0];
}

export async function fetchOfficeById(officeId: string): Promise<Office | null> {
  if (!isMern) {
    const { data, error } = await supabase.from('offices').select('*').eq('id', officeId).maybeSingle();
    if (error) throw error;
    return data as Office | null;
  }
  const offices = await fetchOffices();
  return offices.find((office) => office.id === officeId) ?? null;
}

export const isMernApi = isMern;
