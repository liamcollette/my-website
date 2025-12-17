import { useState, useEffect, useMemo } from 'react';
import JobForm from '../components/JobForm';
import Results from '../components/Results';
import CustomerInfo from '../components/CustomerInfo';
import type { JobInputs, CalculationResults, Coefficients, Quote } from '../types';
import { calculateEstimate } from '../utils/calculationEngine';
import { fetchCoefficients, saveQuote, updateQuoteFull, updateQuoteGeminiExplanation } from '../services/database';
import { generateExplanation } from '../services/gemini';

interface EstimatorPageProps {
  editingQuote?: Quote | null;
  onEditComplete?: () => void;
}

export default function EstimatorPage({ editingQuote, onEditComplete }: EstimatorPageProps) {
  const [coefficients, setCoefficients] = useState<Coefficients | null>(null);
  const [results, setResults] = useState<CalculationResults | null>(null);
  const [currentInputs, setCurrentInputs] = useState<JobInputs | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [geminiExplanation, setGeminiExplanation] = useState<string | undefined>(undefined);
  const [isLoadingExplanation, setIsLoadingExplanation] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const isEditMode = !!editingQuote;

  useEffect(() => {
    loadCoefficients();
  }, []);

  useEffect(() => {
    if (editingQuote) {
      setCurrentInputs(editingQuote.inputs);
      setResults(editingQuote.results);
      setGeminiExplanation(editingQuote.gemini_explanation || undefined);
      setFormKey((prev) => prev + 1);
    } else {
      setCurrentInputs(null);
      setResults(null);
      setGeminiExplanation(undefined);
    }
  }, [editingQuote]);

  const customerInitialValues = useMemo(() => {
    if (!editingQuote) return undefined;
    return {
      name: editingQuote.customer_name || '',
      email: editingQuote.customer_email || '',
      phone: editingQuote.customer_phone || '',
      jobDate: editingQuote.job_date || '',
      jobTime: editingQuote.job_time || '',
      notes: editingQuote.notes || '',
    };
  }, [editingQuote]);

  const loadCoefficients = async () => {
    try {
      const coeffs = await fetchCoefficients();
      setCoefficients(coeffs);
    } catch (error) {
      console.error('Error loading coefficients:', error);
      alert('Failed to load calculation coefficients. Please refresh the page.');
    }
  };

  const handleCalculate = async (inputs: JobInputs) => {
    if (!coefficients) {
      alert('Coefficients not loaded yet. Please wait...');
      return;
    }

    const calculatedResults = calculateEstimate(inputs, coefficients);
    setResults(calculatedResults);
    setCurrentInputs(inputs);
    setSaveSuccess(false);
    setGeminiExplanation(undefined);

    setIsLoadingExplanation(true);
    try {
      const explanation = await generateExplanation(inputs, calculatedResults);
      setGeminiExplanation(explanation);
    } catch (error) {
      console.error('Error generating explanation:', error);
      setGeminiExplanation('Unable to generate AI explanation at this time.');
    } finally {
      setIsLoadingExplanation(false);
    }
  };

  const handleSaveQuote = async (customerInfo: {
    name?: string;
    email?: string;
    phone?: string;
    jobDate?: string;
    jobTime?: string;
    notes?: string;
  }) => {
    if (!results || !currentInputs) {
      alert('Please calculate an estimate first');
      return;
    }

    setIsSaving(true);
    try {
      if (isEditMode && editingQuote) {
        await updateQuoteFull(editingQuote.id, currentInputs, results, customerInfo);
        if (geminiExplanation) {
          await updateQuoteGeminiExplanation(editingQuote.id, geminiExplanation);
        }
      } else {
        const quoteId = await saveQuote(currentInputs, results, customerInfo);
        if (geminiExplanation) {
          await updateQuoteGeminiExplanation(quoteId, geminiExplanation);
        }
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      console.error('Error saving quote:', error);
      alert('Failed to save quote. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAndReturn = async (customerInfo: {
    name?: string;
    email?: string;
    phone?: string;
    jobDate?: string;
    jobTime?: string;
    notes?: string;
  }) => {
    if (!results || !currentInputs) {
      alert('Please calculate an estimate first');
      return;
    }

    setIsSaving(true);
    try {
      if (isEditMode && editingQuote) {
        await updateQuoteFull(editingQuote.id, currentInputs, results, customerInfo);
        if (geminiExplanation) {
          await updateQuoteGeminiExplanation(editingQuote.id, geminiExplanation);
        }
      } else {
        const quoteId = await saveQuote(currentInputs, results, customerInfo);
        if (geminiExplanation) {
          await updateQuoteGeminiExplanation(quoteId, geminiExplanation);
        }
      }
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        onEditComplete?.();
      }, 1000);
    } catch (error) {
      console.error('Error saving quote:', error);
      alert('Failed to save quote. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    onEditComplete?.();
  };

  if (!coefficients) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-700">Loading coefficients...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {saveSuccess && (
        <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-md">
          <p className="text-green-800 font-medium">
            {isEditMode ? 'Quote updated successfully!' : 'Quote saved successfully!'}
          </p>
        </div>
      )}

      <JobForm
        key={formKey}
        onCalculate={handleCalculate}
        initialInputs={editingQuote?.inputs}
        isEditMode={isEditMode}
        onCancel={handleCancelEdit}
      />

      {results && currentInputs && (
        <>
          <Results
            results={results}
            crewSize={currentInputs.crewSize}
            geminiExplanation={geminiExplanation}
            isLoadingExplanation={isLoadingExplanation}
            originAddress={currentInputs.originAddress}
            destinationAddress={currentInputs.destinationAddress}
            travelDistanceMiles={currentInputs.travelDistanceMiles}
            travelTimeMinutes={currentInputs.travelTimeMinutes}
          />
          <CustomerInfo
            onSave={handleSaveQuote}
            onSaveAndReturn={isEditMode ? handleSaveAndReturn : undefined}
            isSaving={isSaving}
            initialValues={customerInitialValues}
            isEditMode={isEditMode}
          />
        </>
      )}
    </div>
  );
}
