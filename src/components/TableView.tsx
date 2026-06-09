/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AggregatedRow, NATIONALITIES_MAP, MONTHS_AR } from '../types';

interface TableViewProps {
  aggregatedData: AggregatedRow[];
}

export default function TableView({ aggregatedData }: TableViewProps) {
  if (aggregatedData.length === 0) {
    return (
      <div className="text-center py-20 text-slate-450 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-3xl shadow-sm">
        <p className="text-xs font-bold uppercase tracking-widest text-[#2f4f4f]">ارفع ملف CSV لعرض الجدول التفصيلي</p>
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
          label: `${MONTHS_AR[mo] || mo} ${yr}`,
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
    return n === 0 ? '—' : n.toLocaleString('ar-SA');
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
    <div className="bg-white dark:bg-slate-900 border border-slate-105 dark:border-slate-850 rounded-3xl p-6 shadow-sm">
      <div className="mb-4 text-right flex items-center justify-between flex-wrap gap-4" dir="rtl">
        <div>
          <h3 className="text-sm font-extrabold text-slate-800 dark:text-white tracking-tight mb-1">
            الجدول التفصيلي الدوري والمجموع التراكمي للمؤسسات
          </h3>
          <p className="text-[10px] text-slate-400">
            تم احتساب متوسط المرضى شهرياً للمؤسسة بقيمة <span className="font-mono text-blue-600 dark:text-blue-400 font-extrabold">{Math.round(averagePatientsPerRow).toLocaleString('ar-SA')}</span> مريض. المؤسسات المعلمة بنجمة تزيد عن هذا المتوسط.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-block w-3 h-3 rounded bg-amber-500/10 border border-amber-350 animate-pulse" />
          <span className="text-[10px] font-bold text-slate-500">نشاط مرتفع (فوق المتوسط الجاري)</span>
        </div>
      </div>

      <div className="overflow-x-auto w-full border border-slate-100 dark:border-slate-800 rounded-2xl scrollbar-thin">
        <table className="w-full text-xs text-center border-collapse">
          {/* Main Top Header */}
          <thead>
            <tr className="bg-slate-900 text-slate-300">
              <th className="py-3 px-3 border-r border-slate-800 font-semibold" rowSpan={2}>الشهر</th>
              <th className="py-3 px-3 border-r border-slate-800 font-semibold text-right pr-4" rowSpan={2}>المؤسسة الصحية</th>
              {nationalities.map((nat) => (
                <th key={nat} className="py-2.5 px-3 border-r border-slate-800 font-bold bg-slate-800 text-white" colSpan={2}>
                  {NATIONALITIES_MAP[nat]?.label || nat}
                </th>
              ))}
              <th className="py-2.5 px-3 border-r border-slate-800 font-bold bg-blue-600 text-white" colSpan={2}>
                الإجمالي
              </th>
            </tr>
            <tr className="bg-slate-800 text-slate-350">
              {nationalities.map((nat) => (
                <React.Fragment key={nat}>
                  <th className="py-2 px-2 border-r border-slate-700 font-normal text-[10px]">مرضى</th>
                  <th className="py-2 px-2 border-r border-slate-700 font-normal text-[10px]">زيارات</th>
                </React.Fragment>
              ))}
              <th className="py-2 px-2 border-r border-slate-700 font-bold text-[10px] bg-blue-700 text-white">مرضى</th>
              <th className="py-2 px-2 border-r border-slate-700 font-bold text-[10px] bg-blue-700 text-white">زيارات</th>
            </tr>
          </thead>

          {/* Table Body Content */}
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {monthList.map((m) => {
              const moStr = String(m.month);
              const yrStr = String(m.year);

              // Calculated month subtotals
              let monthP = 0;
              let monthV = 0;
              const monthNatBreakdown: Record<string, { p: number; v: number }> = {};
              nationalities.forEach(n => {
                monthNatBreakdown[n] = { p: 0, v: 0 };
              });

              return (
                <React.Fragment key={m.key}>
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
                        className={`hover:bg-slate-50/80 dark:hover:bg-slate-900/40 text-[11px] transition-all duration-150 ${
                          isHighVolume 
                            ? 'bg-amber-500/5 dark:bg-amber-400/5 border-r-2 border-r-amber-500' 
                            : ''
                        }`}
                      >
                        {/* Span Month Name over all establishments + month sum row */}
                        {ei === 0 && (
                          <td
                             className="bg-slate-105/60 dark:bg-slate-800/40 text-blue-600 dark:text-blue-400 font-bold text-center border-l font-sans p-2.5 select-none border-b border-t border-slate-200"
                             rowSpan={establishments.length + 1}
                             style={{ verticalAlign: 'middle' }}
                          >
                            {m.label}
                          </td>
                        )}
                        <td className="p-2 border-r text-right font-semibold text-slate-800 dark:text-slate-350 pr-3 select-all">
                          <div className="flex items-center justify-between gap-2">
                            <span>{est}</span>
                            {isHighVolume && (
                              <span 
                                className="px-2 py-0.5 text-[8.5px] font-extrabold text-amber-700 bg-amber-100 dark:text-amber-350 dark:bg-amber-950/40 rounded-lg tracking-tighter shrink-0 border border-amber-205 dark:border-amber-800"
                                title={`نشاط فوق المتوقع (${rowP.toLocaleString('ar-SA')} مريض)`}
                              >
                                ★ نشط جدًا
                              </span>
                            )}
                          </div>
                        </td>
                        {rowNats.map((val, idx) => (
                          <React.Fragment key={idx}>
                            <td className="p-2 border-r font-mono text-slate-600 dark:text-slate-350">
                              {formatNumber(val.patients)}
                            </td>
                            <td className="p-2 border-r font-mono text-slate-500 dark:text-slate-400">
                              {formatNumber(val.visits)}
                            </td>
                          </React.Fragment>
                        ))}
                        <td className="p-2 border-r font-bold font-mono text-slate-850 dark:text-white bg-slate-50/50 dark:bg-slate-900/30">
                          {formatNumber(rowP)}
                        </td>
                        <td className="p-2 border-r font-bold font-mono text-slate-600 dark:text-slate-450 bg-slate-50/50 dark:bg-slate-900/30">
                          {formatNumber(rowV)}
                        </td>
                      </tr>
                    );
                  })}

                  {/* Monthly Subtotal Row */}
                  <tr className="bg-blue-50/50 dark:bg-blue-950/20 font-bold border-b-2 border-slate-200 dark:border-slate-855 text-[11px] text-blue-900 dark:text-blue-300">
                    <td className="p-2.5 text-right font-bold pr-3">
                      مجموع {m.label}
                    </td>
                    {nationalities.map(n => (
                      <React.Fragment key={n}>
                        <td className="p-2.5 font-mono" key={`mp-${n}`}>
                          {monthNatBreakdown[n].p.toLocaleString('ar-SA')}
                        </td>
                        <td className="p-2.5 font-mono" key={`mv-${n}`}>
                          {monthNatBreakdown[n].v.toLocaleString('ar-SA')}
                        </td>
                      </React.Fragment>
                    ))}
                    <td className="p-2.5 font-mono font-extrabold bg-blue-50/80 dark:bg-blue-950/30">
                      {monthP.toLocaleString('ar-SA')}
                    </td>
                    <td className="p-2.5 font-mono font-extrabold bg-blue-50/80 dark:bg-blue-950/30">
                      {monthV.toLocaleString('ar-SA')}
                    </td>
                  </tr>
                </React.Fragment>
              );
            })}

            {/* Separator row for overall establishment cumulative sums */}
            <tr className="bg-slate-800 text-slate-300 font-bold select-none text-[11px]">
              <td colSpan={2 + nationalities.length * 2 + 2} className="py-2.5 px-3 text-right">
                إجمالي كل مؤسسة عبر جميع الأشهر
              </td>
            </tr>

            {/* Render establishment cumulative rows */}
            {establishments.map(est => {
              const totals = estTotals[est];
              return (
                <tr key={`overall-${est}`} className="bg-emerald-50/50 dark:bg-emerald-950/20 font-bold text-[11px] text-emerald-900 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors">
                  <td colSpan={2} className="p-2 text-right pr-3 font-bold border-r">
                    {est}
                  </td>
                  {nationalities.map(n => (
                    <React.Fragment key={`overall-nat-${est}-${n}`}>
                      <td className="p-2 font-mono border-r">
                        {totals.natBreakdown[n].p.toLocaleString('ar-SA')}
                      </td>
                      <td className="p-2 font-mono border-r">
                        {totals.natBreakdown[n].v.toLocaleString('ar-SA')}
                      </td>
                    </React.Fragment>
                  ))}
                  <td className="p-2 font-mono font-extrabold border-r bg-emerald-100/50 dark:bg-[#3B6D11]/10">
                    {totals.patients.toLocaleString('ar-SA')}
                  </td>
                  <td className="p-2 font-mono font-extrabold border-r bg-emerald-100/50 dark:bg-[#3B6D11]/10">
                    {totals.visits.toLocaleString('ar-SA')}
                  </td>
                </tr>
              );
            })}

            {/* GRAND TOTAL ROW */}
            <tr className="bg-slate-900 text-white font-extrabold text-xs select-all">
              <td colSpan={2} className="py-3.5 px-3 text-right pr-4 font-extrabold border-0">
                المجموع الكلي
              </td>
              {nationalities.map(n => (
                <React.Fragment key={`grand-nat-${n}`}>
                  <td className="p-2 font-mono border-0">
                    {grandNatBreakdown[n].p.toLocaleString('ar-SA')}
                  </td>
                  <td className="p-2 font-mono border-0">
                    {grandNatBreakdown[n].v.toLocaleString('ar-SA')}
                  </td>
                </React.Fragment>
              ))}
              <td className="p-2 font-mono font-extrabold border-0 bg-blue-600">
                {grandP.toLocaleString('ar-SA')}
              </td>
              <td className="p-2 font-mono font-extrabold border-0 bg-blue-600">
                {grandV.toLocaleString('ar-SA')}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
