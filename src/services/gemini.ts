import { supabase } from '../lib/supabase';
import type { JobInputs, CalculationResults } from '../types';

export async function generateExplanation(
  inputs: JobInputs,
  results: CalculationResults
): Promise<string> {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  const apiUrl = `${supabaseUrl}/functions/v1/generate-explanation`;

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      inputs,
      breakdown: results.breakdown,
      results: {
        lowEstimateMinutes: results.lowEstimateMinutes,
        likelyEstimateMinutes: results.likelyEstimateMinutes,
        highEstimateMinutes: results.highEstimateMinutes,
        crewHours: results.crewHours,
      },
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to generate explanation');
  }

  const data = await response.json();
  return data.explanation;
}
