/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AggregatedRow, NATIONALITIES_MAP, MONTHS_EN } from '../types';

interface TableViewProps {
  aggregatedData: AggregatedRow[];
  themePreset?: 'classic' | 'emerald-aurora';
}

export default function TableView({ aggregatedData, themePreset }: TableViewProps) {
  const isEmerald = themePreset === 'emerald-aurora';

  if (aggregatedData.length === 0) {
    return (
      <div className={`text-center py-20 border rounded-3xl shadow-sm ${
        isEmerald 
          ? 'bg-[#06120E] border-emerald-500/10 text-slate-400' 
          : 'text-slate-450 bg-white dark:bg-slate-900 border-slate-105 dark:border-slate-855'
      }`}>
        <p className={`text-xs font-bold uppercase tracking-widest ${isEmerald ? 'text-emerald-400' : 'text-slate-500'}`}>
          Upload CSV to View Detailed Ledger
        </p>
      </div>
    );
  }

  // Helper selectors
  const getUnique = (field: keyof AggregatedRow): string[] => {
    return [...new Set(aggregatedData.map(r => String(r[field])))].filter(Boolean).sort();
  };

  const getMonthsAndYears = () => {
    const list = [...new Set(aggregatedData.map(r => `${r.Month}_${r.Year}`))];
    return list
      .map(m => {
        const [mo, yr] = m.split('_').map(Number);
        return {
          key: m,
          label: `${MONTHS_EN[mo] || mo} ${yr}`,
          year: yr,
          month: mo,
        };
      })
      .sort((a, b) => (a.year !== b.year ? a.year - b.year : a.month - b.month));
  };

  const sumValues = (filters: Partial<AggregatedRow>) => {
    return aggregatedData
      .filter(r =>
        Object.entries(filters).every(([k, v]) => String(r[k as keyof AggregatedRow]) === String(v))
      )
      .reduce(
        (accum, curr) => {
          accum.patients += curr.patients;
          accum.visits += curr.visits;
          return accum;
        },
        { patients: 0, visits: 0 }
      );
  };

  const formatNumber = (n: number) => {
    return n === 0 ? '—' : n.toLocaleString('en-US');
  };

  const nationalities = getUnique('NATIONALITY');
  const establishments = getUnique('ESTABLISHMENT');
  const monthList = getMonthsAndYears();

  // Initialize and calculate cumulative totals
  const estTotals: Record<string, { patients: number; visits: number; natBreakdown: Record<string, { p: number; v: number }> }> = {};
  establishments.forEach(est => {
    estTotals[est] = {
      patients: 0,
      visits: 0,
      natBreakdown: {},
    };
    nationalities.forEach(n => {
      estTotals[est].natBreakdown[n] = { p: 0, v: 0 };
    });
  });

  let grandP = 0;
  let grandV = 0;
  const grandNatBreakdown: Record<string, { p: number; v: number }> = {};
  nationalities.forEach(n => {
    grandNatBreakdown[n] = { p: 0, v: 0 };
  });

  // Calculate dynamic threshold average for highlighting high-activity medical establishments
  const calculatedRowsCount = monthList.length * establishments.length;
  const calculatedTotalPatients = aggregatedData.reduce((acc, curr) => acc + curr.patients, 0);
  const averagePatientsPerRow = calculatedRowsCount > 0 ? (calculatedTotalPatients / calculatedRowsCount) : 0;

  return (
    <div className={`border rounded-3xl p-6 shadow-sm transition-all duration-300 ${
      isEmerald 
        ? 'bg-white border-[#cbdcd5] text-[#1c4b3d] shadow-[0_4px_22px_0_rgba(16,185,129,0.03)]' 
        : 'bg-white dark:bg-slate-900 border-slate-105 dark:border-slate-855'
    }`}>
      <div className="mb-4 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h3 className={`text-sm font-extrabold tracking-tight mb-1 ${isEmerald ? 'text-[#0f533f]' : 'text-slate-800 dark:text-white'}`}>
            Detailed Period Ledger & Cumulative Totals (دفتر الأستاذ التفصيلي وإجمالي الفترات)
          </h3>
          <p className="text-[10px] text-slate-400">
            The calculated monthly average is <span className={`font-mono font-extrabold ${isEmerald ? 'text-[#059669]' : 'text-blue-500'}`}>{Math.round(averagePatientsPerRow).toLocaleString('en-US')}</span> patients. Starred items represent facilities exceeding this threshold.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className={`inline-block w-3 h-3 rounded animate-pulse ${isEmerald ? 'bg-emerald-500/10 border border-emerald-400/40' : 'bg-amber-500/10 border border-amber-305'}`} />
          <span className="text-[10px] font-bold text-slate-500">High Outpatient Activity Threshold</span>
        </div>
      </div>

      <div className={`overflow-x-auto w-full border rounded-2xl scrollbar-thin ${
        isEmerald ? 'border-emerald-600/15' : 'border-slate-100 dark:border-slate-800'
      }`}>
        <table className="w-full text-xs text-center border-collapse">
          {/* Main Top Header */}
          <thead>
            <tr className={isEmerald ? 'bg-[#cbdcd5] text-[#0f3a2f] border-b border-[#cbdcd5]' : 'bg-slate-900 text-slate-300'}>
              <th className={`py-4 px-3 font-bold border-r ${isEmerald ? 'border-[#cbdcd5] text-[#0f3a2f]' : 'border-slate-800'}`} rowSpan={2}>Month (الشهر)</th>
              <th className={`py-4 px-3 font-bold text-left pl-4 border-r ${isEmerald ? 'border-[#cbdcd5] text-[#0f3a2f]' : 'border-slate-800'}`} rowSpan={2}>Medical Establishment (المؤسسة الصحية)</th>
              {nationalities.map((nat) => (
                <th key={nat} className={`py-3 px-3 font-black border-r ${
                  isEmerald ? 'bg-[#dbeae3] border-[#cbdcd5] text-[#0d3429]' : 'bg-slate-800 text-white border-slate-800'
                }`} colSpan={2}>
                  {NATIONALITIES_MAP[nat]?.label || nat}
                </th>
              ))}
              <th className={`py-3 px-3 font-black text-white border-r ${
                isEmerald ? 'bg-[#10b981] border-[#cbdcd5]' : 'bg-blue-600 border-slate-800'
              }`} colSpan={2}>
                Total (الإجمالي)
              </th>
            </tr>
            <tr className={isEmerald ? 'bg-[#ebf4f0] text-[#14473a]' : 'bg-slate-800 text-slate-350'}>
              {nationalities.map((nat) => (
                <React.Fragment key={nat}>
                  <th className={`py-2.5 px-2 font-bold text-[10px] border-r ${isEmerald ? 'border-[#cbdcd5]' : 'border-slate-700'}`}>عدد المرضى</th>
                  <th className={`py-2.5 px-2 font-bold text-[10px] border-r ${isEmerald ? 'border-[#cbdcd5]' : 'border-slate-700'}`}>عدد الزيارات</th>
                </React.Fragment>
              ))}
              <th className={`py-2.5 px-2 font-bold text-[10px] text-white border-r ${
                isEmerald ? 'bg-[#0f9f6e]' : 'bg-blue-750'
              }`}>عدد المرضى</th>
              <th className={`py-2.5 px-2 font-bold text-[10px] text-white border-r ${
                isEmerald ? 'bg-[#0f9f6e]' : 'bg-blue-750'
              }`}>عدد الزيارات</th>
            </tr>
          </thead>

          {/* Table Body Content */}
          <tbody className={`divide-y ${isEmerald ? 'divide-[#cbdcd5]/80' : 'divide-slate-100 dark:divide-slate-800'}`}>
            {monthList.map((m, mIndex) => {
              const moStr = String(m.month);
              const yrStr = String(m.year);

              // Calculated month subtotals
              let monthP = 0;
              let monthV = 0;
              const monthNatBreakdown: Record<string, { p: number; v: number }> = {};
              nationalities.forEach(n => {
                monthNatBreakdown[n] = { p: 0, v: 0 };
              });

              const showSubHeader = mIndex > 0;

              return (
                <React.Fragment key={m.key}>
                  {showSubHeader && (
                    <>
                      <tr className={isEmerald ? 'bg-[#cbdcd5] text-[#0f3a2f] border-b border-[#cbdcd5]' : 'bg-slate-900 text-slate-350 border-b border-slate-800'}>
                        <td
                           className={`font-black text-center border-l font-sans p-2.5 select-none text-xs border-b border-t ${
                             isEmerald 
                               ? 'bg-[#f4fbfc] text-[#0f533f] border-[#cbdcd5]'
                               : 'bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 border-slate-205 font-extrabold'
                           }`}
                           rowSpan={establishments.length + 3}
                           style={{ verticalAlign: 'middle' }}
                        >
                          {m.label}
                        </td>
                        <th className={`py-3 px-3 font-bold text-left pl-4 border-r ${isEmerald ? 'border-[#cbdcd5] text-[#0f3a2f]' : 'border-slate-800 text-slate-200 bg-slate-800'}`} rowSpan={2}>
                          Medical Establishment (المؤسسة الصحية)
                        </th>
                        {nationalities.map((nat) => (
                          <th key={nat} className={`py-2.5 px-3 font-black border-r ${
                            isEmerald ? 'bg-[#dbeae3] border-[#cbdcd5] text-[#0d3429]' : 'bg-slate-800 text-white border-slate-800'
                          }`} colSpan={2}>
                            {NATIONALITIES_MAP[nat]?.label || nat}
                          </th>
                        ))}
                        <th className={`py-2.5 px-3 font-black text-white border-r ${
                          isEmerald ? 'bg-[#10b981] border-[#cbdcd5]' : 'bg-blue-600 border-slate-800'
                        }`} colSpan={2}>
                          Total (الإجمالي)
                        </th>
                      </tr>
                      <tr className={isEmerald ? 'bg-[#ebf4f0] text-[#14473a]' : 'bg-slate-800 text-slate-350 border-b border-slate-805'}>
                        {nationalities.map((nat) => (
                          <React.Fragment key={nat}>
                            <th className={`py-2 px-2 font-bold text-[10px] border-r ${isEmerald ? 'border-[#cbdcd5]' : 'border-slate-700'}`}>عدد المرضى</th>
                            <th className={`py-2 px-2 font-bold text-[10px] border-r ${isEmerald ? 'border-[#cbdcd5]' : 'border-slate-700'}`}>عدد الزيارات</th>
                          </React.Fragment>
                        ))}
                        <th className={`py-2 px-2 font-bold text-[10px] text-white border-r ${
                          isEmerald ? 'bg-[#0f9f6e]' : 'bg-blue-750'
                        }`}>عدد المرضى</th>
                        <th className={`py-2 px-2 font-bold text-[10px] text-white border-r ${
                          isEmerald ? 'bg-[#0f9f6e]' : 'bg-blue-750'
                        }`}>عدد الزيارات</th>
                      </tr>
                    </>
                  )}
                  {establishments.map((est, ei) => {
                    let rowP = 0;
                    let rowV = 0;

                    // Compute specific numbers per nationality
                    const rowNats = nationalities.map(n => {
                      const s = sumValues({
                        ESTABLISHMENT: est,
                        NATIONALITY: n,
                        Month: moStr,
                        Year: yrStr,
                      });

                      // Update local loop parameters
                      monthNatBreakdown[n].p += s.patients;
                      monthNatBreakdown[n].v += s.visits;

                      grandNatBreakdown[n].p += s.patients;
                      grandNatBreakdown[n].v += s.visits;

                      estTotals[est].natBreakdown[n].p += s.patients;
                      estTotals[est].natBreakdown[n].v += s.visits;
                      estTotals[est].patients += s.patients;
                      estTotals[est].visits += s.visits;

                      rowP += s.patients;
                      rowV += s.visits;

                      return s;
                    });

                    monthP += rowP;
                    monthV += rowV;
                    grandP += rowP;
                    grandV += rowV;

                    const isHighVolume = rowP > averagePatientsPerRow && rowP > 0;

                    return (
                      <tr 
                        key={est} 
                        className={`text-[11px] transition-all duration-150 ${
                          isHighVolume 
                            ? isEmerald
                              ? 'bg-emerald-500/5 hover:bg-emerald-500/10 border-l-2 border-l-emerald-600'
                              : 'bg-amber-500/5 dark:bg-amber-400/5 border-l-2 border-l-amber-500 hover:bg-slate-50/80 dark:hover:bg-slate-900/40' 
                            : isEmerald
                              ? 'hover:bg-emerald-500/5'
                              : 'hover:bg-slate-50/80 dark:hover:bg-slate-900/40'
                        }`}
                      >
                        {/* Span Month Name over all establishments + month sum row */}
                        {ei === 0 && !showSubHeader && (
                          <td
                             className={`font-black text-center border-l font-sans p-2.5 select-none text-xs border-b border-t ${
                               isEmerald 
                                 ? 'bg-[#f4fbfc] text-[#0f533f] border-[#cbdcd5] font-black'
                                 : 'bg-slate-50 dark:bg-slate-800 text-blue-600 dark:text-blue-400 border-slate-205 font-extrabold'
                             }`}
                             rowSpan={establishments.length + 1}
                             style={{ verticalAlign: 'middle' }}
                          >
                            {m.label}
                          </td>
                        )}
                        <td className={`p-2 border-r text-left font-bold pr-3 select-all ${
                          isEmerald ? 'border-[#cbdcd5] text-slate-700' : 'border-slate-100 text-slate-800 dark:text-slate-355'
                        }`}>
                          <div className="flex items-center justify-between gap-2">
                            <span>{est}</span>
                            {isHighVolume && (
                              <span 
                                className={`px-2 py-0.5 text-[8.5px] font-extrabold rounded-lg tracking-tighter shrink-0 border ${
                                  isEmerald
                                    ? 'text-emerald-700 bg-emerald-55 border-emerald-500/20'
                                    : 'text-amber-700 bg-amber-100 border-amber-205 dark:text-amber-305 dark:bg-amber-950/40 dark:border-amber-800'
                                }`}
                                title={`Activity exceeds standard threshold average (${rowP.toLocaleString('en-US')} Patients)`}
                              >
                                ★ Active Facility
                              </span>
                            )}
                          </div>
                        </td>
                        {rowNats.map((val, idx) => (
                          <React.Fragment key={idx}>
                            <td className={`p-2 border-r font-mono font-bold ${isEmerald ? 'border-[#cbdcd5] text-[#1c4b3d]' : 'text-slate-600 dark:text-slate-350'}`}>
                              {formatNumber(val.patients)}
                            </td>
                            <td className={`p-2 border-r font-mono ${isEmerald ? 'border-[#cbdcd5] text-slate-500' : 'text-slate-500 dark:text-slate-400'}`}>
                              {formatNumber(val.visits)}
                            </td>
                          </React.Fragment>
                        ))}
                        <td className={`p-2 border-r font-bold font-mono ${
                          isEmerald 
                            ? 'border-[#cbdcd5] bg-emerald-50/40 text-emerald-700' 
                            : 'text-slate-850 dark:text-white bg-slate-50/50 dark:bg-slate-900/30'
                        }`}>
                          {formatNumber(rowP)}
                        </td>
                        <td className={`p-2 border-r font-bold font-mono ${
                          isEmerald 
                            ? 'border-[#cbdcd5] bg-emerald-50/30 text-teal-700' 
                            : 'text-slate-600 dark:text-slate-450 bg-slate-50/50 dark:bg-slate-900/30'
                        }`}>
                          {formatNumber(rowV)}
                        </td>
                      </tr>
                    );
                  })}

                  {/* Monthly Subtotal Row */}
                  <tr className={`font-black border-b border-t text-[11px] ${
                    isEmerald 
                      ? 'bg-[#e3f0ea] text-[#0f533f] border-[#cbdcd5]' 
                      : 'bg-blue-50/50 dark:bg-blue-950/20 text-blue-900 dark:text-blue-300 border-slate-205 dark:border-slate-855'
                  }`}>
                    <td className="p-3 text-left font-black pl-3 border-r border-[#cbdcd5]">
                      Subtotal - {m.label}
                    </td>
                    {nationalities.map(n => (
                      <React.Fragment key={n}>
                        <td className="p-3 font-mono font-black border-r border-[#cbdcd5]" key={`mp-${n}`}>
                          {monthNatBreakdown[n].p.toLocaleString('en-US')}
                        </td>
                        <td className="p-3 font-mono font-bold border-r border-[#cbdcd5]" key={`mv-${n}`}>
                          {monthNatBreakdown[n].v.toLocaleString('en-US')}
                        </td>
                      </React.Fragment>
                    ))}
                    <td className={`p-3 font-mono font-black border-r ${isEmerald ? 'bg-emerald-100 border-[#cbdcd5] text-[#0e4837]' : 'bg-blue-50/80 dark:bg-blue-950/30'}`}>
                      {monthP.toLocaleString('en-US')}
                    </td>
                    <td className={`p-3 font-mono font-black border-r ${isEmerald ? 'bg-emerald-100 border-[#cbdcd5] text-[#0e4837]' : 'bg-blue-50/80 dark:bg-blue-950/30'}`}>
                      {monthV.toLocaleString('en-US')}
                    </td>
                  </tr>
                </React.Fragment>
              );
            })}

            {/* Separator row for overall establishment cumulative sums */}
            <tr className={`font-extrabold select-none text-[11px] ${isEmerald ? 'bg-[#cbdcd5] text-[#0f3a2f] border-y border-[#cbdcd5]' : 'bg-slate-800 text-slate-300'}`}>
              <td colSpan={2 + nationalities.length * 2 + 2} className="py-3 px-3 text-left pl-4 uppercase tracking-wider font-extrabold">
                Cumulative Period Totals per Healthcare Establishment (إجمالي الفترات التراكمي لكل مؤسسة صحية)
              </td>
            </tr>

            {/* Sub-header specifically for Cumulative Totals section to align columns */}
            <tr className={isEmerald ? 'bg-[#dbeae3] text-[#0f3a2f] border-b border-[#cbdcd5]' : 'bg-slate-900 text-slate-300 border-b border-slate-800'}>
              <th className={`py-3.5 px-3 font-bold text-left pl-4 border-r ${isEmerald ? 'border-[#cbdcd5] text-[#0f3a2f]' : 'border-slate-800 text-slate-200 bg-slate-800'}`} colSpan={2} rowSpan={2}>
                Medical Establishment (المؤسسة الصحية)
              </th>
              {nationalities.map((nat) => (
                <th key={`cum-h1-${nat}`} className={`py-2.5 px-3 font-black border-r ${
                  isEmerald ? 'bg-[#e3f0ea] border-[#cbdcd5] text-[#0d3429]' : 'bg-slate-800 text-white border-slate-800'
                }`} colSpan={2}>
                  {NATIONALITIES_MAP[nat]?.label || nat}
                </th>
              ))}
              <th className={`py-2.5 px-3 font-black text-white border-r ${
                isEmerald ? 'bg-[#10b981] border-[#cbdcd5]' : 'bg-blue-600 border-slate-800'
              }`} colSpan={2}>
                Total (الإجمالي)
              </th>
            </tr>
            <tr className={isEmerald ? 'bg-[#ebf4f0] text-[#14473a]' : 'bg-slate-800 text-slate-350 border-b border-[#slate-700]'}>
              {nationalities.map((nat) => (
                <React.Fragment key={`cum-h2-${nat}`}>
                  <th className={`py-2 px-2 font-bold text-[10px] border-r ${isEmerald ? 'border-[#cbdcd5]' : 'border-slate-705'}`}>عدد المرضى</th>
                  <th className={`py-2 px-2 font-bold text-[10px] border-r ${isEmerald ? 'border-[#cbdcd5]' : 'border-slate-705'}`}>عدد الزيارات</th>
                </React.Fragment>
              ))}
              <th className={`py-2 px-2 font-bold text-[10px] text-white border-r ${
                isEmerald ? 'bg-[#0f9f6e]' : 'bg-blue-750'
              }`}>عدد المرضى</th>
              <th className={`py-2 px-2 font-bold text-[10px] text-white border-r ${
                isEmerald ? 'bg-[#0f9f6e]' : 'bg-blue-750'
              }`}>عدد الزيارات</th>
            </tr>

            {/* Render establishment cumulative rows */}
            {establishments.map(est => {
              const totals = estTotals[est];
              return (
                <tr key={`overall-${est}`} className={`font-bold text-[11px] transition-colors ${
                  isEmerald 
                    ? 'bg-emerald-50/20 text-[#133e31] hover:bg-emerald-100/30 border-b border-[#cbdcd5]/80' 
                    : 'bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-300 hover:bg-emerald-55 dark:hover:bg-emerald-950/40 border-b border-slate-100 dark:border-slate-800'
                }`}>
                  <td colSpan={2} className={`p-2.5 text-left pl-4 font-bold border-r ${isEmerald ? 'border-[#cbdcd5]' : ''}`}>
                    {est}
                  </td>
                  {nationalities.map(n => (
                    <React.Fragment key={`overall-nat-${est}-${n}`}>
                      <td className={`p-2.5 font-mono border-r ${isEmerald ? 'border-[#cbdcd5]' : ''}`}>
                        {totals.natBreakdown[n].p.toLocaleString('en-US')}
                      </td>
                      <td className={`p-2.5 font-mono border-r ${isEmerald ? 'border-[#cbdcd5] text-slate-500' : ''}`}>
                        {totals.natBreakdown[n].v.toLocaleString('en-US')}
                      </td>
                    </React.Fragment>
                  ))}
                  <td className={`p-2.5 font-mono font-extrabold border-r ${isEmerald ? 'border-[#cbdcd5] bg-emerald-100/50 text-[#0f533f]' : 'bg-emerald-100/50 dark:bg-[#3B6D11]/10'}`}>
                    {totals.patients.toLocaleString('en-US')}
                  </td>
                  <td className={`p-2.5 font-mono font-extrabold border-r ${isEmerald ? 'border-[#cbdcd5] bg-emerald-100/50 text-[#0f533f]' : 'bg-emerald-100/50 dark:bg-[#3B6D11]/10'}`}>
                    {totals.visits.toLocaleString('en-US')}
                  </td>
                </tr>
              );
            })}

            {/* GRAND TOTAL ROW */}
            <tr className={`font-black text-xs select-all ${isEmerald ? 'bg-[#124233] text-white border-t border-[#cbdcd5]' : 'bg-slate-900 text-white'}`}>
              <td colSpan={2} className="py-4.5 px-3 text-left pl-4 font-black border-0 uppercase tracking-widest text-[#56fca5]">
                GRAND TOTAL (الإجمالي العام)
              </td>
              {nationalities.map(n => (
                <React.Fragment key={`grand-nat-${n}`}>
                  <td className="p-3 font-mono border-0">
                    {grandNatBreakdown[n].p.toLocaleString('en-US')}
                  </td>
                  <td className="p-3 font-mono border-0 text-[#a3e2cb]">
                    {grandNatBreakdown[n].v.toLocaleString('en-US')}
                  </td>
                </React.Fragment>
              ))}
              <td className={`p-3 font-mono font-extrabold border-0 text-white ${isEmerald ? 'bg-[#0f9f6e]' : 'bg-blue-600'}`}>
                {grandP.toLocaleString('en-US')}
              </td>
              <td className={`p-3 font-mono font-extrabold border-0 text-white ${isEmerald ? 'bg-[#0b8058]' : 'bg-blue-600'}`}>
                {grandV.toLocaleString('en-US')}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
