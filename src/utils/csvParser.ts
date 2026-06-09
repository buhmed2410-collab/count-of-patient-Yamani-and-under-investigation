/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CSVRow, AggregatedRow } from '../types';

/**
 * Parses double-quoted CSV data taking line terminators and commas inside quotes into account.
 */
export function parseCSV(text: string): CSVRow[] {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines: string[] = [];
  
  let currentLine = '';
  let insideQuotes = false;

  for (let i = 0; i < normalized.length; i++) {
    const char = normalized[i];
    if (char === '"') {
      insideQuotes = !insideQuotes;
      currentLine += char;
    } else if (char === '\n' && !insideQuotes) {
      lines.push(currentLine);
      currentLine = '';
    } else {
      currentLine += char;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }

  if (lines.length < 2) return [];

  function splitLine(line: string): string[] {
    const cols: string[] = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') {
        inQ = !inQ;
      } else if (c === ',' && !inQ) {
        cols.push(cur.trim());
        cur = '';
      } else {
        cur += c;
      }
    }
    cols.push(cur.trim());
    return cols;
  }

  const rawHeader = splitLine(lines[0]);
  const header = rawHeader.map(h => h.replace(/^"|"$/g, '').trim());

  if (header.length < 2) return [];

  const rows: CSVRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const vals = splitLine(line);
    const obj: any = {};
    header.forEach((h, j) => {
      let val = (vals[j] || '').trim();
      // Remove double quotes wrapping value if present
      val = val.replace(/^"|"$/g, '');
      obj[h] = val;
    });
    rows.push(obj as CSVRow);
  }
  return rows;
}

/**
 * Aggregates CSV rows by Month, Year, Establishment, and Nationality
 */
export function aggregateRows(rows: CSVRow[]): AggregatedRow[] {
  const map: Record<string, AggregatedRow> = {};

  rows.forEach(r => {
    // Find keys regardless of casing
    const moKey = Object.keys(r).find(k => k.toLowerCase() === 'month') || 'Month';
    const yrKey = Object.keys(r).find(k => k.toLowerCase() === 'year') || 'Year';
    const estKey = Object.keys(r).find(k => k.toLowerCase() === 'establishment') || 'ESTABLISHMENT';
    const natKey = Object.keys(r).find(k => k.toLowerCase() === 'nationality') || 'NATIONALITY';
    const patKey = Object.keys(r).find(k => k.toLowerCase() === 'count patient') || 'count patient';
    const visKey = Object.keys(r).find(k => k.toLowerCase() === 'total visit') || 'Total visit';

    const mo = String(r[moKey] || '').trim();
    const yr = String(r[yrKey] || '').trim();
    const est = String(r[estKey] || '').trim();
    const nat = String(r[natKey] || '').trim().toUpperCase(); // Normalise to upper case for consistency
    const pat = parseInt(String(r[patKey] || '0'), 10) || 0;
    const vis = parseInt(String(r[visKey] || '0'), 10) || 0;

    // Check minimum required attributes
    if (!est || !nat || !mo || !yr) return;

    const key = `${mo}|||${yr}|||${est}|||${nat}`;
    if (!map[key]) {
      map[key] = {
        Month: mo,
        Year: yr,
        ESTABLISHMENT: est,
        NATIONALITY: nat,
        patients: 0,
        visits: 0,
      };
    }
    map[key].patients += pat;
    map[key].visits += vis;
  });

  return Object.values(map);
}

/**
 * Merges two aggregated datasets together.
 */
export function mergeAggregatedData(existing: AggregatedRow[], incoming: AggregatedRow[]): AggregatedRow[] {
  const map: Record<string, AggregatedRow> = {};

  [...existing, ...incoming].forEach(r => {
    const key = `${r.Month}|||${r.Year}|||${r.ESTABLISHMENT}|||${r.NATIONALITY}`;
    if (!map[key]) {
      map[key] = { ...r, patients: 0, visits: 0 };
    }
    map[key].patients += r.patients;
    map[key].visits += r.visits;
  });

  return Object.values(map);
}
