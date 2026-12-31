export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatLabel(rawValue: string): string {
  return rawValue
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function getStockMeta(stockQuantity: number): {
  label: string;
  tone: 'success' | 'warning' | 'danger';
  isAvailable: boolean;
} {
  if (stockQuantity <= 0) {
    return { label: 'Out of stock', tone: 'danger', isAvailable: false };
  }
  if (stockQuantity <= 5) {
    return { label: `Only ${stockQuantity} left`, tone: 'warning', isAvailable: true };
  }
  return { label: 'In stock', tone: 'success', isAvailable: true };
}

export function getBookingStatusMeta(status: string): {
  label: string;
  tone: 'success' | 'warning' | 'danger' | 'blue' | 'neutral';
  hint: string;
} {
  switch (status) {
    case 'pending':
      return {
        label: 'Waiting for Admin Approval',
        tone: 'warning',
        hint: 'Wait for admin approval on your plumber service request.',
      };
    case 'assigned':
      return {
        label: 'Approved — Shared with Plumber',
        tone: 'blue',
        hint: 'Admin approved and shared your request with the plumber.',
      };
    case 'confirmed':
      return {
        label: 'Accepted by Plumber',
        tone: 'success',
        hint: 'Your plumber has accepted this service request.',
      };
    case 'inProgress':
      return {
        label: 'Work In Progress',
        tone: 'blue',
        hint: 'Plumber is working on your service.',
      };
    case 'completed':
      return {
        label: 'Completed',
        tone: 'success',
        hint: 'Service completed.',
      };
    case 'cancelled':
      return {
        label: 'Cancelled / Declined',
        tone: 'danger',
        hint: 'This service request was cancelled or declined.',
      };
    default:
      return {
        label: formatLabel(status),
        tone: 'neutral',
        hint: '',
      };
  }
}
