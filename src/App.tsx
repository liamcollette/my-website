import { useState } from 'react';
import Navigation from './components/Navigation';
import DashboardPage from './pages/DashboardPage';
import EstimatorPage from './pages/EstimatorPage';
import QuotesPage from './pages/QuotesPage';
import SettingsPage from './pages/SettingsPage';
import type { Quote } from './types';

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [editingQuote, setEditingQuote] = useState<Quote | null>(null);

  const handleEditQuote = (quote: Quote) => {
    setEditingQuote(quote);
    setCurrentPage('estimator');
  };

  const handleEditComplete = () => {
    setEditingQuote(null);
    setCurrentPage('quotes');
  };

  const handleNavigate = (page: string) => {
    if (page !== 'estimator') {
      setEditingQuote(null);
    }
    setCurrentPage(page);
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <Navigation currentPage={currentPage} onNavigate={handleNavigate} />
      <main className="pb-12">
        {currentPage === 'dashboard' && (
          <DashboardPage onNavigate={handleNavigate} />
        )}
        {currentPage === 'estimator' && (
          <EstimatorPage
            editingQuote={editingQuote}
            onEditComplete={handleEditComplete}
          />
        )}
        {currentPage === 'quotes' && (
          <QuotesPage onEditQuote={handleEditQuote} />
        )}
        {currentPage === 'settings' && <SettingsPage />}
      </main>
    </div>
  );
}

export default App;
