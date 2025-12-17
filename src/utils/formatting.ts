export function formatMinutesToHours(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);

  if (hours === 0) {
    return `${mins}m`;
  }

  if (mins === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${mins}m`;
}

export function formatMinutesToDecimalHours(minutes: number): string {
  return (minutes / 60).toFixed(1);
}

export function calculatePercentage(part: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((part / total) * 100);
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(d);
}

export function formatDateTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  }).format(d);
}

export function formatAddress(address: {
  street: string;
  unit?: string;
  city: string;
  state: string;
  zipCode: string;
}): string {
  const parts = [address.street];
  if (address.unit) {
    parts[0] += ` ${address.unit}`;
  }
  parts.push(`${address.city}, ${address.state} ${address.zipCode}`);
  return parts.join(', ');
}

export function formatAddressShort(address: {
  city: string;
  state: string;
}): string {
  return `${address.city}, ${address.state}`;
}
