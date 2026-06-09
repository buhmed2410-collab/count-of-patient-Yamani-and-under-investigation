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
  YEMENI: { label: 'يمني', color: '#D85A30' },
  'UNDER INVESTIGATION': { label: 'قيد الدراسة', color: '#1D9E75' },
  UNDECIDED: { label: 'البدون', color: '#185FA5' },
};

export const MONTHS_AR = [
  '',
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];
