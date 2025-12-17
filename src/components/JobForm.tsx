import { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, MapPin, Save, X } from 'lucide-react';
import type { JobInputs, ValidationWarning, Address, InventoryItem } from '../types';
import { validateJobInputs, sanitizeInputs } from '../utils/validation';
import AddressInput, { createEmptyAddress } from './AddressInput';
import InventoryItemManager from './InventoryItemManager';
import { calculateDistance } from '../services/distance';

interface JobFormProps {
  onCalculate: (inputs: JobInputs) => void;
  initialInputs?: JobInputs;
  isEditMode?: boolean;
  onCancel?: () => void;
}

const defaultInputs: JobInputs = {
  crewSize: 2,
  travelTimeMinutes: undefined,
  travelDistanceMiles: undefined,
  bedrooms: 2,
  boxes: 40,
  largeFurniture: 8,
  appliances: 2,
  specialtyItems: 0,
  originAddress: createEmptyAddress(),
  originFloor: 1,
  originHasElevator: false,
  originStairsFlights: 0,
  originLongCarry: false,
  originTightAccess: false,
  destinationAddress: createEmptyAddress(),
  destinationFloor: 1,
  destinationHasElevator: false,
  destinationStairsFlights: 0,
  destinationLongCarry: false,
  destinationTightAccess: false,
  detailedFurniture: [],
  detailedAppliances: [],
  detailedSpecialtyItems: [],
  needsPacking: false,
  needsUnpacking: false,
  disassemblyItems: 0,
  reassemblyItems: 0,
};

function isAddressComplete(address: Address | undefined): boolean {
  if (!address) return false;
  return !!(address.street && address.city && address.state && address.zipCode);
}

