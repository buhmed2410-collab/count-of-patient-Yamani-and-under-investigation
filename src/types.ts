/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface CSVRow {
  Month: string;
  Year: string;
  ESTABLISHMENT: string;
  NATIONALITY: string;
  'count patient'?: string | number;
  'Total visit'?: string | number;
  [key: string]: any;
}

export interface AggregatedRow {
  Month: string;
  Year: string;
  ESTABLISHMENT: string;
  NATIONALITY: string;
  patients: number;
  visits: number;
}

export interface UploadedFile {
  name: string;
  rowsCount: number;
  agg: AggregatedRow[];
}

export type ViewType = 'dash' | 'table' | 'charts';

export const NATIONALITIES_MAP: Record<string, { label: string; color: string }> = {
  YEMENI: { label: 'اليمني (Yemeni)', color: '#10B981' }, // Beautiful emerald
  'UNDER INVESTIGATION': { label: 'تحت الدراسة (Under Investigation)', color: '#3B82F6' }, // Electric blue
  UNDECIDED: { label: 'البدون (Bidoon)', color: '#F59E0B' }, // Warm amber
};

export const MONTHS_EN = [
  '',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const MONTHS_AR = MONTHS_EN; // Graceful compatibility fallback if any code depends on it

