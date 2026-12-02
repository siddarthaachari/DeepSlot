/*
# Generate Default Slots

## Changes
- Create default slots for all offices and services for the next 30 days
- This ensures users can immediately book appointments
*/

-- Create a function to generate slots
CREATE OR REPLACE FUNCTION generate_default_slots()
RETURNS void AS $$
DECLARE
  office_rec RECORD;
  service_rec RECORD;
  slot_date date;
  start_hour int;
  end_date date;
BEGIN
  end_date := CURRENT_DATE + INTERVAL '30 days';
  
  FOR office_rec IN SELECT id FROM offices WHERE is_active = true LOOP
    FOR service_rec IN SELECT id FROM services WHERE is_active = true LOOP
      slot_date := CURRENT_DATE;
      
      WHILE slot_date <= end_date LOOP
        -- Skip weekends (Saturday = 6, Sunday = 7)
        IF EXTRACT(DOW FROM slot_date) NOT IN (6, 0) THEN
          -- Create slots from 9 AM to 5 PM (skip lunch 1-2 PM)
          FOR start_hour IN 9..16 LOOP
            -- Skip lunch hour
            IF start_hour != 13 THEN
              -- Insert slot if it doesn't exist
              INSERT INTO slots (
                office_id, service_id, date, start_time, end_time,
                capacity, booked_count, status, is_active
              )
              VALUES (
                office_rec.id, service_rec.id, slot_date,
                make_time(start_hour, 0, 0),
                make_time(start_hour + 1, 0, 0),
                10, 0, 'available', true
              )
              ON CONFLICT (office_id, service_id, date, start_time) 
              DO NOTHING;
            END IF;
          END LOOP;
        END IF;
        
        slot_date := slot_date + INTERVAL '1 day';
      END LOOP;
    END LOOP;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Execute the function to generate slots
SELECT generate_default_slots();

-- Drop the function after use (optional cleanup)
DROP FUNCTION IF EXISTS generate_default_slots();
