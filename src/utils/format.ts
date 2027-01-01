import type { ImprovementLikelihood } from '../types/models';

const integerFormatter = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 0,
});

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const dateOnlyFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

export const LIKELIHOOD_LABELS: Record<ImprovementLikelihood, string> = {
  0: 'No chance',
  1: 'Very unlikely',
  2: 'Unlikely',
  3: 'Possible',
  4: 'Likely',
  5: 'Definitely',
};

export function formatDistance(meters: number | null | undefined): string {
  if (meters === null || meters === undefined || Number.isNaN(meters)) {
    return '—';
  }
  return `${integerFormatter.format(Math.round(meters))} m`;
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—';
  }
  return integerFormatter.format(value);
}

export function formatDateTime(iso: string | null | undefined, emptyLabel = 'Not recorded'): string {
  if (!iso) return emptyLabel;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return emptyLabel;
  return dateTimeFormatter.format(date);
}

export function formatDateShort(iso: string | null | undefined, emptyLabel = 'Not recorded'): string {
  if (!iso) return emptyLabel;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return emptyLabel;
  return dateOnlyFormatter.format(date);
}

export function formatLikelihood(value: ImprovementLikelihood | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return `${value} / 5 · ${LIKELIHOOD_LABELS[value]}`;
}

export function toDateTimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromDateTimeLocalValue(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export function currentDateTimeLocalValue(): string {
  return toDateTimeLocalValue(new Date().toISOString());
}
