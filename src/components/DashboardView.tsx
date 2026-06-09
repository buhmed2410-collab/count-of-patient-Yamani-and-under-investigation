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
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';
import { AggregatedRow, NATIONALITIES_MAP, MONTHS_EN } from '../types';
import { TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';

interface DashboardViewProps {
  aggregatedData: AggregatedRow[];
  themePreset?: 'classic' | 'emerald-aurora';
}

export default function DashboardView({ aggregatedData, themePreset }: DashboardViewProps) {
  const isEmerald = themePreset === 'emerald-aurora';

  if (aggregatedData.length === 0) {
    return (
      <div className={`flex flex-col items-center justify-center p-20 text-center border-2 border-dashed rounded-3xl shadow-sm ${
        isEmerald 
          ? 'bg-[#f4f8f6] border-emerald-500/20 text-[#18392f]' 
          : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800'
      }`}>
        <div className="text-5xl mb-4">📊</div>
        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest max-w-sm leading-relaxed">
          Insufficient dataset loaded to render health charts. Please upload a structured medical CSV file first.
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

  const nationalities = getUnique('NATIONALITY');
  const establishments = getUnique('ESTABLISHMENT');
  const monthList = getMonthsAndYears();

  // Color Mapping depending on preset
  const pColor = isEmerald ? '#10B981' : '#378ADD'; // Patients
  const vColor = isEmerald ? '#14B8A6' : '#1D9E75'; // Visits

  // 1. Establishments Chart Data
  const estChartData = establishments.map(est => {
    const s = sumValues({ ESTABLISHMENT: est });
    const shortName = est
      .replace(' HEALTH CENTER', '')
      .replace(' HOSPITAL', '')
      .replace('مرآز', 'HC')
      .replace('مركز', 'HC')
      .replace('مستشفى', 'Hospital');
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
    
    // Emerald variations override for visual consistency
    let customColor = info.color;
    if (isEmerald) {
      if (nat.toLowerCase().includes('oman')) {
        customColor = '#059669';
      } else {
        customColor = '#34D399';
      }
    }

    return {
      name: info.label,
      value: s.patients,
      visits: s.visits,
      color: customColor,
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

  // Calculate MoM growth for the last two available months (both patients and visits)
  const hasMultipleMonths = monthList.length >= 2;
  let mPrev = null;
  let mCurr = null;
  let prevPatientsSum = 0;
  let currPatientsSum = 0;
  let patientsDiffSum = 0;
  let patientsGrowthPct = 0;

  let prevVisitsSum = 0;
  let currVisitsSum = 0;
  let visitsDiffSum = 0;
  let visitsGrowthPct = 0;

  if (hasMultipleMonths) {
    mPrev = monthList[monthList.length - 2];
    mCurr = monthList[monthList.length - 1];

    prevPatientsSum = nationalities.reduce((acc, nat) => {
      const s = sumValues({ NATIONALITY: nat, Month: String(mPrev!.month), Year: String(mPrev!.year) });
      return acc + s.patients;
    }, 0);

    currPatientsSum = nationalities.reduce((acc, nat) => {
      const s = sumValues({ NATIONALITY: nat, Month: String(mCurr!.month), Year: String(mCurr!.year) });
      return acc + s.patients;
    }, 0);

    patientsDiffSum = currPatientsSum - prevPatientsSum;
    patientsGrowthPct = prevPatientsSum > 0 ? Number(((patientsDiffSum / prevPatientsSum) * 100).toFixed(1)) : 0;

    prevVisitsSum = nationalities.reduce((acc, nat) => {
      const s = sumValues({ NATIONALITY: nat, Month: String(mPrev!.month), Year: String(mPrev!.year) });
      return acc + s.visits;
    }, 0);

    currVisitsSum = nationalities.reduce((acc, nat) => {
      const s = sumValues({ NATIONALITY: nat, Month: String(mCurr!.month), Year: String(mCurr!.year) });
      return acc + s.visits;
    }, 0);

    visitsDiffSum = currVisitsSum - prevVisitsSum;
    visitsGrowthPct = prevVisitsSum > 0 ? Number(((visitsDiffSum / prevVisitsSum) * 100).toFixed(1)) : 0;
  }

  // English Tooltips
  const englishTooltipFormatter = (value: any, name: any) => {
    return [Number(value).toLocaleString('en-US'), name];
  };

  // Dynamic Height for establishment chart based on number of records (prevent crowding) - significantly larger, taller and clearer
  const estChartHeight = Math.max(520, establishments.length * 64 + 110);

  return (
    <div className="space-y-6">
      {/* Month-over-Month Growth Indicator Section */}
      <div className={`border rounded-3xl p-6 shadow-sm transition-all duration-300 ${
        isEmerald 
          ? 'bg-white border-[#cbdcd5] text-[#1c4b3d] shadow-[0_4px_22px_0_rgba(16,185,129,0.03)]' 
          : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-850'
      }`}>
        <div className={`flex flex-col md:flex-row md:items-center justify-between border-b pb-4 mb-5 ${
          isEmerald ? 'border-emerald-500/10' : 'border-slate-100 dark:border-slate-800'
        }`}>
          <div>
            <h3 className={`text-sm font-black uppercase tracking-widest title-font ${
              isEmerald ? 'text-[#0f533f]' : 'text-slate-400 dark:text-slate-500'
            }`}>
              Month-over-Month Growth Analysis (تحليل النمو شهراً لآخر)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {hasMultipleMonths 
                ? `Comparing metric performance from ${mPrev?.label} to ${mCurr?.label} (Latest two periods)`
                : 'Awaiting datasets with multiple monthly periods to compute chronological growth index.'}
            </p>
          </div>
          {hasMultipleMonths && (
            <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider md:mt-0 mt-2 self-start ${
              isEmerald ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-350'
            }`}>
              Latest Available Period: {mCurr?.label}
            </span>
          )}
        </div>

        {hasMultipleMonths ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Patients Growth Card */}
            <div className={`p-5 rounded-2xl border transition-all duration-205 hover:shadow-md ${
              isEmerald 
                ? 'bg-[#f4fbfc] border-emerald-500/15'
                : 'bg-slate-50 dark:bg-slate-850 border-slate-100 dark:border-slate-805'
            }`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-black text-slate-400 uppercase tracking-wider">Total Patients (إجمالي المرضى)</span>
                <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black ${
                  patientsDiffSum >= 0 
                    ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400' 
                    : 'bg-rose-100 dark:bg-rose-950/40 text-rose-500 dark:text-rose-400'
                }`}>
                  {patientsDiffSum >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                  {patientsGrowthPct >= 0 ? '+' : ''}{patientsGrowthPct.toLocaleString('en-US')}%
                </span>
              </div>
              
              <div className="space-y-1">
                <p className={`text-2xl font-black ${isEmerald ? 'text-[#0f533f]' : 'text-slate-800 dark:text-white'}`}>
                  {currPatientsSum.toLocaleString('en-US')}
                </p>
                <p className="text-xs text-slate-500 font-semibold">
                  Patients registered in {mCurr?.label}
                </p>
              </div>

              <div className={`mt-4 pt-4 border-t flex justify-between text-xs font-bold ${
                isEmerald ? 'border-emerald-500/10' : 'border-slate-150 dark:border-slate-800'
              }`}>
                <div className="text-slate-400">
                  Previous ({mPrev?.label}): <span className="font-mono text-slate-600 dark:text-slate-300 font-extrabold">{prevPatientsSum.toLocaleString('en-US')}</span>
                </div>
                <div className={patientsDiffSum >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}>
                  Net Shift: <span className="font-mono font-extrabold">{patientsDiffSum >= 0 ? '+' : ''}{patientsDiffSum.toLocaleString('en-US')}</span>
                </div>
              </div>
            </div>

            {/* Visits Growth Card */}
            <div className={`p-5 rounded-2xl border transition-all duration-205 hover:shadow-md ${
              isEmerald 
                ? 'bg-[#f4fbfc] border-emerald-500/15'
                : 'bg-slate-50 dark:bg-slate-850 border-slate-100 dark:border-slate-805'
            }`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-black text-slate-400 uppercase tracking-wider">Total Visits (إجمالي الزيارات)</span>
                <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black ${
                  visitsDiffSum >= 0 
                    ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400' 
                    : 'bg-rose-100 dark:bg-rose-950/40 text-rose-500 dark:text-rose-400'
                }`}>
                  {visitsDiffSum >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                  {visitsGrowthPct >= 0 ? '+' : ''}{visitsGrowthPct.toLocaleString('en-US')}%
                </span>
              </div>

              <div className="space-y-1">
                <p className={`text-2xl font-black ${isEmerald ? 'text-[#0f533f]' : 'text-slate-800 dark:text-white'}`}>
                  {currVisitsSum.toLocaleString('en-US')}
                </p>
                <p className="text-xs text-slate-500 font-semibold">
                  Visits logged in {mCurr?.label}
                </p>
              </div>

              <div className={`mt-4 pt-4 border-t flex justify-between text-xs font-bold ${
                isEmerald ? 'border-emerald-500/10' : 'border-slate-150 dark:border-slate-800'
              }`}>
                <div className="text-slate-400">
                  Previous ({mPrev?.label}): <span className="font-mono text-slate-600 dark:text-slate-300 font-extrabold">{prevVisitsSum.toLocaleString('en-US')}</span>
                </div>
                <div className={visitsDiffSum >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}>
                  Net Shift: <span className="font-mono font-extrabold">{visitsDiffSum >= 0 ? '+' : ''}{visitsDiffSum.toLocaleString('en-US')}</span>
                </div>
              </div>
            </div>

          </div>
        ) : (
          <div className={`flex flex-col items-center justify-center p-8 rounded-2xl border border-dashed ${
            isEmerald 
              ? 'bg-emerald-500/5 border-emerald-500/10' 
              : 'bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800'
          }`}>
            <RefreshCw className={`animate-spin mb-2 ${isEmerald ? 'text-emerald-600' : 'text-blue-500'}`} size={24} />
            <p className="text-xs font-black text-slate-600 dark:text-slate-400">Chronological Growth Performance Pending</p>
            <p className="text-[10px] text-slate-500 max-w-md mt-1 leading-relaxed text-center font-semibold">
              Please upload a dataset with at least 2 consecutive monthly reporting periods to unlock historical Month-over-Month performance shifts.
            </p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Patients & Visits by Establishment (Bar) - Enlarged to lg:col-span-2 for double the width! */}
        <div className={`border rounded-3xl p-6 shadow-sm transition-all duration-300 lg:col-span-2 ${
          isEmerald ? 'bg-white border-[#cbdcd5] text-[#1c4b3d] shadow-[0_4px_22px_0_rgba(16,185,129,0.03)]' : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-850'
        }`}>
          <div className={`flex items-center justify-between border-b pb-4 mb-5 ${
            isEmerald ? 'border-emerald-500/10' : 'border-slate-100 dark:border-slate-800'
          }`}>
            <h3 className={`text-sm font-black uppercase tracking-widest title-font ${
              isEmerald ? 'text-[#0f533f]' : 'text-slate-400 dark:text-slate-500'
            }`}>
              عدد المرضى والزيارات حسب المؤسسة
            </h3>
            <div className="flex items-center gap-3 text-xs font-bold text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded" style={{ backgroundColor: pColor }} />
                Patients (المرضى)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded" style={{ backgroundColor: vColor }} />
                Visits (الزيارات)
              </span>
            </div>
          </div>
          
          <div style={{ height: `${estChartHeight}px` }} className="w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={estChartData}
                layout="vertical"
                margin={{ top: 15, right: 30, left: 25, bottom: 15 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={isEmerald ? '#10b98115' : '#80808015'} horizontal={true} vertical={true} />
                <XAxis type="number" stroke="#475569" fontSize={12} fontWeight="bold" />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="#475569"
                  fontSize={12}
                  fontWeight="bold"
                  width={230}
                  tickLine={false}
                  tick={{ dx: -10, textAnchor: 'end' }}
                />
                <Tooltip
                  formatter={englishTooltipFormatter}
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: isEmerald ? '#10b98135' : '#f1f5f9',
                    backgroundColor: isEmerald ? '#f0f7f4' : '#ffffff',
                    color: '#0f3a2f',
                    fontSize: '12.5px',
                    fontWeight: 'bold',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                  }}
                />
                <Bar dataKey="patients" fill={pColor} radius={[0, 4, 4, 0]} barSize={22} />
                <Bar dataKey="visits" fill={vColor} radius={[0, 4, 4, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Nationality Distribution (Doughnut) */}
        <div className={`border rounded-3xl p-6 shadow-sm flex flex-col justify-between transition-all duration-300 ${
          isEmerald ? 'bg-white border-[#cbdcd5] text-[#1c4b3d] shadow-[0_4px_22px_0_rgba(16,185,129,0.03)]' : 'bg-white dark:bg-slate-900 border-slate-105 dark:border-slate-855'
        }`}>
          <div>
            <div className={`border-b pb-4 mb-5 ${
              isEmerald ? 'border-emerald-500/10' : 'border-slate-105 dark:border-slate-800'
            }`}>
              <h3 className={`text-xs font-black uppercase tracking-widest title-font ${
                isEmerald ? 'text-[#0f533f]' : 'text-slate-400 dark:text-slate-500'
              }`}>
                Outpatient Demographics (توزيع جنيسات المرضى)
              </h3>
            </div>

            {/* Custom Interactive Legend */}
            <div className="flex flex-col gap-3 mb-5">
              {natChartData.map((item, index) => (
                <div key={index} className={`flex items-center justify-between text-xs font-bold border-b border-dashed pb-2 last:border-0 last:pb-0 ${
                  isEmerald ? 'border-emerald-600/10' : 'border-slate-105 dark:border-slate-800'
                }`}>
                  <div className="flex items-center gap-2">
                    <span 
                      className="w-3 h-3 rounded-full shrink-0" 
                      style={{ backgroundColor: item.color }} 
                    />
                    <span className={isEmerald ? 'text-slate-705 font-bold' : 'text-slate-700 dark:text-slate-300'}>{item.name}</span>
                  </div>
                  <span className="text-slate-500 font-bold font-mono" dir="ltr">
                    {item.value.toLocaleString('en-US')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Enlarged Pie chart height from h-56 to h-[320px] */}
          <div className="h-[320px] relative w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={natChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius="60%"
                  outerRadius="85%"
                  paddingAngle={4}
                  dataKey="value"
                >
                  {natChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={englishTooltipFormatter}
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: isEmerald ? '#10b98135' : '#f1f5f9',
                    backgroundColor: isEmerald ? '#f0f7f4' : '#ffffff',
                    color: '#0f3a2f',
                    fontSize: '12px',
                    fontWeight: 'bold',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Monthly Comparison and Patient Growth Trends Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Monthly Comparison Graph (Col Span 2) - Enlarged height */}
        <div className={`border rounded-3xl p-6 shadow-sm transition-all duration-300 lg:col-span-2 ${
          isEmerald ? 'bg-white border-[#cbdcd5] text-[#1c4b3d] shadow-[0_4px_22px_0_rgba(16,185,129,0.03)]' : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-855'
        }`}>
          <div className={`flex items-center justify-between border-b pb-4 mb-5 ${
            isEmerald ? 'border-emerald-500/10' : 'border-slate-100 dark:border-slate-800'
          }`}>
            <h3 className={`text-xs font-black uppercase tracking-widest title-font ${
              isEmerald ? 'text-[#0f533f]' : 'text-slate-400 dark:text-slate-500'
            }`}>
              عدد المرضى شهرياً حسب الجنسية
            </h3>
            <div className="flex items-center gap-3 text-xs flex-wrap">
              {nationalities.map((nat, i) => {
                const info = NATIONALITIES_MAP[nat] || { label: nat, color: '#7F77DD' };
                // Dynamic colors for legend
                let customColor = info.color;
                if (isEmerald) {
                  customColor = nat.toLowerCase().includes('oman') ? '#059669' : '#34D399';
                }
                return (
                  <span key={i} className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400 font-bold">
                    <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: customColor }} />
                    {info.label}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Height expanded from h-64 to h-[340px] and font size to 12px */}
          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyChartData}
                margin={{ top: 15, right: 15, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={isEmerald ? '#10b98115' : '#80808015'} vertical={false} />
                <XAxis dataKey="name" stroke="#475569" fontSize={12} tickLine={false} fontWeight="bold" />
                <YAxis stroke="#475569" fontSize={12} tickLine={false} fontWeight="bold" />
                <Tooltip
                  formatter={englishTooltipFormatter}
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: isEmerald ? '#10b98135' : '#f1f5f9',
                    backgroundColor: isEmerald ? '#f0f7f4' : '#ffffff',
                    color: '#0f3a2f',
                    fontSize: '12px',
                    fontWeight: 'bold',
                  }}
                />
                {nationalities.map((nat) => {
                  const info = NATIONALITIES_MAP[nat] || { label: nat, color: '#7F77DD' };
                  let customColor = info.color;
                  if (isEmerald) {
                    customColor = nat.toLowerCase().includes('oman') ? '#059669' : '#34D399';
                  }
                  return (
                    <Bar
                      key={nat}
                      dataKey={info.label}
                      fill={customColor}
                      radius={[4, 4, 0, 0]}
                      barSize={20}
                    />
                  );
                })}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Dynamic Growth Trend with Month-over-Month Comparison (Col Span 1) */}
        <div className={`border rounded-3xl p-6 shadow-sm flex flex-col justify-between transition-all duration-300 ${
          isEmerald ? 'bg-white border-[#cbdcd5] text-[#1c4b3d] shadow-[0_4px_22px_0_rgba(16,185,129,0.03)]' : 'bg-white dark:bg-slate-900 border-slate-105 dark:border-slate-855'
        }`}>
          <div>
            <div className={`border-b pb-4 mb-4 ${
              isEmerald ? 'border-[#cbdcd5]/80' : 'border-slate-100 dark:border-slate-800'
            }`}>
              <h3 className={`text-xs font-black uppercase tracking-widest title-font ${
                isEmerald ? 'text-[#0f533f]' : 'text-slate-400 dark:text-slate-500'
              }`}>
                MoM Patient Volume Growth (معدل نمو المرضى)
              </h3>
            </div>

            {/* If there's enough data for trend */}
            {growthTrends.length > 1 ? (
              <div className="space-y-4">
                {/* Total patients comparison of the latest month with previous */}
                {latestTrend && (
                  <div className={`p-4 rounded-2xl border ${
                    isEmerald 
                      ? 'bg-[#f0f7f4] border-emerald-500/15' 
                      : 'bg-slate-50 dark:bg-slate-850 border-slate-100 dark:border-slate-800'
                  }`}>
                    <p className="text-[10px] text-slate-500 font-bold mb-1">Growth in Latest Period ({latestTrend.name})</p>
                    <div className="flex items-baseline justify-between">
                      <span className={`text-xl font-black ${isEmerald ? 'text-emerald-700' : 'text-slate-800 dark:text-white'}`}>
                        {latestTrend.patients.toLocaleString('en-US')} Patients
                      </span>
                      <span className={`flex items-center gap-1 text-xs font-black ${
                        latestTrend.growthAmt >= 0 ? 'text-emerald-600' : 'text-rose-500'
                      }`}>
                        {latestTrend.growthAmt >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                        {latestTrend.growthRate >= 0 ? '+' : ''}{latestTrend.growthRate.toLocaleString('en-US')}%
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-2 flex items-center justify-between font-bold">
                      <span>Prev. Period: {latestTrend.prevPatients.toLocaleString('en-US')}</span>
                      <span>Variance: {latestTrend.growthAmt >= 0 ? '+' : ''}{latestTrend.growthAmt.toLocaleString('en-US')}</span>
                    </div>
                  </div>
                )}

                {/* Growth rates breakdown across uploaded months */}
                <div className="space-y-2">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Log Statistics history:</p>
                  <div className="max-h-28 overflow-y-auto space-y-1.5 scrollbar-thin">
                    {growthTrends.map((g, idx) => (
                      <div key={idx} className={`flex items-center justify-between text-xs py-1.5 border-b border-dashed ${
                        isEmerald ? 'border-emerald-600/10' : 'border-slate-150 dark:border-slate-800'
                      } last:border-0`}>
                        <span className="font-bold text-slate-600">{g.name}</span>
                        {idx === 0 ? (
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${
                            isEmerald ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                          }`}>Baseline Period</span>
                        ) : (
                          <span className={`font-mono font-bold flex items-center gap-0.5 ${
                            g.growthAmt >= 0 ? 'text-emerald-600' : 'text-rose-500'
                          }`}>
                            {g.growthAmt >= 0 ? '▲' : '▼'} {Math.abs(g.growthRate).toLocaleString('en-US')}%
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className={`flex flex-col items-center justify-center text-center py-8 px-4 rounded-2xl border border-dashed ${
                isEmerald 
                  ? 'bg-emerald-500/5 border-emerald-500/20' 
                  : 'bg-slate-50 dark:bg-slate-850 border-slate-250 dark:border-slate-800'
              }`}>
                <RefreshCw className={`animate-spin mb-2 ${isEmerald ? 'text-emerald-600' : 'text-blue-500'}`} size={24} />
                <p className="text-[11px] font-bold text-slate-600">Awaiting Multi-Period Data...</p>
                <p className="text-[9px] text-slate-500 mt-1 max-w-xs leading-relaxed font-semibold">
                  Upload datasets containing at least 2 consecutive monthly periods to automatically unlock Month-over-Month diagnostics.
                </p>
              </div>
            )}
          </div>

          {/* Sparkline enlarged from h-20 to h-32 */}
          <div className={`h-32 w-full mt-4 rounded-xl p-2 border ${
            isEmerald 
              ? 'bg-[#f4fcf8] border-[#cbdcd5]' 
              : 'bg-slate-50/50 dark:bg-slate-850/30 border-slate-101/50 dark:border-slate-800'
          }`}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={growthTrends} margin={{ top: 8, right: 15, left: 15, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isEmerald ? '#10b98115' : '#80808010'} vertical={false} />
                <Tooltip
                  formatter={(val: any) => [Number(val).toLocaleString('en-US'), 'Total Patients']}
                  contentStyle={{
                    fontSize: '11px',
                    borderRadius: '8px',
                    padding: '6px 10px',
                    backgroundColor: '#1E293B',
                    color: '#FFF',
                  }}
                />
                <XAxis dataKey="name" fontSize={9} tickLine={false} stroke="#475569" />
                <Line
                  type="monotone"
                  dataKey="patients"
                  stroke={isEmerald ? '#059669' : '#3cb2f6'}
                  strokeWidth={3}
                  dot={{ r: 4.5, strokeWidth: 1.5, fill: isEmerald ? '#059669' : '#3cb2f6' }}
                  activeDot={{ r: 7 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
}
