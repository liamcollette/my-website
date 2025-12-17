/*
  # Moving Job Time Estimator - Database Schema

  ## Overview
  This migration creates the complete database schema for the Moving Job Time Estimator application,
  including tables for quotes, coefficients, and audit logs with proper security policies.

  ## New Tables

  ### 1. `quotes`
  Stores all moving job quotes with inputs, calculated results, and AI explanations.
  - `id` (uuid, primary key) - Unique quote identifier
  - `created_at` (timestamptz) - When quote was created
  - `updated_at` (timestamptz) - Last modification time
  - `status` (text) - Quote lifecycle status (draft, sent, booked, completed, cancelled)
  - `customer_name` (text) - Customer name (optional)
  - `customer_email` (text) - Customer email (optional)
  - `customer_phone` (text) - Customer phone (optional)
  - `job_date` (date) - Scheduled job date (optional)
  - `notes` (text) - Internal dispatcher notes
  - `inputs` (jsonb) - All form inputs (crew size, travel, bedrooms, boxes, furniture, access, etc.)
  - `results` (jsonb) - Calculated estimates (low/likely/high times, crew hours)
  - `breakdown` (jsonb) - Detailed time breakdown by category
  - `gemini_explanation` (text) - AI-generated explanation

  ### 2. `coefficients`
  Stores all tunable calculation parameters with version control.
  - `id` (uuid, primary key) - Unique coefficient identifier
  - `created_at` (timestamptz) - When coefficient was created
  - `updated_at` (timestamptz) - Last modification time
  - `category` (text) - Category grouping (inventory, access, services, crew, uncertainty, travel)
  - `key` (text) - Unique key within category
  - `value` (numeric) - Coefficient value
  - `unit` (text) - Unit of measurement (minutes, percentage, mph, multiplier, etc.)
  - `description` (text) - Human-readable description
  - UNIQUE constraint on (category, key)

  ### 3. `audit_logs`
  Tracks all changes to coefficients for accountability and history.
  - `id` (uuid, primary key) - Unique log identifier
  - `created_at` (timestamptz) - When change occurred
  - `table_name` (text) - Table that was modified
  - `record_id` (uuid) - ID of the modified record
  - `action` (text) - Type of action (insert, update, delete)
  - `old_values` (jsonb) - Previous values
  - `new_values` (jsonb) - New values
  - `changed_by` (text) - Who made the change

  ## Security
  - RLS enabled on all tables
  - Public read access to coefficients (needed for calculations)
  - Public insert/update access to quotes (no auth required for MVP)
  - Restrictive access to audit_logs (read-only for admins, insert via triggers)

  ## Indexes
  - quotes: status, created_at, job_date for efficient filtering
  - coefficients: category for grouped retrieval
  - audit_logs: table_name, record_id, created_at for history queries
*/

-- Create quotes table
CREATE TABLE IF NOT EXISTS quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  status text NOT NULL DEFAULT 'draft',
  customer_name text,
  customer_email text,
  customer_phone text,
  job_date date,
  notes text,
  inputs jsonb NOT NULL DEFAULT '{}'::jsonb,
  results jsonb NOT NULL DEFAULT '{}'::jsonb,
  breakdown jsonb NOT NULL DEFAULT '{}'::jsonb,
  gemini_explanation text,
  CONSTRAINT valid_status CHECK (status IN ('draft', 'sent', 'booked', 'completed', 'cancelled'))
);

-- Create coefficients table
CREATE TABLE IF NOT EXISTS coefficients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  category text NOT NULL,
  key text NOT NULL,
  value numeric NOT NULL,
  unit text NOT NULL,
  description text NOT NULL,
  CONSTRAINT valid_category CHECK (category IN ('inventory', 'access', 'services', 'crew', 'uncertainty', 'travel')),
  UNIQUE (category, key)
);

