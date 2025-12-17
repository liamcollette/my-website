import type { JobInputs, Coefficients, CalculationResults, TimeBreakdown } from '../types';

export function calculateTravelTime(
  inputs: JobInputs,
  coefficients: Coefficients
): number {
  if (inputs.travelTimeMinutes !== undefined && inputs.travelTimeMinutes > 0) {
    return inputs.travelTimeMinutes;
  }

  if (inputs.travelDistanceMiles !== undefined && inputs.travelDistanceMiles > 0) {
    const hours = inputs.travelDistanceMiles / coefficients.travel.average_speed_mph;
    return Math.round(hours * 60);
  }

  return 0;
}

export function calculateAccessPenalties(
  floor: number,
  hasElevator: boolean,
  stairsFlights: number,
  longCarry: boolean,
  tightAccess: boolean,
  coefficients: Coefficients
): number {
  let penalties = 0;

  if (!hasElevator && floor > 1) {
    penalties += (floor - 1) * coefficients.access.minutes_per_floor_no_elevator;
  }

  penalties += stairsFlights * coefficients.access.minutes_per_stair_flight;

  if (tightAccess) {
    penalties += coefficients.access.tight_access_adder;
  }

  if (longCarry && penalties > 0) {
    penalties *= coefficients.access.long_carry_multiplier;
  }

  return Math.round(penalties);
}

export function calculateInventoryTime(
  inputs: JobInputs,
  coefficients: Coefficients
): number {
  let time = 0;

  time += inputs.boxes * coefficients.inventory.minutes_per_box;
  time += inputs.largeFurniture * coefficients.inventory.minutes_per_furniture;
  time += inputs.appliances * coefficients.inventory.minutes_per_appliance;

  return Math.round(time);
}

export function calculateServicesTime(
  inputs: JobInputs,
  coefficients: Coefficients
): number {
  let time = 0;

  if (inputs.needsPacking) {
    time += inputs.boxes * coefficients.services.packing_minutes_per_box;
  }

  if (inputs.needsUnpacking) {
    time += inputs.boxes * coefficients.services.unpacking_minutes_per_box;
  }

  time += inputs.disassemblyItems * coefficients.services.disassembly_minutes_per_item;
  time += inputs.reassemblyItems * coefficients.services.reassembly_minutes_per_item;

  return Math.round(time);
}

export function calculateCrewEfficiency(
  crewSize: number,
  coefficients: Coefficients
): number {
  if (crewSize <= 0) return 1;
  if (crewSize === 1) return coefficients.crew.efficiency_base;

  const diminishingFactor = coefficients.crew.efficiency_diminishing_factor;
  let efficiency = coefficients.crew.efficiency_base;

  for (let i = 1; i < crewSize; i++) {
    efficiency += coefficients.crew.efficiency_base * (1 - i * diminishingFactor);
  }

  return Math.max(efficiency, crewSize * 0.5);
}

export function convertLaborToClockMinutes(
  laborMinutes: number,
  crewSize: number,
  coefficients: Coefficients
): number {
  if (crewSize <= 0) return laborMinutes;

  const efficiency = calculateCrewEfficiency(crewSize, coefficients);
  return Math.round(laborMinutes / efficiency);
}

export function calculateEstimate(
  inputs: JobInputs,
  coefficients: Coefficients
): CalculationResults {
  const travelMinutes = calculateTravelTime(inputs, coefficients);

  const baseSetupLabor = coefficients.inventory.base_setup_minutes;
  const inventoryLabor = calculateInventoryTime(inputs, coefficients);
  const bedroomsLabor = inputs.bedrooms * coefficients.inventory.minutes_per_bedroom;

  const originAccessLabor = calculateAccessPenalties(
    inputs.originFloor,
    inputs.originHasElevator,
    inputs.originStairsFlights,
    inputs.originLongCarry,
    inputs.originTightAccess,
    coefficients
  );

  const destinationAccessLabor = calculateAccessPenalties(
    inputs.destinationFloor,
    inputs.destinationHasElevator,
    inputs.destinationStairsFlights,
    inputs.destinationLongCarry,
    inputs.destinationTightAccess,
    coefficients
  );

  const servicesLabor = calculateServicesTime(inputs, coefficients);
  const specialtyItemsLabor = inputs.specialtyItems * coefficients.inventory.minutes_per_specialty_item;

  const laborMinutes =
    baseSetupLabor +
    inventoryLabor +
    bedroomsLabor +
    originAccessLabor +
    destinationAccessLabor +
    servicesLabor +
    specialtyItemsLabor;

  const clockMinutes = convertLaborToClockMinutes(laborMinutes, inputs.crewSize, coefficients);
  const totalMinutes = travelMinutes + clockMinutes;

  const lowPercentage = coefficients.uncertainty.low_estimate_percentage / 100;
  const highPercentage = coefficients.uncertainty.high_estimate_percentage / 100;

  const lowEstimateMinutes = Math.round(totalMinutes * (1 + lowPercentage));
  const highEstimateMinutes = Math.round(totalMinutes * (1 + highPercentage));

  const crewHours = (clockMinutes * inputs.crewSize) / 60;

  const efficiency = calculateCrewEfficiency(inputs.crewSize, coefficients);
  const toClockMinutes = (labor: number) => Math.round(labor / efficiency);

  const breakdown: TimeBreakdown = {
    travel: travelMinutes,
    baseSetup: toClockMinutes(baseSetupLabor),
    inventory: toClockMinutes(inventoryLabor),
    bedrooms: toClockMinutes(bedroomsLabor),
    originAccess: toClockMinutes(originAccessLabor),
    destinationAccess: toClockMinutes(destinationAccessLabor),
    services: toClockMinutes(servicesLabor),
    specialtyItems: toClockMinutes(specialtyItemsLabor),
    total: totalMinutes,
  };

  return {
    laborMinutes,
    clockMinutes,
    lowEstimateMinutes,
    likelyEstimateMinutes: totalMinutes,
    highEstimateMinutes,
    crewHours: Math.round(crewHours * 100) / 100,
    breakdown,
  };
}
