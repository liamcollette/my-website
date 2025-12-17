import type { Address, Country } from '../types';
import { US_STATES, CANADIAN_PROVINCES, COUNTRIES } from '../types';

interface AddressInputProps {
  label: string;
  address: Address;
  onChange: (address: Address) => void;
  className?: string;
}

const emptyAddress: Address = {
  street: '',
  unit: '',
  city: '',
  state: '',
  zipCode: '',
  country: 'Canada',
};

export function createEmptyAddress(): Address {
  return { ...emptyAddress };
}

function getRegionsForCountry(country: Country): readonly string[] {
  return country === 'Canada' ? CANADIAN_PROVINCES : US_STATES;
}

function getRegionLabel(country: Country): string {
  return country === 'Canada' ? 'Province' : 'State';
}

function getPostalCodeLabel(country: Country): string {
  return country === 'Canada' ? 'Postal Code' : 'ZIP Code';
}

function getPostalCodePlaceholder(country: Country): string {
  return country === 'Canada' ? 'A1A 1A1' : '12345';
}

export default function AddressInput({
  label,
  address,
  onChange,
  className = '',
}: AddressInputProps) {
  const handleChange = (field: keyof Address, value: string) => {
    if (field === 'country') {
      onChange({ ...address, country: value as Country, state: '' });
    } else {
      onChange({ ...address, [field]: value });
    }
  };

  const effectiveCountry = address.country || 'Canada';
  const regions = getRegionsForCountry(effectiveCountry);

  return (
    <div className={`space-y-3 ${className}`}>
      <h4 className="font-medium text-gray-900">{label}</h4>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Country <span className="text-red-500">*</span>
        </label>
        <select
          value={effectiveCountry}
          onChange={(e) => handleChange('country', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400 bg-white"
          required
        >
          {COUNTRIES.map((country) => (
            <option key={country} value={country}>
              {country}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Street Address
        </label>
        <input
          type="text"
          value={address.street}
          onChange={(e) => handleChange('street', e.target.value)}
          placeholder="123 Main Street"
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Apt/Unit (optional)
        </label>
        <input
          type="text"
          value={address.unit || ''}
          onChange={(e) => handleChange('unit', e.target.value)}
          placeholder="Apt 4B"
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            City
          </label>
          <input
            type="text"
            value={address.city}
            onChange={(e) => handleChange('city', e.target.value)}
            placeholder="City"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {getRegionLabel(effectiveCountry)}
          </label>
          <select
            value={address.state}
            onChange={(e) => handleChange('state', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400 bg-white"
          >
            <option value="">{getRegionLabel(effectiveCountry)}</option>
            {regions.map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {getPostalCodeLabel(effectiveCountry)}
          </label>
          <input
            type="text"
            value={address.zipCode}
            onChange={(e) => handleChange('zipCode', e.target.value)}
            placeholder={getPostalCodePlaceholder(effectiveCountry)}
            maxLength={10}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
          />
        </div>
      </div>
    </div>
  );
}
