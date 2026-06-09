/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';
import { AggregatedRow, NATIONALITIES_MAP, MONTHS_AR } from '../types';
import { TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';

interface DashboardViewProps {
  aggregatedData: AggregatedRow[];
}

export default function DashboardView({ aggregatedData }: DashboardViewProps) {
  if (aggregatedData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl bg-white dark:bg-slate-950 shadow-sm">
        <div className="text-slate-300 dark:text-slate-755 text-5xl mb-4">📊</div>
        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest max-w-sm leading-relaxed">
          لا توجد بيانات كافية لعرض الرسوم البيانية. الرجاء رفع ملف أو ملفات CSV أولاً.
        </p>
      </div>
    );
  }

  // Helper functions
  const getUnique = (field: keyof AggregatedRow): string[] => {
    return [...new Set(aggregatedData.map(r => String(r[field])))].filter(Boolean).sort();
  };

  const getMonthsAndYears = (): { key: string; label: string; year: number; month: number }[] => {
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

  const nationalities = getUnique('NATIONALITY');
  const establishments = getUnique('ESTABLISHMENT');
  const monthList = getMonthsAndYears();

  // 1. Establishments Chart Data
  const estChartData = establishments.map(est => {
    const s = sumValues({ ESTABLISHMENT: est });
    const shortName = est
      .replace(' HEALTH CENTER', '')
      .replace(' HOSPITAL', '')
      .replace('مرآز', 'مركز')
      .replace('مستشفى', 'مستشفى');
    return {
      fullName: est,
      name: shortName,
      patients: s.patients,
      visits: s.visits,
    };
  });

  // 2. Nationality Chart Data
  const natChartData = nationalities.map(nat => {
    const s = sumValues({ NATIONALITY: nat });
    const info = NATIONALITIES_MAP[nat] || { label: nat, color: '#7F77DD' };
    return {
      name: info.label,
      value: s.patients,
      visits: s.visits,
      color: info.color,
    };
  });

  // 3. Monthly Patients grouped by nationality
  const monthlyChartData = monthList.map(m => {
    const dataObj: any = { name: m.label };
    nationalities.forEach(nat => {
      const s = sumValues({ NATIONALITY: nat, Month: String(m.month), Year: String(m.year) });
      const label = NATIONALITIES_MAP[nat]?.label || nat;
      dataObj[label] = s.patients;
    });
    return dataObj;
  });

  // 4. MoM patient growth comparison data
  const growthTrends = monthList.map((m, idx) => {
    const currentP = nationalities.reduce((acc, nat) => {
      const s = sumValues({ NATIONALITY: nat, Month: String(m.month), Year: String(m.year) });
      return acc + s.patients;
    }, 0);

    let prevP = 0;
    if (idx > 0) {
      const prevM = monthList[idx - 1];
      prevP = nationalities.reduce((acc, nat) => {
        const s = sumValues({ NATIONALITY: nat, Month: String(prevM.month), Year: String(prevM.year) });
        return acc + s.patients;
      }, 0);
    }

    const diff = idx > 0 ? currentP - prevP : 0;
    const rate = prevP > 0 ? Number(((diff / prevP) * 100).toFixed(1)) : 0;

    return {
      name: m.label,
      patients: currentP,
      prevPatients: prevP,
      growthAmt: diff,
      growthRate: rate,
    };
  });

  // Latest Growth rate for KPI indicator
  const latestTrend = growthTrends.length > 1 ? growthTrends[growthTrends.length - 1] : null;

  // Custom tooltips (in Arabic, properly formatted)
  const arabicTooltipFormatter = (value: any, name: any) => {
    return [Number(value).toLocaleString('ar-SA'), name];
  };

  // Dynamic Height for establishment chart based on number of records (prevent crowding)
  const estChartHeight = Math.max(260, establishments.length * 38 + 50);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Patients & Visits by Establishment (Bar) */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-3xl p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
            <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest title-font">
              المرضى والزيارات حسب المؤسسة
            </h3>
            <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded bg-[#378ADD]" />
                مرضى
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded bg-[#1D9E75]" />
                زيارات
              </span>
            </div>
          </div>
          
          <div style={{ height: `${estChartHeight}px` }} className="w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={estChartData}
                layout="vertical"
                margin={{ top: 5, right: 10, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#80808015" horizontal={true} vertical={false} />
                <XAxis type="number" stroke="#94a3b8" fontSize={10} />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="#94a3b8"
                  fontSize={10}
                  width={140}
                  tickLine={false}
                  orientation="right"
                />
                <Tooltip
                  formatter={arabicTooltipFormatter}
                  contentStyle={{
                    direction: 'rtl',
                    textAlign: 'right',
                    borderRadius: '12px',
                    borderColor: '#f1f5f9',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="patients" fill="#378ADD" radius={[0, 4, 4, 0]} barSize={12} />
                <Bar dataKey="visits" fill="#1D9E75" radius={[0, 4, 4, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Nationality Distribution (Doughnut) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
              <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest title-font">
                توزيع الجنسيات
              </h3>
            </div>

            {/* Custom Interactive Legend */}
            <div className="flex flex-col gap-2.5 mb-5">
              {natChartData.map((item, index) => (
                <div key={index} className="flex items-center justify-between text-xs font-bold border-b border-dashed border-slate-100 dark:border-slate-800 pb-1.5 last:border-0 last:pb-0">
                  <div className="flex items-center gap-1.5">
                    <span 
                      className="w-2.5 h-2.5 rounded-full shrink-0" 
                      style={{ backgroundColor: item.color }} 
                    />
                    <span className="text-slate-700 dark:text-slate-300">{item.name}</span>
                  </div>
                  <span className="text-slate-500 font-mono" dir="ltr">
                    {item.value.toLocaleString('ar-SA')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="h-56 relative w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={natChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius="58%"
                  outerRadius="80%"
                  paddingAngle={3}
                  dataKey="value"
                >
                  {natChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={arabicTooltipFormatter}
                  contentStyle={{
                    direction: 'rtl',
                    textAlign: 'right',
                    borderRadius: '12px',
                    borderColor: '#f1f5f9',
                    fontSize: '11px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Monthly Comparison and Patient Growth Trends Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Monthly Comparison Graph (Col Span 2) */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-3xl p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-5" dir="rtl">
            <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest title-font">
              مقارنة المرضى شهرياً حسب الجنسية
            </h3>
            <div className="flex items-center gap-3 text-xs flex-wrap">
              {nationalities.map((nat, i) => {
                const info = NATIONALITIES_MAP[nat] || { label: nat, color: '#7F77DD' };
                return (
                  <span key={i} className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-bold">
                    <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: info.color }} />
                    {info.label}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyChartData}
                margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#80808015" vertical={false} />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} orientation="right" />
                <Tooltip
                  formatter={arabicTooltipFormatter}
                  contentStyle={{
                    direction: 'rtl',
                    textAlign: 'right',
                    borderRadius: '12px',
                    borderColor: '#f1f5f9',
                    fontSize: '11px',
                  }}
                />
                {nationalities.map((nat) => {
                  const info = NATIONALITIES_MAP[nat] || { label: nat, color: '#7F77DD' };
                  return (
                    <Bar
                      key={nat}
                      dataKey={info.label}
                      fill={info.color}
                      radius={[4, 4, 0, 0]}
                      barSize={16}
                    />
                  );
                })}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Dynamic Growth Trend with Month-over-Month Comparison (Col Span 1) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-3xl p-6 shadow-sm flex flex-col justify-between" dir="rtl">
          <div>
            <div className="border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
              <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest title-font">
                اتجاهات نمو عدد المرضى (MoM)
              </h3>
            </div>

            {/* If there's enough data for trend */}
            {growthTrends.length > 1 ? (
              <div className="space-y-4">
                {/* Total patients comparison of the latest month with previous */}
                {latestTrend && (
                  <div className="p-4 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <p className="text-[10px] text-slate-400 font-bold mb-1">النمو في الشهر الأخير ({latestTrend.name})</p>
                    <div className="flex items-baseline justify-between">
                      <span className="text-xl font-extrabold text-slate-800 dark:text-white">
                        {latestTrend.patients.toLocaleString('ar-SA')} مريض
                      </span>
                      <span className={`flex items-center gap-1 text-xs font-black ${
                        latestTrend.growthAmt >= 0 ? 'text-emerald-605 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-455'
                      }`}>
                        {latestTrend.growthAmt >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                        {latestTrend.growthRate >= 0 ? '+' : ''}{latestTrend.growthRate.toLocaleString('ar-SA')}%
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-2 flex items-center justify-between">
                      <span>الشهر السابق: {latestTrend.prevPatients.toLocaleString('ar-SA')} مريض</span>
                      <span>الفارق: {latestTrend.growthAmt >= 0 ? '+' : ''}{latestTrend.growthAmt.toLocaleString('ar-SA')}</span>
                    </div>
                  </div>
                )}

                {/* Growth rates breakdown across uploaded months */}
                <div className="space-y-2">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">سجل اتجاه النمو الدوري:</p>
                  <div className="max-h-28 overflow-y-auto space-y-1.5 scrollbar-thin">
                    {growthTrends.map((g, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs py-1.5 border-b border-dashed border-slate-100 dark:border-slate-800 last:border-0">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">{g.name}</span>
                        {idx === 0 ? (
                          <span className="text-[10px] text-slate-400 font-medium bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-lg">الشهر المرجعي الأول</span>
                        ) : (
                          <span className={`font-mono font-bold flex items-center gap-0.5 ${
                            g.growthAmt >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                          }`}>
                            {g.growthAmt >= 0 ? '▲' : '▼'} {Math.abs(g.growthRate).toLocaleString('ar-SA')}%
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-center py-8 px-4 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-dashed border-slate-250 dark:border-slate-800">
                <RefreshCw className="animate-spin text-blue-500 mb-2" size={24} />
                <p className="text-[11px] font-bold text-slate-600 dark:text-slate-350">انتظار المزيد من البيانات...</p>
                <p className="text-[9px] text-slate-400 mt-1 max-w-xs leading-relaxed font-semibold">
                  ارفع بيانات تحتوي على شهرين متتاليين على الأقل لتفعيل مقارنة اتجاهات النمو تلقائيًا.
                </p>
              </div>
            )}
          </div>

          {/* Sparkline comparing MoM values using line charts */}
          <div className="h-20 w-full mt-4 bg-slate-50/50 dark:bg-slate-850/30 rounded-xl p-1 border border-slate-100/50 dark:border-slate-800">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={growthTrends} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#80808010" vertical={false} />
                <Tooltip
                  formatter={(val: any) => [Number(val).toLocaleString('ar-SA'), 'إجمالي المرضى']}
                  contentStyle={{
                    direction: 'rtl',
                    textAlign: 'right',
                    fontSize: '10px',
                    borderRadius: '8px',
                    padding: '4px 8px',
                    backgroundColor: '#1E293B',
                    color: '#FFF',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="patients"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 3, strokeWidth: 1, fill: '#3b82f6' }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
}
