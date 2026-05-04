-- Create appointments table
CREATE TABLE IF NOT EXISTS appointments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  client_name TEXT NOT NULL,
  client_phone TEXT NOT NULL,
  status TEXT DEFAULT 'booked' CHECK (status IN ('booked', 'cancelled', 'completed')),
  UNIQUE(appointment_date, appointment_time)
);

-- Set up Row Level Security (RLS)
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read (to see occupied slots)
CREATE POLICY "Public read access" ON appointments
  FOR SELECT USING (true);

-- Allow anyone to insert (to book an appointment)
CREATE POLICY "Public insert access" ON appointments
  FOR INSERT WITH CHECK (true);
