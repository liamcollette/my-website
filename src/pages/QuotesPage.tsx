import { useState, useEffect } from 'react';
import { Search, Eye, Trash2, FileText, Download, Pencil, MapPin, Clock } from 'lucide-react';
import type { Quote, Address } from '../types';
import { fetchQuotes, deleteQuote, updateQuote } from '../services/database';
import { formatDate, formatMinutesToHours } from '../utils/formatting';
import { generateQuotePDF } from '../utils/pdfGenerator';

interface QuotesPageProps {
  onEditQuote: (quote: Quote) => void;
}

function formatAddress(address: Address | undefined): string {
  if (!address) return 'N/A';
  const parts = [address.street];
  if (address.unit) parts.push(address.unit);
  const country = address.country || 'Canada';
  parts.push(`${address.city}, ${address.state} ${address.zipCode}, ${country}`);
  return parts.join(', ');
}

function formatJobDateTime(date: string | undefined, time: string | undefined): string {
  if (!date) return 'N/A';

  const dateObj = new Date(date + 'T12:00:00');
  const formattedDate = dateObj.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  if (!time) return formattedDate;

  const [hours, minutes] = time.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
  const formattedTime = `${displayHour}:${minutes.toString().padStart(2, '0')} ${period}`;

  return `${formattedDate} at ${formattedTime}`;
}

