import { useState, useEffect } from 'react';
import { Save, Calendar, Clock, ArrowLeft } from 'lucide-react';

interface CustomerInfoProps {
  onSave: (info: {
    name?: string;
    email?: string;
    phone?: string;
    jobDate?: string;
    jobTime?: string;
    notes?: string;
  }) => void;
  onSaveAndReturn?: (info: {
    name?: string;
    email?: string;
    phone?: string;
    jobDate?: string;
    jobTime?: string;
    notes?: string;
  }) => void;
  isSaving?: boolean;
  initialValues?: {
    name?: string;
    email?: string;
    phone?: string;
    jobDate?: string;
    jobTime?: string;
    notes?: string;
  };
  isEditMode?: boolean;
}

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = ['00', '15', '30', '45'];

function formatScheduledDateTime(date: string | undefined, time: string | undefined): string | null {
  if (!date) return null;

  const dateObj = new Date(date + 'T12:00:00');
  const options: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  };

  const formattedDate = dateObj.toLocaleDateString('en-US', options);

  if (!time) return formattedDate;

  const [hours, minutes] = time.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
  const formattedTime = `${displayHour}:${minutes.toString().padStart(2, '0')} ${period}`;

  return `${formattedDate} at ${formattedTime}`;
}

export default function CustomerInfo({ onSave, onSaveAndReturn, isSaving, initialValues, isEditMode }: CustomerInfoProps) {
  const [name, setName] = useState(initialValues?.name || '');
  const [email, setEmail] = useState(initialValues?.email || '');
  const [phone, setPhone] = useState(initialValues?.phone || '');
  const [jobDate, setJobDate] = useState(initialValues?.jobDate || '');
  const [jobTime, setJobTime] = useState(initialValues?.jobTime || '');
  const [notes, setNotes] = useState(initialValues?.notes || '');

  const [timeHour, setTimeHour] = useState('9');
  const [timeMinute, setTimeMinute] = useState('00');
  const [timePeriod, setTimePeriod] = useState<'AM' | 'PM'>('AM');

  useEffect(() => {
    if (initialValues?.jobTime) {
      const [hours, minutes] = initialValues.jobTime.split(':').map(Number);
      const period = hours >= 12 ? 'PM' : 'AM';
      const displayHour = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
      setTimeHour(displayHour.toString());
      setTimeMinute(minutes.toString().padStart(2, '0'));
      setTimePeriod(period);
    }
  }, [initialValues?.jobTime]);

  useEffect(() => {
    if (initialValues) {
      setName(initialValues.name || '');
      setEmail(initialValues.email || '');
      setPhone(initialValues.phone || '');
      setJobDate(initialValues.jobDate || '');
      setNotes(initialValues.notes || '');
    }
  }, [initialValues]);

  const handleTimeChange = () => {
    let hour = parseInt(timeHour);
    if (timePeriod === 'PM' && hour !== 12) {
      hour += 12;
    } else if (timePeriod === 'AM' && hour === 12) {
      hour = 0;
    }
    const formattedTime = `${hour.toString().padStart(2, '0')}:${timeMinute}`;
    setJobTime(formattedTime);
  };

  useEffect(() => {
    if (timeHour && timeMinute) {
      handleTimeChange();
    }
  }, [timeHour, timeMinute, timePeriod]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name: name.trim() || undefined,
      email: email.trim() || undefined,
      phone: phone.trim() || undefined,
      jobDate: jobDate || undefined,
      jobTime: jobTime || undefined,
      notes: notes.trim() || undefined,
    });
  };

  const scheduledDisplay = formatScheduledDateTime(jobDate, jobTime);

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-md space-y-4">
      <h3 className="text-xl font-bold text-gray-900 mb-4">Customer Information</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Customer Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
            placeholder="John Doe"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
            placeholder="john@example.com"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
            placeholder="(555) 123-4567"
          />
        </div>
      </div>

      <div className="border-t pt-4 mt-4">
        <h4 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-gray-700" />
          Job Schedule
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Job Date</label>
            <input
              type="date"
              value={jobDate}
              onChange={(e) => setJobDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
              <Clock className="w-4 h-4" />
              Start Time
            </label>
            <div className="flex gap-2">
              <select
                value={timeHour}
                onChange={(e) => setTimeHour(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400 bg-white"
              >
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <span className="flex items-center text-gray-500">:</span>
              <select
                value={timeMinute}
                onChange={(e) => setTimeMinute(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400 bg-white"
              >
                {MINUTES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                value={timePeriod}
                onChange={(e) => setTimePeriod(e.target.value as 'AM' | 'PM')}
                className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400 bg-white"
              >
                <option value="AM">AM</option>
                <option value="PM">PM</option>
              </select>
            </div>
          </div>
        </div>

        {scheduledDisplay && (
          <div className="mt-3 p-3 bg-gray-100 border border-gray-300 rounded-lg">
            <p className="text-sm text-gray-800">
              <span className="font-medium">Scheduled:</span> {scheduledDisplay}
            </p>
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
          placeholder="Internal notes about the move..."
        />
      </div>

      <div className="flex justify-end gap-3 pt-2">
        {isEditMode && onSaveAndReturn && (
          <button
            type="button"
            disabled={isSaving}
            onClick={() => {
              onSaveAndReturn({
                name: name.trim() || undefined,
                email: email.trim() || undefined,
                phone: phone.trim() || undefined,
                jobDate: jobDate || undefined,
                jobTime: jobTime || undefined,
                notes: notes.trim() || undefined,
              });
            }}
            className="px-6 py-3 bg-gray-200 text-gray-800 font-semibold rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ArrowLeft className="w-5 h-5" />
            {isSaving ? 'Saving...' : 'Save & Return to Quotes'}
          </button>
        )}
        <button
          type="submit"
          disabled={isSaving}
          className="px-6 py-3 bg-gray-900 text-white font-semibold rounded-md hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Save className="w-5 h-5" />
          {isSaving ? 'Saving...' : 'Save Quote'}
        </button>
      </div>
    </form>
  );
}
