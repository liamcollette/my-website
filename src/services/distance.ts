import type { Address } from '../types';

interface DistanceResult {
  distanceMiles: number;
  estimatedMinutes: number;
  originFormatted: string;
  destinationFormatted: string;
}

export async function calculateDistance(
  origin: Address,
  destination: Address
): Promise<DistanceResult> {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  const apiUrl = `${supabaseUrl}/functions/v1/calculate-distance`;

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ origin, destination }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to calculate distance');
  }

  return response.json();
}
