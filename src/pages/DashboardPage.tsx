import { useState, useEffect } from 'react';
import {
  BarChart3,
  FileText,
  Clock,
  Users,
  TrendingUp,
  Calendar,
  ArrowRight,
  Building2,
  ArrowUpDown,
} from 'lucide-react';
import type { Quote } from '../types';
import { fetchQuotes, fetchAnalytics } from '../services/database';
import { formatMinutesToHours, formatDate } from '../utils/formatting';

interface DashboardPageProps {
  onNavigate: (page: string) => void;
}

interface AnalyticsData {
  totalQuotes: number;
  statusCounts: Record<string, number>;
  averageJobMinutes: number;
  totalCustomers: number;
  quotesThisMonth: number;
  quotesLastMonth: number;
  avgBedrooms: number;
  elevatorUsage: { origin: number; destination: number; total: number };
  stairsUsage: { origin: number; destination: number; total: number };
}

export default function DashboardPage({ onNavigate }: DashboardPageProps) {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [recentQuotes, setRecentQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [quotesData, analyticsData] = await Promise.all([
        fetchQuotes(),
        fetchAnalytics(),
      ]);
      setRecentQuotes(quotesData.slice(0, 5));
      setAnalytics(analyticsData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft':
        return 'bg-gray-200 text-gray-800';
      case 'sent':
        return 'bg-gray-400 text-white';
      case 'booked':
        return 'bg-gray-700 text-white';
      case 'completed':
        return 'bg-gray-900 text-white';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-200 text-gray-800';
    }
  };

  const getStatusBarColor = (status: string) => {
    switch (status) {
      case 'draft':
        return 'bg-sky-400';
      case 'sent':
        return 'bg-amber-400';
      case 'booked':
        return 'bg-emerald-500';
      case 'completed':
        return 'bg-teal-600';
      case 'cancelled':
        return 'bg-rose-400';
      default:
        return 'bg-sky-400';
    }
  };

  const getStatusTrackColor = (status: string) => {
    switch (status) {
      case 'draft':
        return 'bg-sky-100';
      case 'sent':
        return 'bg-amber-100';
      case 'booked':
        return 'bg-emerald-100';
      case 'completed':
        return 'bg-teal-100';
      case 'cancelled':
        return 'bg-rose-100';
      default:
        return 'bg-sky-100';
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
        </div>
      </div>
    );
  }

  const totalStatusCount = analytics
    ? Object.values(analytics.statusCounts).reduce((a, b) => a + b, 0)
    : 0;

  const monthlyGrowth =
    analytics && analytics.quotesLastMonth > 0
      ? Math.round(
          ((analytics.quotesThisMonth - analytics.quotesLastMonth) /
            analytics.quotesLastMonth) *
            100
        )
      : analytics?.quotesThisMonth
        ? 100
        : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-light text-gray-900 tracking-wide">
            Analytics Dashboard
          </h1>
          <p className="text-gray-500 mt-1">
            Overview of your moving estimates and business metrics
          </p>
        </div>
        <button
          onClick={() => onNavigate('estimator')}
          className="px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2"
        >
          New Estimate
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-gray-100 rounded-lg">
              <FileText className="w-6 h-6 text-gray-700" />
            </div>
            {monthlyGrowth !== 0 && (
              <span
                className={`text-sm font-medium px-2 py-1 rounded ${monthlyGrowth > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}
              >
                {monthlyGrowth > 0 ? '+' : ''}
                {monthlyGrowth}%
              </span>
            )}
          </div>
          <h3 className="text-3xl font-semibold text-gray-900">
            {analytics?.totalQuotes || 0}
          </h3>
          <p className="text-gray-500 text-sm mt-1">Total Quotes</p>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-gray-100 rounded-lg">
              <Clock className="w-6 h-6 text-gray-700" />
            </div>
          </div>
          <h3 className="text-3xl font-semibold text-gray-900">
            {analytics ? formatMinutesToHours(analytics.averageJobMinutes) : '0h'}
          </h3>
          <p className="text-gray-500 text-sm mt-1">Avg. Job Time</p>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-gray-100 rounded-lg">
              <Users className="w-6 h-6 text-gray-700" />
            </div>
          </div>
          <h3 className="text-3xl font-semibold text-gray-900">
            {analytics?.totalCustomers || 0}
          </h3>
          <p className="text-gray-500 text-sm mt-1">Customers Quoted</p>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-gray-100 rounded-lg">
              <Calendar className="w-6 h-6 text-gray-700" />
            </div>
          </div>
          <h3 className="text-3xl font-semibold text-gray-900">
            {analytics?.quotesThisMonth || 0}
          </h3>
          <p className="text-gray-500 text-sm mt-1">This Month</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2 bg-white rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900">
              Quote Status Distribution
            </h2>
            <BarChart3 className="w-5 h-5 text-gray-400" />
          </div>

          {analytics && totalStatusCount > 0 ? (
            <div className="space-y-4">
              {['draft', 'sent', 'booked', 'completed', 'cancelled'].map(
                (status) => {
                  const count = analytics.statusCounts[status] || 0;
                  const percentage =
                    totalStatusCount > 0
                      ? Math.round((count / totalStatusCount) * 100)
                      : 0;
                  return (
                    <div key={status}>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm font-medium text-gray-700 capitalize">
                          {status}
                        </span>
                        <span className="text-sm text-gray-500">
                          {count} ({percentage}%)
                        </span>
                      </div>
                      <div className={`w-full rounded-full h-3 ${getStatusTrackColor(status)}`}>
                        <div
                          className={`h-3 rounded-full transition-all duration-500 ${getStatusBarColor(status)}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No quotes yet. Create your first estimate to see analytics.
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900">Quick Insights</h2>
            <TrendingUp className="w-5 h-5 text-gray-400" />
          </div>

          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3 mb-2">
                <Building2 className="w-5 h-5 text-gray-600" />
                <span className="text-sm font-medium text-gray-700">
                  Avg. Bedrooms
                </span>
              </div>
              <p className="text-2xl font-semibold text-gray-900">
                {analytics?.avgBedrooms?.toFixed(1) || '0'}
              </p>
            </div>

            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3 mb-2">
                <ArrowUpDown className="w-5 h-5 text-gray-600" />
                <span className="text-sm font-medium text-gray-700">
                  Jobs with Stairs
                </span>
              </div>
              <p className="text-2xl font-semibold text-gray-900">
                {analytics?.stairsUsage?.total || 0}
                <span className="text-sm font-normal text-gray-500 ml-1">
                  of {analytics?.totalQuotes || 0}
                </span>
              </p>
            </div>

            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3 mb-2">
                <Building2 className="w-5 h-5 text-gray-600" />
                <span className="text-sm font-medium text-gray-700">
                  Jobs with Elevator
                </span>
              </div>
              <p className="text-2xl font-semibold text-gray-900">
                {analytics?.elevatorUsage?.total || 0}
                <span className="text-sm font-normal text-gray-500 ml-1">
                  of {analytics?.totalQuotes || 0}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">Recent Quotes</h2>
          <button
            onClick={() => onNavigate('quotes')}
            className="text-sm text-gray-600 hover:text-gray-900 flex items-center gap-1"
          >
            View All
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {recentQuotes.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                    Customer
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                    Created
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                    Est. Time
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                    Bedrooms
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {recentQuotes.map((quote) => (
                  <tr
                    key={quote.id}
                    className="border-b border-gray-100 hover:bg-gray-50 transition-colors cursor-pointer"
                    onClick={() => onNavigate('quotes')}
                  >
                    <td className="py-3 px-4">
                      <div>
                        <p className="font-medium text-gray-900">
                          {quote.customer_name || 'Unnamed'}
                        </p>
                        <p className="text-sm text-gray-500">
                          {quote.customer_email || 'No email'}
                        </p>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {formatDate(quote.created_at)}
                    </td>
                    <td className="py-3 px-4 text-sm font-medium text-gray-900">
                      {formatMinutesToHours(quote.results.likelyEstimateMinutes)}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {quote.inputs.bedrooms}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(quote.status)}`}
                      >
                        {quote.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No quotes yet.</p>
            <button
              onClick={() => onNavigate('estimator')}
              className="mt-2 text-gray-900 hover:underline"
            >
              Create your first estimate
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
