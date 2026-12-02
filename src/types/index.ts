export type UserRole = 'citizen' | 'officer' | 'admin';

export interface Profile {
  id: string;
  full_name: string | null;
  email?: string | null;
  phone: string | null;
  address?: string | null;
  office_id?: string | null;
  role: UserRole;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Office {
  id: string;
  name: string;
  code: string;
  address: string;
  district: string;
  state: string;
  pincode: string;
  phone: string | null;
  email: string | null;
  working_hours: WorkingHours;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface WorkingHours {
  start: string;
  end: string;
  lunch_start: string;
  lunch_end: string;
  working_days: number[];
}

export interface Service {
  id: string;
  name: string;
  code: string;
  description: string | null;
  fee: number;
  documents_required: string[];
  processing_time: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Officer {
  id: string;
  user_id: string | null;
  office_id: string;
  designation: string;
  employee_id: string;
  specializations: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
  office?: Office;
  profile?: Profile;
}

export interface Slot {
  id: string;
  office_id: string;
  service_id: string;
  officer_id: string | null;
  date: string;
  start_time: string;
  end_time: string;
  capacity: number;
  booked_count: number;
  is_active: boolean;
  status: 'available' | 'full' | 'blocked' | 'cancelled';
  created_at: string;
  updated_at: string;
  office?: Office;
  service?: Service;
  officer?: Officer;
}

export type AppointmentStatus = 'pending' | 'confirmed' | 'payment_pending' | 'completed' | 'cancelled' | 'rejected';

export interface Appointment {
  id: string;
  booking_id: string;
  user_id: string;
  office_id: string;
  service_id: string;
  slot_id: string;
  officer_id: string | null;
  status: AppointmentStatus;
  scheduled_date: string;
  scheduled_time: string;
  qr_code: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  office?: Office;
  service?: Service;
  slot?: Slot;
  officer?: Officer;
  profile?: Profile;
  documents?: Document[];
  payment?: Payment;
}

export interface Document {
  id: string;
  appointment_id: string;
  user_id: string;
  document_type: string;
  file_name: string;
  file_url: string;
  file_size: number | null;
  verification_status: 'pending' | 'verified' | 'rejected';
  verified_by: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
  uploaded_at: string;
}

export type PaymentStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'refunded';

export interface Payment {
  id: string;
  appointment_id: string;
  user_id: string;
  amount: number;
  currency: string;
  payment_method: string;
  transaction_id: string | null;
  status: PaymentStatus;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export type NotificationType = 'booking' | 'payment' | 'reminder' | 'verification' | 'system';

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
  reference_id: string | null;
  reference_type: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface DashboardStats {
  totalAppointments: number;
  pendingAppointments: number;
  completedAppointments: number;
  upcomingAppointments: number;
  totalPayments: number;
}
