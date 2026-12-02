/*
# DeepSlot Initial Database Schema

## Overview
This migration creates the complete database schema for DeepSlot - a smart appointment booking platform for Sub-Registrar Offices.

## Tables Created

### 1. profiles
- Extends Supabase auth.users with additional user information
- `id` (uuid, primary key, references auth.users)
- `full_name` (text) - User's full name
- `phone` (text) - Phone number for SMS notifications
- `role` (text) - Either 'citizen', 'officer', or 'admin'
- `avatar_url` (text) - Profile picture URL
- `is_active` (boolean) - Account active status
- `created_at`, `updated_at` (timestamps)

### 2. offices
- Sub-registrar office locations
- `id` (uuid, primary key)
- `name` (text) - Office name
- `code` (text, unique) - Office code
- `address` (text) - Full address
- `district` (text) - District name
- `state` (text) - State name
- `pincode` (text) - Postal code
- `phone` (text) - Contact number
- `email` (text) - Office email
- `working_hours` (jsonb) - Working hours configuration
- `is_active` (boolean) - Office status
- `created_at`, `updated_at` (timestamps)

### 3. services
- Available registration services
- `id` (uuid, primary key)
- `name` (text) - Service name
- `code` (text, unique) - Service code
- `description` (text) - Service description
- `fee` (decimal) - Service fee
- `documents_required` (jsonb) - Required documents list
- `processing_time` (integer) - Expected processing time in days
- `is_active` (boolean) - Service status
- `created_at`, `updated_at` (timestamps)

### 4. officers
- Officer profiles linked to offices
- `id` (uuid, primary key)
- `user_id` (uuid, references auth.users)
- `office_id` (uuid, references offices)
- `designation` (text) - Officer designation
- `employee_id` (text, unique) - Employee ID
- `specializations` (jsonb) - Service specializations
- `is_active` (boolean) - Officer status
- `created_at`, `updated_at` (timestamps)

### 5. slots
- Available appointment slots
- `id` (uuid, primary key)
- `office_id` (uuid, references offices)
- `service_id` (uuid, references services)
- `officer_id` (uuid, references officers, nullable)
- `date` (date) - Slot date
- `start_time` (time) - Slot start time
- `end_time` (time) - Slot end time
- `capacity` (integer) - Maximum appointments
- `booked_count` (integer) - Current bookings
- `is_active` (boolean) - Slot active status
- `status` (text) - Slot status (available, full, blocked)
- `created_at`, `updated_at` (timestamps)

### 6. appointments
- Booking records
- `id` (uuid, primary key)
- `booking_id` (text, unique) - Human-readable booking ID
- `user_id` (uuid, references auth.users)
- `office_id` (uuid, references offices)
- `service_id` (uuid, references services)
- `slot_id` (uuid, references slots)
- `officer_id` (uuid, references officers, nullable)
- `status` (text) - Appointment status
- `scheduled_date` (date) - Appointment date
- `scheduled_time` (time) - Appointment time
- `qr_code` (text) - QR code data
- `notes` (text) - Additional notes
- `created_at`, `updated_at` (timestamps)

### 7. documents
- Uploaded documents
- `id` (uuid, primary key)
- `appointment_id` (uuid, references appointments)
- `user_id` (uuid, references auth.users)
- `document_type` (text) - Type of document
- `file_name` (text) - Original file name
- `file_url` (text) - Storage URL
- `file_size` (integer) - File size in bytes
- `verification_status` (text) - Verification status
- `verified_by` (uuid, references auth.users, nullable)
- `verified_at` (timestamp, nullable)
- `uploaded_at` (timestamp)

### 8. payments
- Payment records
- `id` (uuid, primary key)
- `appointment_id` (uuid, references appointments)
- `user_id` (uuid, references auth.users)
- `amount` (decimal) - Payment amount
- `currency` (text) - Currency code
- `payment_method` (text) - Payment method
- `transaction_id` (text, unique) - Transaction reference
- `status` (text) - Payment status
- `paid_at` (timestamp, nullable)
- `created_at`, `updated_at` (timestamps)

### 9. notifications
- User notifications
- `id` (uuid, primary key)
- `user_id` (uuid, references auth.users)
- `title` (text) - Notification title
- `message` (text) - Notification message
- `type` (text) - Notification type
- `reference_id` (uuid, nullable) - Related entity ID
- `reference_type` (text, nullable) - Related entity type
- `is_read` (boolean) - Read status
- `read_at` (timestamp, nullable)
- `created_at` (timestamp)

## Security
- RLS enabled on all tables
- Owner-scoped policies for citizen data
- Officer-scoped policies for officers
- Full access for admin role
- Proper foreign key constraints
- Indexes for performance
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  phone text,
  role text NOT NULL DEFAULT 'citizen' CHECK (role IN ('citizen', 'officer', 'admin')),
  avatar_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "admin_read_all_profiles" ON profiles;
CREATE POLICY "admin_read_all_profiles" ON profiles FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Create offices table
CREATE TABLE IF NOT EXISTS offices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text UNIQUE NOT NULL,
  address text NOT NULL,
  district text NOT NULL,
  state text NOT NULL DEFAULT 'Karnataka',
  pincode text NOT NULL,
  phone text,
  email text,
  working_hours jsonb DEFAULT '{"start": "09:00", "end": "17:00", "lunch_start": "13:00", "lunch_end": "14:00", "working_days": [1,2,3,4,5]}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE offices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "read_active_offices" ON offices;
CREATE POLICY "read_active_offices" ON offices FOR SELECT
  TO authenticated USING (is_active = true);

DROP POLICY IF EXISTS "admin_offices_all" ON offices;
CREATE POLICY "admin_offices_all" ON offices FOR ALL
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Create services table
CREATE TABLE IF NOT EXISTS services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text UNIQUE NOT NULL,
  description text,
  fee decimal(10,2) NOT NULL DEFAULT 0,
  documents_required jsonb DEFAULT '[]'::jsonb,
  processing_time integer DEFAULT 7,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE services ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "read_active_services" ON services;
CREATE POLICY "read_active_services" ON services FOR SELECT
  TO authenticated USING (is_active = true);

DROP POLICY IF EXISTS "admin_services_all" ON services;
CREATE POLICY "admin_services_all" ON services FOR ALL
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Create officers table
CREATE TABLE IF NOT EXISTS officers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  office_id uuid REFERENCES offices(id) ON DELETE CASCADE,
  designation text NOT NULL,
  employee_id text UNIQUE NOT NULL,
  specializations jsonb DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE officers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_officer" ON officers;
CREATE POLICY "select_own_officer" ON officers FOR SELECT
  TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "admin_officers_all" ON officers;
CREATE POLICY "admin_officers_all" ON officers FOR ALL
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "citizen_read_officers" ON officers;
CREATE POLICY "citizen_read_officers" ON officers FOR SELECT
  TO authenticated USING (is_active = true);

-- Create slots table with is_active included
CREATE TABLE IF NOT EXISTS slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  office_id uuid REFERENCES offices(id) ON DELETE CASCADE NOT NULL,
  service_id uuid REFERENCES services(id) ON DELETE CASCADE NOT NULL,
  officer_id uuid REFERENCES officers(id) ON DELETE SET NULL,
  date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  capacity integer NOT NULL DEFAULT 10,
  booked_count integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'full', 'blocked', 'cancelled')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(office_id, service_id, date, start_time)
);

ALTER TABLE slots ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_slots_office_date ON slots(office_id, date);
CREATE INDEX IF NOT EXISTS idx_slots_service ON slots(service_id);

DROP POLICY IF EXISTS "read_available_slots" ON slots;
CREATE POLICY "read_available_slots" ON slots FOR SELECT
  TO authenticated USING (is_active = true);

DROP POLICY IF EXISTS "admin_slots_all" ON slots;
CREATE POLICY "admin_slots_all" ON slots FOR ALL
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "officer_update_slots" ON slots;
CREATE POLICY "officer_update_slots" ON slots FOR UPDATE
  TO authenticated USING (
    officer_id IN (SELECT id FROM officers WHERE user_id = auth.uid())
  );

-- Create appointments table
CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id text UNIQUE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL DEFAULT auth.uid(),
  office_id uuid REFERENCES offices(id) ON DELETE CASCADE NOT NULL,
  service_id uuid REFERENCES services(id) ON DELETE CASCADE NOT NULL,
  slot_id uuid REFERENCES slots(id) ON DELETE CASCADE NOT NULL,
  officer_id uuid REFERENCES officers(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'payment_pending', 'completed', 'cancelled', 'rejected')),
  scheduled_date date NOT NULL,
  scheduled_time time NOT NULL,
  qr_code text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_appointments_user ON appointments(user_id);
CREATE INDEX IF NOT EXISTS idx_appointments_office ON appointments(office_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_appointments_booking ON appointments(booking_id);

DROP POLICY IF EXISTS "select_own_appointments" ON appointments;
CREATE POLICY "select_own_appointments" ON appointments FOR SELECT
  TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "insert_own_appointments" ON appointments;
CREATE POLICY "insert_own_appointments" ON appointments FOR INSERT
  TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "update_own_appointments" ON appointments;
CREATE POLICY "update_own_appointments" ON appointments FOR UPDATE
  TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "delete_own_appointments" ON appointments;
CREATE POLICY "delete_own_appointments" ON appointments FOR DELETE
  TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "officer_appointments" ON appointments;
CREATE POLICY "officer_appointments" ON appointments FOR SELECT
  TO authenticated USING (
    officer_id IN (SELECT id FROM officers WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS "officer_update_appointments" ON appointments;
CREATE POLICY "officer_update_appointments" ON appointments FOR UPDATE
  TO authenticated USING (
    officer_id IN (SELECT id FROM officers WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS "admin_appointments_all" ON appointments;
CREATE POLICY "admin_appointments_all" ON appointments FOR ALL
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Create documents table
CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid REFERENCES appointments(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL DEFAULT auth.uid(),
  document_type text NOT NULL,
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_size integer,
  verification_status text NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  verified_by uuid REFERENCES auth.users(id),
  verified_at timestamptz,
  rejection_reason text,
  uploaded_at timestamptz DEFAULT now()
);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_documents" ON documents;
CREATE POLICY "select_own_documents" ON documents FOR SELECT
  TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "insert_own_documents" ON documents;
CREATE POLICY "insert_own_documents" ON documents FOR INSERT
  TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "delete_own_documents" ON documents;
CREATE POLICY "delete_own_documents" ON documents FOR DELETE
  TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "officer_documents" ON documents;
CREATE POLICY "officer_documents" ON documents FOR SELECT
  TO authenticated USING (
    appointment_id IN (
      SELECT id FROM appointments 
      WHERE officer_id IN (SELECT id FROM officers WHERE user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "officer_verify_documents" ON documents;
CREATE POLICY "officer_verify_documents" ON documents FOR UPDATE
  TO authenticated USING (
    appointment_id IN (
      SELECT id FROM appointments 
      WHERE officer_id IN (SELECT id FROM officers WHERE user_id = auth.uid())
    )
  );

-- Create payments table
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid REFERENCES appointments(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL DEFAULT auth.uid(),
  amount decimal(10,2) NOT NULL,
  currency text NOT NULL DEFAULT 'INR',
  payment_method text NOT NULL DEFAULT 'online',
  transaction_id text UNIQUE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'refunded')),
  paid_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_payments" ON payments;
CREATE POLICY "select_own_payments" ON payments FOR SELECT
  TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "insert_own_payments" ON payments;
CREATE POLICY "insert_own_payments" ON payments FOR INSERT
  TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "update_own_payments" ON payments;
CREATE POLICY "update_own_payments" ON payments FOR UPDATE
  TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "admin_payments_all" ON payments;
CREATE POLICY "admin_payments_all" ON payments FOR ALL
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL CHECK (type IN ('booking', 'payment', 'reminder', 'verification', 'system')),
  reference_id uuid,
  reference_type text,
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);

DROP POLICY IF EXISTS "select_own_notifications" ON notifications;
CREATE POLICY "select_own_notifications" ON notifications FOR SELECT
  TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "update_own_notifications" ON notifications;
CREATE POLICY "update_own_notifications" ON notifications FOR UPDATE
  TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "admin_notifications_insert" ON notifications;
CREATE POLICY "admin_notifications_insert" ON notifications FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Create function to generate booking ID
CREATE OR REPLACE FUNCTION generate_booking_id()
RETURNS text AS $$
DECLARE
  year_part text;
  seq_num integer;
  booking_id text;
BEGIN
  year_part := EXTRACT(YEAR FROM CURRENT_DATE)::text;
  
  SELECT COALESCE(MAX(CAST(SUBSTRING(booking_id FROM 9 FOR 6) AS integer)), 0) + 1
  INTO seq_num
  FROM appointments
  WHERE booking_id LIKE 'DS-' || year_part || '-%';
  
  booking_id := 'DS-' || year_part || '-' || LPAD(seq_num::text, 6, '0');
  RETURN booking_id;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_offices_updated_at ON offices;
CREATE TRIGGER update_offices_updated_at
  BEFORE UPDATE ON offices
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_services_updated_at ON services;
CREATE TRIGGER update_services_updated_at
  BEFORE UPDATE ON services
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_officers_updated_at ON officers;
CREATE TRIGGER update_officers_updated_at
  BEFORE UPDATE ON officers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_slots_updated_at ON slots;
CREATE TRIGGER update_slots_updated_at
  BEFORE UPDATE ON slots
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_appointments_updated_at ON appointments;
CREATE TRIGGER update_appointments_updated_at
  BEFORE UPDATE ON appointments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_payments_updated_at ON payments;
CREATE TRIGGER update_payments_updated_at
  BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Insert default services
INSERT INTO services (name, code, description, fee, documents_required, processing_time)
VALUES
  ('Land Registration', 'LR', 'Registration of land ownership transfer', 5000.00, '["Sale Deed", "Previous Title Deed", "Khata Extract", "Encumbrance Certificate", "Property Tax Receipt", "Aadhaar Card", "PAN Card", "Photographs"]', 7),
  ('House Registration', 'HR', 'Registration of house/property ownership', 5000.00, '["Sale Deed", "Building Plan Approval", "Khata Extract", "Encumbrance Certificate", "Property Tax Receipt", "Aadhaar Card", "PAN Card", "Photographs"]', 7),
  ('Sale Deed', 'SD', 'Registration of sale deed documents', 3000.00, '["Sale Deed Draft", "Previous Title Deed", "Khata Extract", "Encumbrance Certificate", "Aadhaar Card", "PAN Card"]', 5),
  ('Gift Deed', 'GD', 'Registration of gift deed for property transfer', 2000.00, '["Gift Deed Draft", "Original Title Deed", "Relationship Proof", "Aadhaar Card", "PAN Card"]', 5),
  ('Lease Agreement', 'LA', 'Registration of lease/rental agreement', 1000.00, '["Lease Agreement Draft", "Property Documents", "Aadhaar Card", "PAN Card"]', 3),
  ('Mortgage Registration', 'MR', 'Registration of mortgage documents', 4000.00, '["Mortgage Deed", "Property Documents", "Loan Sanction Letter", "Aadhaar Card", "PAN Card"]', 5),
  ('Partition Deed', 'PD', 'Registration of property partition among co-owners', 3500.00, '["Partition Deed Draft", "Original Title Deed", "Consent Letter from Co-owners", "Aadhaar Card", "PAN Card"]', 7),
  ('Encumbrance Certificate', 'EC', 'Certificate showing property transaction history', 200.00, '["Application Form", "Property Details", "Aadhaar Card"]', 3)
ON CONFLICT (code) DO NOTHING;

-- Insert sample offices
INSERT INTO offices (name, code, address, district, state, pincode, phone, email)
VALUES
  ('Sub-Registrar Office - Bangalore Central', 'SRO-BC', '123 MG Road, Bangalore Central', 'Bangalore', 'Karnataka', '560001', '080-12345678', 'central@sro.karnataka.gov.in'),
  ('Sub-Registrar Office - Bangalore East', 'SRO-BE', '456 Indiranagar, Bangalore East', 'Bangalore', 'Karnataka', '560038', '080-23456789', 'east@sro.karnataka.gov.in'),
  ('Sub-Registrar Office - Bangalore North', 'SRO-BN', '789 Yelahanka, Bangalore North', 'Bangalore', 'Karnataka', '560064', '080-34567890', 'north@sro.karnataka.gov.in'),
  ('Sub-Registrar Office - Mysore', 'SRO-MY', '321 Vijayanagar, Mysore', 'Mysore', 'Karnataka', '570001', '0821-4567890', 'mysore@sro.karnataka.gov.in')
ON CONFLICT (code) DO NOTHING;
