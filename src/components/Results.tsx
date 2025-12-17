import { Clock, Users, TrendingUp, ChevronDown, ChevronUp, MapPin, Navigation, Truck } from 'lucide-react';
import { useState } from 'react';
import type { CalculationResults, Address } from '../types';
import { formatMinutesToHours, calculatePercentage, formatAddress, formatAddressShort } from '../utils/formatting';

interface ResultsProps {
  results: CalculationResults;
  crewSize: number;
  geminiExplanation?: string;
  isLoadingExplanation?: boolean;
  originAddress?: Address;
  destinationAddress?: Address;
  travelDistanceMiles?: number;
  travelTimeMinutes?: number;
}

function isAddressComplete(address: Address | undefined): boolean {
  if (!address) return false;
  return !!(address.street && address.city && address.state && address.zipCode);
}

export default function Results({
  results,
  crewSize,
  geminiExplanation,
  isLoadingExplanation,
  originAddress,
  destinationAddress,
  travelDistanceMiles,
  travelTimeMinutes,
}: ResultsProps) {
  const [showBreakdown, setShowBreakdown] = useState(true);

  const hasRouteInfo = isAddressComplete(originAddress) && isAddressComplete(destinationAddress);
  const travelLabel = travelDistanceMiles
    ? `Travel Time (${travelDistanceMiles} mi)`
    : 'Travel Time';

  const breakdownItems = [
    { label: travelLabel, value: results.breakdown.travel, color: 'bg-gray-600' },
    { label: 'Base Setup', value: results.breakdown.baseSetup, color: 'bg-slate-500' },
    { label: 'Inventory Handling', value: results.breakdown.inventory, color: 'bg-green-500' },
    { label: 'Bedroom Baseline', value: results.breakdown.bedrooms, color: 'bg-yellow-500' },
    { label: 'Origin Access', value: results.breakdown.originAccess, color: 'bg-orange-500' },
    { label: 'Destination Access', value: results.breakdown.destinationAccess, color: 'bg-red-500' },
    { label: 'Additional Services', value: results.breakdown.services, color: 'bg-teal-500' },
    { label: 'Specialty Items', value: results.breakdown.specialtyItems, color: 'bg-pink-500' },
  ].filter((item) => item.value > 0);

  return (
    <div className="space-y-6">
      {hasRouteInfo && originAddress && destinationAddress && (
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-6 rounded-xl shadow-lg text-white">
          <div className="flex items-center gap-2 mb-4">
            <Truck className="w-6 h-6 text-blue-400" />
            <h2 className="text-xl font-bold">Route Summary</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr,auto,1fr] gap-4 items-center">
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-5 h-5 text-blue-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-wider text-blue-300 font-medium mb-1">Origin</p>
                  <p className="font-semibold text-white truncate">{formatAddressShort(originAddress)}</p>
                  <p className="text-sm text-slate-300 truncate">{originAddress.street}{originAddress.unit ? ` ${originAddress.unit}` : ''}</p>
                </div>
              </div>
            </div>

            <div className="hidden lg:flex flex-col items-center gap-2 px-4">
              <div className="flex items-center gap-2">
                <div className="w-16 h-0.5 bg-gradient-to-r from-blue-500 to-emerald-500"></div>
                <Navigation className="w-5 h-5 text-emerald-400 rotate-90" />
                <div className="w-16 h-0.5 bg-gradient-to-r from-emerald-500 to-emerald-400"></div>
              </div>
              {travelDistanceMiles && (
                <div className="text-center">
                  <p className="text-3xl font-bold text-white">{travelDistanceMiles} <span className="text-lg font-normal text-slate-300">mi</span></p>
                  {travelTimeMinutes && (
                    <p className="text-sm text-slate-400">{formatMinutesToHours(travelTimeMinutes)} drive</p>
                  )}
                </div>
              )}
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-5 h-5 text-emerald-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-wider text-emerald-300 font-medium mb-1">Destination</p>
                  <p className="font-semibold text-white truncate">{formatAddressShort(destinationAddress)}</p>
                  <p className="text-sm text-slate-300 truncate">{destinationAddress.street}{destinationAddress.unit ? ` ${destinationAddress.unit}` : ''}</p>
                </div>
              </div>
            </div>
          </div>

          {travelDistanceMiles && (
            <div className="lg:hidden mt-4 flex justify-center">
              <div className="bg-white/10 backdrop-blur-sm rounded-lg px-6 py-3 text-center">
                <p className="text-2xl font-bold text-white">{travelDistanceMiles} <span className="text-base font-normal text-slate-300">miles</span></p>
                {travelTimeMinutes && (
                  <p className="text-sm text-slate-400">{formatMinutesToHours(travelTimeMinutes)} estimated drive</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Time Estimates</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-gray-50 border-2 border-gray-300 p-4 rounded-lg">
            <div className="text-sm font-medium text-gray-600 mb-1">Low Estimate</div>
            <div className="text-3xl font-bold text-gray-900">
              {formatMinutesToHours(results.lowEstimateMinutes)}
            </div>
            <div className="text-xs text-gray-500 mt-1">{results.lowEstimateMinutes} minutes</div>
          </div>

          <div className="bg-gray-100 border-2 border-gray-400 p-4 rounded-lg">
            <div className="text-sm font-medium text-gray-700 mb-1">Likely Estimate</div>
            <div className="text-3xl font-bold text-gray-900">
              {formatMinutesToHours(results.likelyEstimateMinutes)}
            </div>
            <div className="text-xs text-gray-600 mt-1">{results.likelyEstimateMinutes} minutes</div>
          </div>

          <div className="bg-gray-200 border-2 border-gray-500 p-4 rounded-lg">
            <div className="text-sm font-medium text-gray-700 mb-1">High Estimate</div>
            <div className="text-3xl font-bold text-gray-900">
              {formatMinutesToHours(results.highEstimateMinutes)}
            </div>
            <div className="text-xs text-gray-600 mt-1">{results.highEstimateMinutes} minutes</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
            <Users className="w-8 h-8 text-gray-700" />
            <div>
              <div className="text-sm text-gray-600">Crew Size</div>
              <div className="text-xl font-semibold text-gray-900">{crewSize} people</div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
            <Clock className="w-8 h-8 text-gray-700" />
            <div>
              <div className="text-sm text-gray-600">Total Crew Hours</div>
              <div className="text-xl font-semibold text-gray-900">{results.crewHours} hours</div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <button
          onClick={() => setShowBreakdown(!showBreakdown)}
          className="w-full flex items-center justify-between text-left"
        >
          <h3 className="text-xl font-bold text-gray-900">Time Breakdown</h3>
          {showBreakdown ? (
            <ChevronUp className="w-5 h-5 text-gray-500" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-500" />
          )}
        </button>

        {showBreakdown && (
          <div className="mt-4 space-y-3">
            {breakdownItems.map((item) => {
              const percentage = calculatePercentage(item.value, results.breakdown.total);
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-gray-700">{item.label}</span>
                    <span className="text-gray-900 font-semibold">
                      {formatMinutesToHours(item.value)} ({percentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`${item.color} h-2 rounded-full transition-all duration-500`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
            <div className="pt-3 border-t">
              <div className="flex justify-between text-sm font-bold">
                <span className="text-gray-900">Total Time</span>
                <span className="text-gray-900">{formatMinutesToHours(results.breakdown.total)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {geminiExplanation && (
        <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-gray-900">
          <div className="flex items-start gap-3 mb-3">
            <TrendingUp className="w-6 h-6 text-gray-700 mt-0.5" />
            <div>
              <h3 className="text-xl font-bold text-gray-900">Insight</h3>
              <p className="text-xs text-gray-500 mt-1">
                Informational only - estimates above are the source of truth
              </p>
            </div>
          </div>
          <div className="prose prose-sm max-w-none">
            <p className="text-gray-700 whitespace-pre-wrap">{geminiExplanation}</p>
          </div>
        </div>
      )}

      {isLoadingExplanation && (
        <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-gray-400">
          <div className="flex items-center gap-3">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
            <p className="text-gray-700">Analyzing move details...</p>
          </div>
        </div>
      )}
    </div>
  );
}
