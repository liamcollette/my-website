import { supabase } from '../lib/supabase';
import type { Quote, CoefficientRecord, Coefficients, JobInputs, CalculationResults } from '../types';

export async function fetchCoefficients(): Promise<Coefficients> {
  const { data, error } = await supabase
    .from('coefficients')
    .select('*')
    .order('category', { ascending: true });

  if (error) throw error;

  const coeffs: Coefficients = {
    inventory: {
      minutes_per_box: 0,
      minutes_per_furniture: 0,
      minutes_per_appliance: 0,
      minutes_per_bedroom: 0,
      minutes_per_specialty_item: 0,
      base_setup_minutes: 0,
    },
    access: {
      minutes_per_floor_no_elevator: 0,
      minutes_per_stair_flight: 0,
      long_carry_multiplier: 0,
      tight_access_adder: 0,
    },
    services: {
      packing_minutes_per_box: 0,
      unpacking_minutes_per_box: 0,
      disassembly_minutes_per_item: 0,
      reassembly_minutes_per_item: 0,
    },
    crew: {
      efficiency_base: 0,
      efficiency_diminishing_factor: 0,
    },
    uncertainty: {
      low_estimate_percentage: 0,
      high_estimate_percentage: 0,
    },
    travel: {
      average_speed_mph: 0,
    },
  };

  data?.forEach((record: CoefficientRecord) => {
    const category = record.category as keyof Coefficients;
    const key = record.key as keyof (typeof coeffs)[typeof category];
    if (coeffs[category]) {
      (coeffs[category] as Record<string, number>)[key] = record.value;
    }
  });

  return coeffs;
}

