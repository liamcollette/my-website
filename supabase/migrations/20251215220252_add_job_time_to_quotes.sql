/*
  # Add Job Time Column to Quotes Table

  ## Overview
  This migration adds a job_time column to the quotes table to support precise scheduling
  with both date and time for moving jobs.

  ## Changes
  
  ### 1. Modified Tables
    - `quotes`
      - Added `job_time` (text) - Stores the scheduled time in HH:MM format (e.g., "14:30")
  
  ## Notes
  - The job_time is stored as text to allow flexible time representation
  - Combined with job_date, this enables precise appointment scheduling
  - Existing quotes will have NULL for job_time (backward compatible)
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quotes' AND column_name = 'job_time'
  ) THEN
    ALTER TABLE quotes ADD COLUMN job_time text;
  END IF;
END $$;
