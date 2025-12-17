import { useState } from 'react';
import { Plus, Trash2, Package, Sofa, Zap, Star } from 'lucide-react';
import type { InventoryItem, InventoryCategory } from '../types';
import {
  FURNITURE_PRESETS,
  APPLIANCE_PRESETS,
  SPECIALTY_PRESETS,
} from '../types';

interface InventoryItemManagerProps {
  category: InventoryCategory;
  items: InventoryItem[];
  onChange: (items: InventoryItem[]) => void;
  totalCount: number;
  onTotalChange: (count: number) => void;
}

const categoryConfig = {
  furniture: {
    label: 'Large Furniture',
    presets: FURNITURE_PRESETS,
    icon: Sofa,
    quickAdd: ['King Bed', 'Queen Bed', 'Sofa', 'Dresser', 'Dining Table'],
    bgColor: 'bg-gray-50',
    borderColor: 'border-gray-200',
    iconColor: 'text-gray-600',
    buttonColor: 'bg-gray-700 hover:bg-gray-800',
  },
  appliance: {
    label: 'Appliances',
    presets: APPLIANCE_PRESETS,
    icon: Zap,
    quickAdd: ['Refrigerator', 'Washer', 'Dryer', 'Dishwasher'],
    bgColor: 'bg-gray-100',
    borderColor: 'border-gray-300',
    iconColor: 'text-gray-700',
    buttonColor: 'bg-gray-800 hover:bg-gray-900',
  },
  specialty: {
    label: 'Specialty Items',
    presets: SPECIALTY_PRESETS,
    icon: Star,
    quickAdd: ['Upright Piano', 'Pool Table', 'Treadmill'],
    bgColor: 'bg-white',
    borderColor: 'border-gray-400',
    iconColor: 'text-gray-800',
    buttonColor: 'bg-gray-900 hover:bg-black',
  },
};

export default function InventoryItemManager({
  category,
  items,
  onChange,
  totalCount,
  onTotalChange,
}: InventoryItemManagerProps) {
  const [inputMode, setInputMode] = useState<'preset' | 'custom'>('preset');
  const [selectedPreset, setSelectedPreset] = useState('');
  const [customDescription, setCustomDescription] = useState('');
  const [quantity, setQuantity] = useState(1);

  const config = categoryConfig[category];
  const Icon = config.icon;

  const generateId = () => `${category}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  const addItem = () => {
    if (inputMode === 'preset' && !selectedPreset) return;
    if (inputMode === 'custom' && !customDescription.trim()) return;

    const newItem: InventoryItem = {
      id: generateId(),
      category,
      presetName: inputMode === 'preset' ? selectedPreset : undefined,
      customDescription: inputMode === 'custom' ? customDescription.trim() : undefined,
      quantity,
    };

    const newItems = [...items, newItem];
    onChange(newItems);
    updateTotalFromItems(newItems);

    setSelectedPreset('');
    setCustomDescription('');
    setQuantity(1);
  };

  const quickAddItem = (presetName: string) => {
    const newItem: InventoryItem = {
      id: generateId(),
      category,
      presetName,
      quantity: 1,
    };

    const newItems = [...items, newItem];
    onChange(newItems);
    updateTotalFromItems(newItems);
  };

  const removeItem = (id: string) => {
    const newItems = items.filter((item) => item.id !== id);
    onChange(newItems);
    updateTotalFromItems(newItems);
  };

  const updateItemQuantity = (id: string, newQuantity: number) => {
    if (newQuantity < 1) return;
    const newItems = items.map((item) =>
      item.id === id ? { ...item, quantity: newQuantity } : item
    );
    onChange(newItems);
    updateTotalFromItems(newItems);
  };

  const updateTotalFromItems = (itemList: InventoryItem[]) => {
    const total = itemList.reduce((sum, item) => sum + item.quantity, 0);
    onTotalChange(total);
  };

  const getItemDisplay = (item: InventoryItem) => {
    return item.presetName || item.customDescription || 'Unknown item';
  };

  const itemizedTotal = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className={`p-4 rounded-lg border ${config.bgColor} ${config.borderColor}`}>
      <div className="flex items-center gap-2 mb-4">
        <Icon className={`w-5 h-5 ${config.iconColor}`} />
        <h4 className="font-semibold text-gray-900">{config.label}</h4>
        <span className="ml-auto text-sm font-medium text-gray-600">
          Total: {Math.max(totalCount, itemizedTotal)}
        </span>
      </div>

      <div className="space-y-4">
        <div className="flex gap-2 mb-3">
          {config.quickAdd.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => quickAddItem(preset)}
              className="px-2 py-1 text-xs bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
            >
              + {preset}
            </button>
          ))}
        </div>

        <div className="flex gap-2 mb-3">
          <button
            type="button"
            onClick={() => setInputMode('preset')}
            className={`px-3 py-1.5 text-sm rounded ${
              inputMode === 'preset'
                ? `${config.buttonColor} text-white`
                : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            Select from List
          </button>
          <button
            type="button"
            onClick={() => setInputMode('custom')}
            className={`px-3 py-1.5 text-sm rounded ${
              inputMode === 'custom'
                ? `${config.buttonColor} text-white`
                : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            Custom Entry
          </button>
        </div>

        <div className="flex gap-2">
          {inputMode === 'preset' ? (
            <select
              value={selectedPreset}
              onChange={(e) => setSelectedPreset(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400 bg-white"
            >
              <option value="">Select an item...</option>
              {config.presets.map((preset) => (
                <option key={preset} value={preset}>
                  {preset}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={customDescription}
              onChange={(e) => setCustomDescription(e.target.value)}
              placeholder="Enter custom item description..."
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
            />
          )}

          <input
            type="number"
            min="1"
            value={quantity}
            onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
            className="w-20 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400 text-center"
            title="Quantity"
          />

          <button
            type="button"
            onClick={addItem}
            disabled={
              (inputMode === 'preset' && !selectedPreset) ||
              (inputMode === 'custom' && !customDescription.trim())
            }
            className={`px-3 py-2 ${config.buttonColor} text-white rounded-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1`}
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
        </div>

        {items.length > 0 && (
          <div className="mt-4 space-y-2">
            <h5 className="text-sm font-medium text-gray-700">Added Items:</h5>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 p-2 bg-white rounded border border-gray-200"
                >
                  <Package className="w-4 h-4 text-gray-400" />
                  <span className="flex-1 text-sm text-gray-800">
                    {getItemDisplay(item)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateItemQuantity(item.id, item.quantity - 1)}
                      className="w-6 h-6 flex items-center justify-center text-gray-500 hover:bg-gray-100 rounded"
                    >
                      -
                    </button>
                    <span className="w-8 text-center text-sm font-medium">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateItemQuantity(item.id, item.quantity + 1)}
                      className="w-6 h-6 flex items-center justify-center text-gray-500 hover:bg-gray-100 rounded"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="p-1 text-red-500 hover:bg-red-50 rounded"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-gray-200">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Or enter total count directly:
          </label>
          <input
            type="number"
            min="0"
            value={totalCount}
            onChange={(e) => onTotalChange(parseInt(e.target.value) || 0)}
            className="w-32 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
          />
          <p className="text-xs text-gray-500 mt-1">
            This will be used if greater than itemized total
          </p>
        </div>
      </div>
    </div>
  );
}
