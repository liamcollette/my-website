import { useState, useEffect } from 'react';
import { Save, RotateCcw } from 'lucide-react';
import type { CoefficientRecord } from '../types';
import { fetchAllCoefficientRecords, updateCoefficient } from '../services/database';

export default function SettingsPage() {
  const [coefficients, setCoefficients] = useState<CoefficientRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editedValues, setEditedValues] = useState<Record<string, number>>({});

  useEffect(() => {
    loadCoefficients();
  }, []);

  const loadCoefficients = async () => {
    setLoading(true);
    try {
      const data = await fetchAllCoefficientRecords();
      setCoefficients(data);
      setEditedValues({});
    } catch (error) {
      console.error('Error loading coefficients:', error);
      alert('Failed to load coefficients');
    } finally {
      setLoading(false);
    }
  };

  const handleValueChange = (id: string, value: number) => {
    setEditedValues((prev) => ({ ...prev, [id]: value }));
  };

  const handleSave = async () => {
    const updates = Object.entries(editedValues);
    if (updates.length === 0) {
      alert('No changes to save');
      return;
    }

    setSaving(true);
    try {
      for (const [id, value] of updates) {
        await updateCoefficient(id, value, 'admin');
      }
      await loadCoefficients();
      alert('Coefficients updated successfully');
    } catch (error) {
      console.error('Error saving coefficients:', error);
      alert('Failed to save coefficients');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (confirm('Are you sure you want to reset all unsaved changes?')) {
      setEditedValues({});
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'inventory':
        return 'Inventory';
      case 'access':
        return 'Access Penalties';
      case 'services':
        return 'Additional Services';
      case 'crew':
        return 'Crew Efficiency';
      case 'uncertainty':
        return 'Uncertainty Bands';
      case 'travel':
        return 'Travel';
      default:
        return category;
    }
  };

  const groupedCoefficients = coefficients.reduce((acc, coeff) => {
    if (!acc[coeff.category]) {
      acc[coeff.category] = [];
    }
    acc[coeff.category].push(coeff);
    return acc;
  }, {} as Record<string, CoefficientRecord[]>);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Coefficient Settings</h2>
        <p className="text-gray-600">
          Adjust the calculation parameters to fine-tune your time estimates
        </p>
      </div>

      {Object.keys(editedValues).length > 0 && (
        <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 mb-6 rounded-md">
          <p className="text-yellow-800 font-medium">
            You have unsaved changes. Click Save to apply them.
          </p>
        </div>
      )}

      <div className="space-y-6">
        {Object.entries(groupedCoefficients).map(([category, coeffs]) => (
          <div key={category} className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              {getCategoryLabel(category)}
            </h3>
            <div className="space-y-4">
              {coeffs.map((coeff) => (
                <div key={coeff.id} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700">
                      {coeff.description}
                    </label>
                    <p className="text-xs text-gray-500 mt-1">
                      Key: {coeff.key}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.1"
                      value={editedValues[coeff.id] ?? coeff.value}
                      onChange={(e) =>
                        handleValueChange(coeff.id, parseFloat(e.target.value) || 0)
                      }
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
                    />
                    <span className="text-sm text-gray-600 min-w-fit">{coeff.unit}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-end gap-4 mt-6">
        <button
          onClick={handleReset}
          disabled={Object.keys(editedValues).length === 0}
          className="px-6 py-3 bg-gray-200 text-gray-700 font-semibold rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RotateCcw className="w-5 h-5" />
          Reset Changes
        </button>
        <button
          onClick={handleSave}
          disabled={saving || Object.keys(editedValues).length === 0}
          className="px-6 py-3 bg-gray-900 text-white font-semibold rounded-md hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Save className="w-5 h-5" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </div>
  );
}