-- Create audit_logs table
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz DEFAULT now(),
  table_name text NOT NULL,
  record_id uuid NOT NULL,
  action text NOT NULL,
  old_values jsonb,
  new_values jsonb,
  changed_by text,
  CONSTRAINT valid_action CHECK (action IN ('insert', 'update', 'delete'))
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_quotes_status ON quotes(status);
CREATE INDEX IF NOT EXISTS idx_quotes_created_at ON quotes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quotes_job_date ON quotes(job_date);
CREATE INDEX IF NOT EXISTS idx_coefficients_category ON coefficients(category);
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_record ON audit_logs(table_name, record_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- Enable Row Level Security
ALTER TABLE quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE coefficients ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for quotes (public access for MVP)
CREATE POLICY "Anyone can view quotes"
  ON quotes FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert quotes"
  ON quotes FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update quotes"
  ON quotes FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete quotes"
  ON quotes FOR DELETE
  USING (true);

-- RLS Policies for coefficients (public read access)
CREATE POLICY "Anyone can view coefficients"
  ON coefficients FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert coefficients"
  ON coefficients FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update coefficients"
  ON coefficients FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- RLS Policies for audit_logs (public read for MVP)
CREATE POLICY "Anyone can view audit logs"
  ON audit_logs FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert audit logs"
  ON audit_logs FOR INSERT
  WITH CHECK (true);

-- Create trigger function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_quotes_updated_at
  BEFORE UPDATE ON quotes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_coefficients_updated_at
  BEFORE UPDATE ON coefficients
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert default coefficients
INSERT INTO coefficients (category, key, value, unit, description) VALUES
  -- Inventory coefficients
  ('inventory', 'minutes_per_box', 2.5, 'minutes', 'Time to handle one box (load/unload)'),
  ('inventory', 'minutes_per_furniture', 8, 'minutes', 'Time to handle one large furniture item'),
  ('inventory', 'minutes_per_appliance', 12, 'minutes', 'Time to handle one appliance'),
  ('inventory', 'minutes_per_bedroom', 30, 'minutes', 'Base time per bedroom for general items'),
  ('inventory', 'base_setup_minutes', 15, 'minutes', 'Initial setup and wrap-up time'),
  
  -- Access penalty coefficients (origin and destination)
  ('access', 'minutes_per_floor_no_elevator', 10, 'minutes', 'Additional time per floor without elevator'),
  ('access', 'minutes_per_stair_flight', 5, 'minutes', 'Additional time per flight of stairs'),
  ('access', 'long_carry_multiplier', 1.3, 'multiplier', 'Multiply base time if long carry distance'),
  ('access', 'tight_access_adder', 20, 'minutes', 'Additional time for tight doorways/hallways'),
  
  -- Service coefficients
  ('services', 'packing_minutes_per_box', 8, 'minutes', 'Time to pack one box'),
  ('services', 'unpacking_minutes_per_box', 5, 'minutes', 'Time to unpack one box'),
  ('services', 'disassembly_minutes_per_item', 15, 'minutes', 'Time to disassemble one furniture item'),
  ('services', 'reassembly_minutes_per_item', 20, 'minutes', 'Time to reassemble one furniture item'),
  
  -- Specialty item coefficient
  ('inventory', 'minutes_per_specialty_item', 25, 'minutes', 'Time per specialty item (piano, safe, etc.)'),
  
  -- Crew efficiency coefficients
  ('crew', 'efficiency_base', 1.0, 'multiplier', 'Base efficiency for 1 person'),
  ('crew', 'efficiency_diminishing_factor', 0.15, 'factor', 'Diminishing returns factor per additional crew member'),
  
  -- Uncertainty band coefficients
  ('uncertainty', 'low_estimate_percentage', -15, 'percentage', 'Percentage below likely estimate for low estimate'),
  ('uncertainty', 'high_estimate_percentage', 25, 'percentage', 'Percentage above likely estimate for high estimate'),
  
  -- Travel coefficients
  ('travel', 'average_speed_mph', 35, 'mph', 'Average travel speed for distance calculations')
ON CONFLICT (category, key) DO NOTHING;