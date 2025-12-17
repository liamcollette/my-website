import type { JobInputs, ValidationWarning, Address } from '../types';

function isAddressComplete(address: Address | undefined): boolean {
  if (!address) return false;
  return !!(address.street && address.city && address.state && address.zipCode);
}

export function validateJobInputs(inputs: JobInputs): ValidationWarning[] {
  const warnings: ValidationWarning[] = [];

  if (inputs.crewSize < 1) {
    warnings.push({
      field: 'crewSize',
      message: 'Crew size must be at least 1',
      severity: 'error',
    });
  }

  if (inputs.crewSize > 10) {
    warnings.push({
      field: 'crewSize',
      message: 'Crew size over 10 is unusually large',
      severity: 'warning',
    });
  }

  if (inputs.bedrooms < 0) {
    warnings.push({
      field: 'bedrooms',
      message: 'Bedrooms cannot be negative',
      severity: 'error',
    });
  }

  if (inputs.boxes < 0) {
    warnings.push({
      field: 'boxes',
      message: 'Boxes cannot be negative',
      severity: 'error',
    });
  }

  if (inputs.largeFurniture < 0) {
    warnings.push({
      field: 'largeFurniture',
      message: 'Large furniture count cannot be negative',
      severity: 'error',
    });
  }

  if (inputs.appliances < 0) {
    warnings.push({
      field: 'appliances',
      message: 'Appliances count cannot be negative',
      severity: 'error',
    });
  }

  if (inputs.specialtyItems < 0) {
    warnings.push({
      field: 'specialtyItems',
      message: 'Specialty items cannot be negative',
      severity: 'error',
    });
  }

  if (inputs.bedrooms === 0 && inputs.boxes > 50) {
    warnings.push({
      field: 'boxes',
      message: 'Very high box count for a studio/zero-bedroom space',
      severity: 'warning',
    });
  }

  if (inputs.bedrooms === 1 && inputs.boxes > 80) {
    warnings.push({
      field: 'boxes',
      message: 'Very high box count for a one-bedroom space',
      severity: 'warning',
    });
  }

  if (inputs.bedrooms >= 2 && inputs.boxes < 20) {
    warnings.push({
      field: 'boxes',
      message: 'Low box count for a multi-bedroom space',
      severity: 'warning',
    });
  }

  if (inputs.crewSize === 1 && (inputs.boxes > 100 || inputs.largeFurniture > 15)) {
    warnings.push({
      field: 'crewSize',
      message: 'Large job scope might require more crew members',
      severity: 'warning',
    });
  }

  if (inputs.crewSize >= 5 && inputs.boxes < 50 && inputs.largeFurniture < 10) {
    warnings.push({
      field: 'crewSize',
      message: 'Large crew for relatively small job scope',
      severity: 'warning',
    });
  }

  if (inputs.originStairsFlights < 0 || inputs.destinationStairsFlights < 0) {
    warnings.push({
      field: 'stairs',
      message: 'Stairs flights cannot be negative',
      severity: 'error',
    });
  }

  if (inputs.originFloor < 0 || inputs.destinationFloor < 0) {
    warnings.push({
      field: 'floor',
      message: 'Floor number cannot be negative',
      severity: 'error',
    });
  }

  if (inputs.disassemblyItems < 0 || inputs.reassemblyItems < 0) {
    warnings.push({
      field: 'assembly',
      message: 'Assembly items cannot be negative',
      severity: 'error',
    });
  }

  if (inputs.disassemblyItems > inputs.largeFurniture + 5) {
    warnings.push({
      field: 'disassemblyItems',
      message: 'More disassembly items than furniture pieces',
      severity: 'warning',
    });
  }

  if (inputs.reassemblyItems > inputs.largeFurniture + 5) {
    warnings.push({
      field: 'reassemblyItems',
      message: 'More reassembly items than furniture pieces',
      severity: 'warning',
    });
  }

  if (inputs.needsPacking && inputs.boxes === 0) {
    warnings.push({
      field: 'needsPacking',
      message: 'Packing service selected but no boxes specified',
      severity: 'warning',
    });
  }

  if (inputs.needsUnpacking && inputs.boxes === 0) {
    warnings.push({
      field: 'needsUnpacking',
      message: 'Unpacking service selected but no boxes specified',
      severity: 'warning',
    });
  }

  if (inputs.travelTimeMinutes !== undefined && inputs.travelTimeMinutes < 0) {
    warnings.push({
      field: 'travelTimeMinutes',
      message: 'Travel time cannot be negative',
      severity: 'error',
    });
  }

  if (inputs.travelDistanceMiles !== undefined && inputs.travelDistanceMiles < 0) {
    warnings.push({
      field: 'travelDistanceMiles',
      message: 'Travel distance cannot be negative',
      severity: 'error',
    });
  }

  const hasValidTravelData =
    (inputs.travelTimeMinutes !== undefined && inputs.travelTimeMinutes > 0) ||
    (inputs.travelDistanceMiles !== undefined && inputs.travelDistanceMiles > 0);
  const hasBothAddresses =
    isAddressComplete(inputs.originAddress) && isAddressComplete(inputs.destinationAddress);

  if (!hasValidTravelData && !hasBothAddresses) {
    warnings.push({
      field: 'travel',
      message: 'Enter both addresses or specify travel time/distance manually',
      severity: 'warning',
    });
  }

  return warnings;
}

export function clampValue(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function sanitizeInputs(inputs: JobInputs): JobInputs {
  return {
    ...inputs,
    crewSize: Math.max(1, Math.floor(inputs.crewSize)),
    bedrooms: Math.max(0, Math.floor(inputs.bedrooms)),
    boxes: Math.max(0, Math.floor(inputs.boxes)),
    largeFurniture: Math.max(0, Math.floor(inputs.largeFurniture)),
    appliances: Math.max(0, Math.floor(inputs.appliances)),
    specialtyItems: Math.max(0, Math.floor(inputs.specialtyItems)),
    originFloor: Math.max(0, Math.floor(inputs.originFloor)),
    originStairsFlights: Math.max(0, Math.floor(inputs.originStairsFlights)),
    destinationFloor: Math.max(0, Math.floor(inputs.destinationFloor)),
    destinationStairsFlights: Math.max(0, Math.floor(inputs.destinationStairsFlights)),
    disassemblyItems: Math.max(0, Math.floor(inputs.disassemblyItems)),
    reassemblyItems: Math.max(0, Math.floor(inputs.reassemblyItems)),
    travelTimeMinutes: inputs.travelTimeMinutes ? Math.max(0, inputs.travelTimeMinutes) : undefined,
    travelDistanceMiles: inputs.travelDistanceMiles
      ? Math.max(0, inputs.travelDistanceMiles)
      : undefined,
  };
}
