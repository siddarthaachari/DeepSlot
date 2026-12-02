/*
# Fix Appointment INSERT Policy

## Changes
- Update the insert policy to allow users to create appointments with valid slot references
- The policy was using auth.uid() = user_id but the insert uses a trigger
*/

-- Drop and recreate the insert policy with the correct check
DROP POLICY IF EXISTS "insert_own_appointments" ON appointments;
CREATE POLICY "insert_own_appointments" ON appointments FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

-- Ensure trigger for user_id default works
ALTER TABLE appointments ALTER COLUMN user_id SET DEFAULT auth.uid();