export async function fetchAllCoefficientRecords(): Promise<CoefficientRecord[]> {
  const { data, error } = await supabase
    .from('coefficients')
    .select('*')
    .order('category', { ascending: true })
    .order('key', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function updateCoefficient(
  id: string,
  value: number,
  changedBy: string = 'admin'
): Promise<void> {
  const { data: oldData, error: fetchError } = await supabase
    .from('coefficients')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (fetchError) throw fetchError;

  const { error: updateError } = await supabase
    .from('coefficients')
    .update({ value })
    .eq('id', id);

  if (updateError) throw updateError;

  if (oldData) {
    await supabase.from('audit_logs').insert({
      table_name: 'coefficients',
      record_id: id,
      action: 'update',
      old_values: { value: oldData.value },
      new_values: { value },
      changed_by: changedBy,
    });
  }
}

export async function saveQuote(
  inputs: JobInputs,
  results: CalculationResults,
  customerInfo?: {
    name?: string;
    email?: string;
    phone?: string;
    jobDate?: string;
    jobTime?: string;
    notes?: string;
  }
): Promise<string> {
  const { data, error } = await supabase
    .from('quotes')
    .insert({
      status: 'draft',
      customer_name: customerInfo?.name,
      customer_email: customerInfo?.email,
      customer_phone: customerInfo?.phone,
      job_date: customerInfo?.jobDate,
      job_time: customerInfo?.jobTime,
      notes: customerInfo?.notes,
      inputs,
      results,
      breakdown: results.breakdown,
    })
    .select('id')
    .single();

  if (error) throw error;
  return data.id;
}

export async function updateQuoteFull(
  id: string,
  inputs: JobInputs,
  results: CalculationResults,
  customerInfo?: {
    name?: string;
    email?: string;
    phone?: string;
    jobDate?: string;
    jobTime?: string;
    notes?: string;
  }
): Promise<void> {
  const { error } = await supabase
    .from('quotes')
    .update({
      customer_name: customerInfo?.name,
      customer_email: customerInfo?.email,
      customer_phone: customerInfo?.phone,
      job_date: customerInfo?.jobDate,
      job_time: customerInfo?.jobTime,
      notes: customerInfo?.notes,
      inputs,
      results,
      breakdown: results.breakdown,
      gemini_explanation: null,
    })
    .eq('id', id);

  if (error) throw error;
}

export async function updateQuote(
  id: string,
  updates: Partial<Quote>
): Promise<void> {
  const { error } = await supabase
    .from('quotes')
    .update(updates)
    .eq('id', id);

  if (error) throw error;
}

export async function fetchQuotes(
  filters?: {
    status?: string;
    searchTerm?: string;
  }
): Promise<Quote[]> {
  let query = supabase
    .from('quotes')
    .select('*')
    .order('created_at', { ascending: false });

  if (filters?.status && filters.status !== 'all') {
    query = query.eq('status', filters.status);
  }

  if (filters?.searchTerm) {
    const term = `%${filters.searchTerm}%`;
    query = query.or(`customer_name.ilike.${term},customer_email.ilike.${term},notes.ilike.${term}`);
  }

  const { data, error } = await query;

  if (error) throw error;
  return data || [];
}

export async function fetchQuoteById(id: string): Promise<Quote | null> {
  const { data, error } = await supabase
    .from('quotes')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function deleteQuote(id: string): Promise<void> {
  const { error } = await supabase
    .from('quotes')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

export async function updateQuoteGeminiExplanation(
  id: string,
  explanation: string
): Promise<void> {
  const { error } = await supabase
    .from('quotes')
    .update({ gemini_explanation: explanation })
    .eq('id', id);

  if (error) throw error;
}

interface AnalyticsData {
  totalQuotes: number;
  statusCounts: Record<string, number>;
  averageJobMinutes: number;
  totalCustomers: number;
  quotesThisMonth: number;
  quotesLastMonth: number;
  avgBedrooms: number;
  elevatorUsage: { origin: number; destination: number; total: number };
  stairsUsage: { origin: number; destination: number; total: number };
}

export async function fetchAnalytics(): Promise<AnalyticsData> {
  const { data: quotes, error } = await supabase
    .from('quotes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;

  const allQuotes = quotes || [];

  const now = new Date();
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

  const statusCounts: Record<string, number> = {
    draft: 0,
    sent: 0,
    booked: 0,
    completed: 0,
    cancelled: 0,
  };

  let totalJobMinutes = 0;
  let totalBedrooms = 0;
  let quotesThisMonth = 0;
  let quotesLastMonth = 0;
  let originElevatorCount = 0;
  let destElevatorCount = 0;
  let originStairsCount = 0;
  let destStairsCount = 0;

  const uniqueCustomers = new Set<string>();

  allQuotes.forEach((quote) => {
    if (statusCounts[quote.status] !== undefined) {
      statusCounts[quote.status]++;
    }

    if (quote.results?.likelyEstimateMinutes) {
      totalJobMinutes += quote.results.likelyEstimateMinutes;
    }

    if (quote.inputs?.bedrooms) {
      totalBedrooms += quote.inputs.bedrooms;
    }

    if (quote.customer_email) {
      uniqueCustomers.add(quote.customer_email.toLowerCase());
    } else if (quote.customer_name) {
      uniqueCustomers.add(quote.customer_name.toLowerCase());
    }

    const createdAt = new Date(quote.created_at);
    if (createdAt >= thisMonthStart) {
      quotesThisMonth++;
    } else if (createdAt >= lastMonthStart && createdAt <= lastMonthEnd) {
      quotesLastMonth++;
    }

    if (quote.inputs?.originHasElevator) {
      originElevatorCount++;
    }
    if (quote.inputs?.destinationHasElevator) {
      destElevatorCount++;
    }
    if (quote.inputs?.originStairsFlights > 0 || quote.inputs?.originFloor > 1) {
      originStairsCount++;
    }
    if (quote.inputs?.destinationStairsFlights > 0 || quote.inputs?.destinationFloor > 1) {
      destStairsCount++;
    }
  });

  const totalQuotes = allQuotes.length;

  return {
    totalQuotes,
    statusCounts,
    averageJobMinutes: totalQuotes > 0 ? Math.round(totalJobMinutes / totalQuotes) : 0,
    totalCustomers: uniqueCustomers.size,
    quotesThisMonth,
    quotesLastMonth,
    avgBedrooms: totalQuotes > 0 ? totalBedrooms / totalQuotes : 0,
    elevatorUsage: {
      origin: originElevatorCount,
      destination: destElevatorCount,
      total: Math.max(originElevatorCount, destElevatorCount),
    },
    stairsUsage: {
      origin: originStairsCount,
      destination: destStairsCount,
      total: Math.max(originStairsCount, destStairsCount),
    },
  };
}