export default function QuotesPage({ onEditQuote }: QuotesPageProps) {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    loadQuotes();
  }, [statusFilter, searchTerm]);

  const loadQuotes = async () => {
    setLoading(true);
    try {
      const data = await fetchQuotes({
        status: statusFilter,
        searchTerm: searchTerm || undefined,
      });
      setQuotes(data);
    } catch (error) {
      console.error('Error loading quotes:', error);
      alert('Failed to load quotes');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this quote?')) return;

    try {
      await deleteQuote(id);
      loadQuotes();
      if (selectedQuote?.id === id) {
        setSelectedQuote(null);
      }
    } catch (error) {
      console.error('Error deleting quote:', error);
      alert('Failed to delete quote');
    }
  };

  const handleStatusChange = async (newStatus: Quote['status']) => {
    if (!selectedQuote || updatingStatus) return;

    setUpdatingStatus(true);
    try {
      await updateQuote(selectedQuote.id, { status: newStatus });
      setSelectedQuote({ ...selectedQuote, status: newStatus });
      setQuotes(quotes.map(q =>
        q.id === selectedQuote.id ? { ...q, status: newStatus } : q
      ));
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Failed to update status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft':
        return 'bg-gray-200 text-gray-800';
      case 'sent':
        return 'bg-blue-100 text-blue-800';
      case 'booked':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-200 text-gray-800';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">Quotes Dashboard</h2>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by customer name, email, or notes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
          >
            <option value="all">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="sent">Sent</option>
            <option value="booked">Booked</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
        </div>
      ) : quotes.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No quotes found</h3>
          <p className="text-gray-600">Create your first quote in the Estimator</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            {quotes.map((quote) => (
              <div
                key={quote.id}
                className={`bg-white p-4 rounded-lg shadow-md hover:shadow-lg transition-shadow cursor-pointer ${
                  selectedQuote?.id === quote.id ? 'ring-2 ring-gray-900' : ''
                }`}
                onClick={() => setSelectedQuote(quote)}
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {quote.customer_name || 'Unnamed Customer'}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {quote.customer_email || 'No email'}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                      quote.status
                    )}`}
                  >
                    {quote.status}
                  </span>
                </div>

                <div className="flex justify-between items-center text-sm text-gray-600 mb-2">
                  <span>Created: {formatDate(quote.created_at)}</span>
                  {quote.job_date && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatJobDateTime(quote.job_date, quote.job_time)}
                    </span>
                  )}
                </div>

                <div className="flex justify-between items-center pt-2 border-t">
                  <div className="text-sm">
                    <span className="font-medium text-gray-700">Estimate: </span>
                    <span className="text-gray-900 font-semibold">
                      {formatMinutesToHours(quote.results.likelyEstimateMinutes)}
                    </span>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditQuote(quote);
                      }}
                      className="p-2 text-amber-600 hover:bg-amber-50 rounded-md"
                      title="Edit Quote"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedQuote(quote);
                      }}
                      className="p-2 text-gray-600 hover:bg-gray-100 rounded-md"
                      title="View Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        generateQuotePDF(quote);
                      }}
                      className="p-2 text-green-600 hover:bg-green-50 rounded-md"
                      title="Download PDF"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(quote.id);
                      }}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-md"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {selectedQuote && (
            <div className="bg-white p-6 rounded-lg shadow-md lg:sticky lg:top-4 h-fit">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-gray-900">Quote Details</h3>
                <div className="flex items-center gap-2">
                  <select
                    value={selectedQuote.status}
                    onChange={(e) => handleStatusChange(e.target.value as Quote['status'])}
                    disabled={updatingStatus}
                    className={`px-3 py-1.5 rounded-md text-sm font-medium border-0 cursor-pointer focus:ring-2 focus:ring-gray-400 ${
                      updatingStatus ? 'opacity-50 cursor-not-allowed' : ''
                    } ${
                      selectedQuote.status === 'cancelled'
                        ? 'bg-red-100 text-red-800'
                        : selectedQuote.status === 'completed'
                        ? 'bg-green-100 text-green-800'
                        : selectedQuote.status === 'booked'
                        ? 'bg-yellow-100 text-yellow-800'
                        : selectedQuote.status === 'sent'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-gray-200 text-gray-800'
                    }`}
                  >
                    <option value="draft">Draft</option>
                    <option value="sent">Sent</option>
                    <option value="booked">Booked</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                  <button
                    onClick={() => onEditQuote(selectedQuote)}
                    className="px-3 py-1.5 bg-amber-100 text-amber-700 rounded-md hover:bg-amber-200 flex items-center gap-1 text-sm font-medium"
                  >
                    <Pencil className="w-4 h-4" />
                    Edit
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold text-gray-700 mb-2">Customer Information</h4>
                  <div className="text-sm space-y-1 text-gray-600">
                    <p>Name: {selectedQuote.customer_name || 'N/A'}</p>
                    <p>Email: {selectedQuote.customer_email || 'N/A'}</p>
                    <p>Phone: {selectedQuote.customer_phone || 'N/A'}</p>
                  </div>
                </div>

                {(selectedQuote.job_date || selectedQuote.job_time) && (
                  <div className="bg-gray-100 p-3 rounded-lg">
                    <h4 className="font-semibold text-gray-800 mb-1 flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      Scheduled
                    </h4>
                    <p className="text-sm text-gray-700">
                      {formatJobDateTime(selectedQuote.job_date, selectedQuote.job_time)}
                    </p>
                  </div>
                )}

                {(selectedQuote.inputs.originAddress || selectedQuote.inputs.destinationAddress) && (
                  <div>
                    <h4 className="font-semibold text-gray-700 mb-2 flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      Addresses
                    </h4>
                    <div className="text-sm space-y-2 text-gray-600">
                      <div className="bg-gray-100 p-2 rounded">
                        <span className="font-medium text-gray-700">From: </span>
                        {formatAddress(selectedQuote.inputs.originAddress)}
                      </div>
                      <div className="bg-gray-200 p-2 rounded">
                        <span className="font-medium text-gray-700">To: </span>
                        {formatAddress(selectedQuote.inputs.destinationAddress)}
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <h4 className="font-semibold text-gray-700 mb-2">Time Estimates</h4>
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <div className="bg-gray-100 p-2 rounded">
                      <div className="text-xs text-gray-500">Low</div>
                      <div className="font-semibold text-gray-900">
                        {formatMinutesToHours(selectedQuote.results.lowEstimateMinutes)}
                      </div>
                    </div>
                    <div className="bg-gray-200 p-2 rounded">
                      <div className="text-xs text-gray-600">Likely</div>
                      <div className="font-semibold text-gray-900">
                        {formatMinutesToHours(selectedQuote.results.likelyEstimateMinutes)}
                      </div>
                    </div>
                    <div className="bg-gray-300 p-2 rounded">
                      <div className="text-xs text-gray-600">High</div>
                      <div className="font-semibold text-gray-900">
                        {formatMinutesToHours(selectedQuote.results.highEstimateMinutes)}
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-700 mb-2">Job Details</h4>
                  <div className="text-sm grid grid-cols-2 gap-2 text-gray-600">
                    <p>Crew Size: {selectedQuote.inputs.crewSize}</p>
                    <p>Bedrooms: {selectedQuote.inputs.bedrooms}</p>
                    <p>Boxes: {selectedQuote.inputs.boxes}</p>
                    <p>Large Furniture: {selectedQuote.inputs.largeFurniture}</p>
                    <p>Appliances: {selectedQuote.inputs.appliances}</p>
                    {selectedQuote.inputs.specialtyItems > 0 && (
                      <p>Specialty Items: {selectedQuote.inputs.specialtyItems}</p>
                    )}
                  </div>
                </div>

                {selectedQuote.inputs.detailedFurniture && selectedQuote.inputs.detailedFurniture.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-gray-700 mb-2">Furniture Details</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      {selectedQuote.inputs.detailedFurniture.map((item) => (
                        <li key={item.id} className="flex justify-between">
                          <span>{item.presetName || item.customDescription}</span>
                          <span className="text-gray-500">x{item.quantity}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {selectedQuote.inputs.detailedAppliances && selectedQuote.inputs.detailedAppliances.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-gray-700 mb-2">Appliance Details</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      {selectedQuote.inputs.detailedAppliances.map((item) => (
                        <li key={item.id} className="flex justify-between">
                          <span>{item.presetName || item.customDescription}</span>
                          <span className="text-gray-500">x{item.quantity}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {selectedQuote.inputs.detailedSpecialtyItems && selectedQuote.inputs.detailedSpecialtyItems.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-gray-700 mb-2">Specialty Items</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      {selectedQuote.inputs.detailedSpecialtyItems.map((item) => (
                        <li key={item.id} className="flex justify-between">
                          <span>{item.presetName || item.customDescription}</span>
                          <span className="text-gray-500">x{item.quantity}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {selectedQuote.notes && (
                  <div>
                    <h4 className="font-semibold text-gray-700 mb-2">Notes</h4>
                    <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded">{selectedQuote.notes}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
