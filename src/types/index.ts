export type Country = 'Canada' | 'United States';

export interface Address {
  street: string;
  unit?: string;
  city: string;
  state: string;
  zipCode: string;
  country: Country;
}

export type InventoryCategory = 'furniture' | 'appliance' | 'specialty';

export interface InventoryItem {
  id: string;
  category: InventoryCategory;
  presetName?: string;
  customDescription?: string;
  quantity: number;
}

export interface JobInputs {
  crewSize: number;
  travelTimeMinutes?: number;
  travelDistanceMiles?: number;
  bedrooms: number;
  boxes: number;
  largeFurniture: number;
  appliances: number;
  specialtyItems: number;

  originAddress?: Address;
  originFloor: number;
  originHasElevator: boolean;
  originStairsFlights: number;
  originLongCarry: boolean;
  originTightAccess: boolean;

  destinationAddress?: Address;
  destinationFloor: number;
  destinationHasElevator: boolean;
  destinationStairsFlights: number;
  destinationLongCarry: boolean;
  destinationTightAccess: boolean;

  detailedFurniture?: InventoryItem[];
  detailedAppliances?: InventoryItem[];
  detailedSpecialtyItems?: InventoryItem[];

  needsPacking: boolean;
  needsUnpacking: boolean;
  disassemblyItems: number;
  reassemblyItems: number;
}

export interface Coefficients {
  inventory: {
    minutes_per_box: number;
    minutes_per_furniture: number;
    minutes_per_appliance: number;
    minutes_per_bedroom: number;
    minutes_per_specialty_item: number;
    base_setup_minutes: number;
  };
  access: {
    minutes_per_floor_no_elevator: number;
    minutes_per_stair_flight: number;
    long_carry_multiplier: number;
    tight_access_adder: number;
  };
  services: {
    packing_minutes_per_box: number;
    unpacking_minutes_per_box: number;
    disassembly_minutes_per_item: number;
    reassembly_minutes_per_item: number;
  };
  crew: {
    efficiency_base: number;
    efficiency_diminishing_factor: number;
  };
  uncertainty: {
    low_estimate_percentage: number;
    high_estimate_percentage: number;
  };
  travel: {
    average_speed_mph: number;
  };
}

export interface TimeBreakdown {
  travel: number;
  baseSetup: number;
  inventory: number;
  bedrooms: number;
  originAccess: number;
  destinationAccess: number;
  services: number;
  specialtyItems: number;
  total: number;
}

export interface CalculationResults {
  laborMinutes: number;
  clockMinutes: number;
  lowEstimateMinutes: number;
  likelyEstimateMinutes: number;
  highEstimateMinutes: number;
  crewHours: number;
  breakdown: TimeBreakdown;
}

export interface Quote {
  id: string;
  created_at: string;
  updated_at: string;
  status: 'draft' | 'sent' | 'booked' | 'completed' | 'cancelled';
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  job_date?: string;
  job_time?: string;
  notes?: string;
  inputs: JobInputs;
  results: CalculationResults;
  breakdown: TimeBreakdown;
  gemini_explanation?: string;
}

export interface CoefficientRecord {
  id: string;
  created_at: string;
  updated_at: string;
  category: 'inventory' | 'access' | 'services' | 'crew' | 'uncertainty' | 'travel';
  key: string;
  value: number;
  unit: string;
  description: string;
}

export interface AuditLog {
  id: string;
  created_at: string;
  table_name: string;
  record_id: string;
  action: 'insert' | 'update' | 'delete';
  old_values?: Record<string, unknown>;
  new_values?: Record<string, unknown>;
  changed_by?: string;
}

export interface ValidationWarning {
  field: string;
  message: string;
  severity: 'warning' | 'error';
}

export const FURNITURE_PRESETS = [
  'King Bed',
  'Queen Bed',
  'Full Bed',
  'Twin Bed',
  'Dresser',
  'Nightstand',
  'Dining Table',
  'Dining Chairs (set of 4)',
  'Sectional Sofa',
  'Sofa',
  'Loveseat',
  'Recliner',
  'Armchair',
  'Coffee Table',
  'End Table',
  'Bookshelf',
  'Desk',
  'Office Chair',
  'Armoire',
  'Wardrobe',
  'TV Stand',
  'Entertainment Center',
  'China Cabinet',
  'Buffet/Sideboard',
] as const;

export const APPLIANCE_PRESETS = [
  'Refrigerator',
  'Washer',
  'Dryer',
  'Dishwasher',
  'Stove/Oven',
  'Microwave',
  'Freezer',
  'Window AC Unit',
  'Portable AC',
  'Dehumidifier',
  'Wine Cooler',
  'Mini Fridge',
] as const;

export const SPECIALTY_PRESETS = [
  'Upright Piano',
  'Baby Grand Piano',
  'Grand Piano',
  'Pool Table',
  'Safe (under 200 lbs)',
  'Safe (200-500 lbs)',
  'Safe (over 500 lbs)',
  'Hot Tub',
  'Grandfather Clock',
  'Treadmill',
  'Elliptical',
  'Home Gym Equipment',
  'Large Aquarium',
  'Marble/Stone Table',
  'Antique Furniture',
  'Large Mirror/Artwork',
] as const;

export const US_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut',
  'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa',
  'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan',
  'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire',
  'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio',
  'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota',
  'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia',
  'Wisconsin', 'Wyoming',
] as const;

export const CANADIAN_PROVINCES = [
  'Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 'Newfoundland and Labrador',
  'Northwest Territories', 'Nova Scotia', 'Nunavut', 'Ontario', 'Prince Edward Island',
  'Quebec', 'Saskatchewan', 'Yukon',
] as const;

export const COUNTRIES: Country[] = ['Canada', 'United States'];