export default function JobForm({ onCalculate, initialInputs, isEditMode = false, onCancel }: JobFormProps) {
  const [inputs, setInputs] = useState<JobInputs>(() => {
    if (initialInputs) {
      return {
        ...defaultInputs,
        ...initialInputs,
        originAddress: initialInputs.originAddress || createEmptyAddress(),
        destinationAddress: initialInputs.destinationAddress || createEmptyAddress(),
        detailedFurniture: initialInputs.detailedFurniture || [],
        detailedAppliances: initialInputs.detailedAppliances || [],
        detailedSpecialtyItems: initialInputs.detailedSpecialtyItems || [],
      };
    }
    return defaultInputs;
  });
  const [warnings, setWarnings] = useState<ValidationWarning[]>([]);
  const [isCalculatingDistance, setIsCalculatingDistance] = useState(false);
  const [distanceError, setDistanceError] = useState<string | null>(null);
  const [distanceInfo, setDistanceInfo] = useState<string | null>(null);

  const handleChange = (field: keyof JobInputs, value: number | boolean) => {
    setInputs((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddressChange = (field: 'originAddress' | 'destinationAddress', address: Address) => {
    setInputs((prev) => ({ ...prev, [field]: address }));
    setDistanceInfo(null);
    setDistanceError(null);
  };

  const handleInventoryChange = (
    field: 'detailedFurniture' | 'detailedAppliances' | 'detailedSpecialtyItems',
    items: InventoryItem[]
  ) => {
    setInputs((prev) => ({ ...prev, [field]: items }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDistanceError(null);
    setWarnings([]);

    const originComplete = isAddressComplete(inputs.originAddress);
    const destComplete = isAddressComplete(inputs.destinationAddress);

    let updatedInputs = { ...inputs };

    if (originComplete && destComplete) {
      setIsCalculatingDistance(true);
      try {
        const result = await calculateDistance(inputs.originAddress!, inputs.destinationAddress!);
        updatedInputs = {
          ...updatedInputs,
          travelDistanceMiles: result.distanceMiles,
          travelTimeMinutes: result.estimatedMinutes,
        };
        setDistanceInfo(`Distance: ${result.distanceMiles} miles (approx. ${result.estimatedMinutes} min drive)`);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to calculate distance';
        setDistanceError(errorMessage);
        setIsCalculatingDistance(false);
        return;
      }
      setIsCalculatingDistance(false);
    }

    const sanitized = sanitizeInputs(updatedInputs);
    const validationWarnings = validateJobInputs(sanitized);
    setWarnings(validationWarnings);

    const errors = validationWarnings.filter((w) => w.severity === 'error');
    if (errors.length === 0) {
      onCalculate(sanitized);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-lg shadow-md">
      {isEditMode && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-amber-600" />
            <span className="font-medium text-amber-800">Editing Quote</span>
          </div>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="text-amber-700 hover:text-amber-900 flex items-center gap-1"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
          )}
        </div>
      )}

      <div className="border-b pb-4">
        <h2 className="text-2xl font-bold text-gray-900">Job Details</h2>
        <p className="text-sm text-gray-600 mt-1">Enter the moving job information to calculate time estimate</p>
      </div>

      {warnings.length > 0 && (
        <div className="space-y-2">
          {warnings.map((warning, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-2 p-3 rounded-md ${
                warning.severity === 'error'
                  ? 'bg-red-50 border border-red-200'
                  : 'bg-yellow-50 border border-yellow-200'
              }`}
            >
              <AlertCircle
                className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                  warning.severity === 'error' ? 'text-red-600' : 'text-yellow-600'
                }`}
              />
              <p
                className={`text-sm font-medium ${
                  warning.severity === 'error' ? 'text-red-800' : 'text-yellow-800'
                }`}
              >
                {warning.message}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Crew Size <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            min="1"
            value={inputs.crewSize}
            onChange={(e) => handleChange('crewSize', parseInt(e.target.value) || 1)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Bedrooms <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            min="0"
            value={inputs.bedrooms}
            onChange={(e) => handleChange('bedrooms', parseInt(e.target.value) || 0)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-gray-700" />
            <h3 className="text-lg font-semibold text-gray-900">Origin Location</h3>
          </div>

          <AddressInput
            label="Pickup Address"
            address={inputs.originAddress || createEmptyAddress()}
            onChange={(addr) => handleAddressChange('originAddress', addr)}
          />

          <div className="border-t border-gray-200 pt-4 space-y-3">
            <h4 className="font-medium text-gray-900">Access Conditions</h4>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Floor Number</label>
              <input
                type="number"
                min="0"
                value={inputs.originFloor}
                onChange={(e) => handleChange('originFloor', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
              />
            </div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={inputs.originHasElevator}
                onChange={(e) => handleChange('originHasElevator', e.target.checked)}
                className="w-4 h-4 text-gray-900 rounded focus:ring-2 focus:ring-gray-400"
              />
              <span className="text-sm font-medium text-gray-700">Has Elevator</span>
            </label>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Flights of Stairs</label>
              <input
                type="number"
                min="0"
                value={inputs.originStairsFlights}
                onChange={(e) => handleChange('originStairsFlights', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
              />
            </div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={inputs.originLongCarry}
                onChange={(e) => handleChange('originLongCarry', e.target.checked)}
                className="w-4 h-4 text-gray-900 rounded focus:ring-2 focus:ring-gray-400"
              />
              <span className="text-sm font-medium text-gray-700">Long Carry Distance</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={inputs.originTightAccess}
                onChange={(e) => handleChange('originTightAccess', e.target.checked)}
                className="w-4 h-4 text-gray-900 rounded focus:ring-2 focus:ring-gray-400"
              />
              <span className="text-sm font-medium text-gray-700">Tight Access</span>
            </label>
          </div>
        </div>

        <div className="space-y-4 p-4 bg-gray-100 rounded-lg border border-gray-300">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-gray-700" />
            <h3 className="text-lg font-semibold text-gray-900">Destination Location</h3>
          </div>

          <AddressInput
            label="Delivery Address"
            address={inputs.destinationAddress || createEmptyAddress()}
            onChange={(addr) => handleAddressChange('destinationAddress', addr)}
          />

          <div className="border-t border-gray-300 pt-4 space-y-3">
            <h4 className="font-medium text-gray-900">Access Conditions</h4>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Floor Number</label>
              <input
                type="number"
                min="0"
                value={inputs.destinationFloor}
                onChange={(e) => handleChange('destinationFloor', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
              />
            </div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={inputs.destinationHasElevator}
                onChange={(e) => handleChange('destinationHasElevator', e.target.checked)}
                className="w-4 h-4 text-gray-900 rounded focus:ring-2 focus:ring-gray-400"
              />
              <span className="text-sm font-medium text-gray-700">Has Elevator</span>
            </label>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Flights of Stairs</label>
              <input
                type="number"
                min="0"
                value={inputs.destinationStairsFlights}
                onChange={(e) => handleChange('destinationStairsFlights', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
              />
            </div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={inputs.destinationLongCarry}
                onChange={(e) => handleChange('destinationLongCarry', e.target.checked)}
                className="w-4 h-4 text-gray-900 rounded focus:ring-2 focus:ring-gray-400"
              />
              <span className="text-sm font-medium text-gray-700">Long Carry Distance</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={inputs.destinationTightAccess}
                onChange={(e) => handleChange('destinationTightAccess', e.target.checked)}
                className="w-4 h-4 text-gray-900 rounded focus:ring-2 focus:ring-gray-400"
              />
              <span className="text-sm font-medium text-gray-700">Tight Access</span>
            </label>
          </div>
        </div>
      </div>

      {distanceInfo && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600" />
          <span className="text-green-800">{distanceInfo}</span>
        </div>
      )}

      {distanceError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <span className="text-red-800">{distanceError}</span>
        </div>
      )}

      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900">Inventory</h3>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Boxes</label>
          <input
            type="number"
            min="0"
            value={inputs.boxes}
            onChange={(e) => handleChange('boxes', parseInt(e.target.value) || 0)}
            className="w-48 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <InventoryItemManager
            category="furniture"
            items={inputs.detailedFurniture || []}
            onChange={(items) => handleInventoryChange('detailedFurniture', items)}
            totalCount={inputs.largeFurniture}
            onTotalChange={(count) => handleChange('largeFurniture', count)}
          />

          <InventoryItemManager
            category="appliance"
            items={inputs.detailedAppliances || []}
            onChange={(items) => handleInventoryChange('detailedAppliances', items)}
            totalCount={inputs.appliances}
            onTotalChange={(count) => handleChange('appliances', count)}
          />

          <InventoryItemManager
            category="specialty"
            items={inputs.detailedSpecialtyItems || []}
            onChange={(items) => handleInventoryChange('detailedSpecialtyItems', items)}
            totalCount={inputs.specialtyItems}
            onTotalChange={(count) => handleChange('specialtyItems', count)}
          />
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-lg font-semibold text-gray-900">Additional Services</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={inputs.needsPacking}
              onChange={(e) => handleChange('needsPacking', e.target.checked)}
              className="w-4 h-4 text-gray-900 rounded focus:ring-2 focus:ring-gray-400"
            />
            <span className="text-sm font-medium text-gray-700">Packing Service</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={inputs.needsUnpacking}
              onChange={(e) => handleChange('needsUnpacking', e.target.checked)}
              className="w-4 h-4 text-gray-900 rounded focus:ring-2 focus:ring-gray-400"
            />
            <span className="text-sm font-medium text-gray-700">Unpacking Service</span>
          </label>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Items to Disassemble</label>
            <input
              type="number"
              min="0"
              value={inputs.disassemblyItems}
              onChange={(e) => handleChange('disassemblyItems', parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Items to Reassemble</label>
            <input
              type="number"
              min="0"
              value={inputs.reassemblyItems}
              onChange={(e) => handleChange('reassemblyItems', parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        {isEditMode && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-3 bg-gray-200 text-gray-700 font-semibold rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 flex items-center gap-2"
          >
            <X className="w-5 h-5" />
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isCalculatingDistance}
          className="px-6 py-3 bg-gray-900 text-white font-semibold rounded-md hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isCalculatingDistance ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Calculating...
            </>
          ) : isEditMode ? (
            <>
              <Save className="w-5 h-5" />
              Save Changes
            </>
          ) : (
            <>
              <CheckCircle2 className="w-5 h-5" />
              Calculate Estimate
            </>
          )}
        </button>
      </div>
    </form>
  );
}
