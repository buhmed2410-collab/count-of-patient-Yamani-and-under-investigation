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
  Legend,
  CartesianGrid,
} from 'recharts';
import { AggregatedRow, NATIONALITIES_MAP } from '../types';

interface ChartsViewProps {
  aggregatedData: AggregatedRow[];
  themePreset?: 'classic' | 'emerald-aurora';
}

export default function ChartsView({ aggregatedData, themePreset }: ChartsViewProps) {
  const isEmerald = themePreset === 'emerald-aurora';

  if (aggregatedData.length === 0) {
    return (
      <div className={`text-center py-20 border-2 border-dashed rounded-3xl shadow-sm ${
        isEmerald 
          ? 'bg-[#06120E] border-emerald-500/10 text-emerald-500/50' 
          : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-850 text-slate-400'
      }`}>
        <p className="text-xs font-bold uppercase tracking-widest">Please upload a structured medical CSV file to load detailed graphs</p>
      </div>
    );
  }

  const getUnique = (field: keyof AggregatedRow): string[] => {
    return [...new Set(aggregatedData.map(r => String(r[field])))].filter(Boolean).sort();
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

  // Convert to specific charting layout structured by Establishment
  const detailedChartData = establishments.map(est => {
    const shortName = est
      .replace(' HEALTH CENTER', '')
      .replace(' HOSPITAL', '')
      .replace('مرآز', 'HC')
      .replace('مركز', 'HC')
      .replace('مستشفى', 'Hospital');

    const result: any = {
      fullName: est,
      name: shortName,
    };

    nationalities.forEach(nat => {
      const s = sumValues({ ESTABLISHMENT: est, NATIONALITY: nat });
      const label = NATIONALITIES_MAP[nat]?.label || nat;
      result[`${label}_patients`] = s.patients;
      result[`${label}_visits`] = s.visits;
    });

    return result;
  });

  const englishTooltipFormatter = (value: any, name: any) => {
    const cleanName = name.replace('_patients', '').replace('_visits', '');
    return [Number(value).toLocaleString('en-US'), cleanName];
  };

  // Dynamic Height based on number of establishments - increased to make fonts and lines clear and legible
  const chartHeight = Math.max(450, establishments.length * 68 + 100);

  return (
    <div className="space-y-6">
      {/* 1. Detailed Patients Chart */}
      <div className={`border rounded-3xl p-6 shadow-sm transition-all duration-300 ${
        isEmerald ? 'bg-white border-[#cbdcd5] text-[#1c4b3d] shadow-[0_4px_22px_0_rgba(16,185,129,0.03)]' : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-850'
      }`}>
        <div className={`border-b pb-4 mb-5 ${
          isEmerald ? 'border-emerald-500/10' : 'border-slate-100 dark:border-slate-805'
        }`}>
          <h3 className={`text-xs font-black uppercase tracking-widest title-font ${
            isEmerald ? 'text-[#0f533f]' : 'text-slate-400 dark:text-slate-500'
          }`}>
            Patients per Facility — Grouped by Nationality (المرضى لكل مؤسسة صحية — حسب الجنسية)
          </h3>
        </div>

        <div style={{ height: `${chartHeight}px` }} className="w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={detailedChartData}
              layout="vertical"
              margin={{ top: 15, right: 30, left: 25, bottom: 10 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={isEmerald ? '#10b98118' : '#80808018'} horizontal={true} vertical={true} />
              <XAxis type="number" stroke="#334155" fontSize={12} fontWeight="bold" />
              <YAxis
                type="category"
                dataKey="name"
                stroke="#334155"
                fontSize={12}
                fontWeight="bold"
                width={180}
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
                  fontSize: '12px',
                  fontWeight: 'bold',
                }}
              />
              <Legend
                verticalAlign="top"
                height={40}
                wrapperStyle={{ fontSize: '12px', fontWeight: 'bold' }}
              />
              {nationalities.map(nat => {
                const info = NATIONALITIES_MAP[nat] || { label: nat, color: '#7F77DD' };
                // Override colors for Emerald mode
                let customColor = info.color;
                if (isEmerald) {
                  customColor = nat.toLowerCase().includes('oman') ? '#059669' : '#34D399';
                }
                return (
                  <Bar
                    key={`patients-${nat}`}
                    dataKey={`${info.label}_patients`}
                    name={`${info.label} (Patients)`}
                    fill={customColor}
                    radius={[0, 4, 4, 0]}
                    barSize={14}
                  />
                );
              })}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2. Detailed Visits Chart */}
      <div className={`border rounded-3xl p-6 shadow-sm transition-all duration-300 ${
        isEmerald ? 'bg-white border-[#cbdcd5] text-[#1c4b3d] shadow-[0_4px_22px_0_rgba(16,185,129,0.03)]' : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-850'
      }`}>
        <div className={`border-b pb-4 mb-5 ${
          isEmerald ? 'border-emerald-500/10' : 'border-slate-100 dark:border-slate-805'
        }`}>
          <h3 className={`text-xs font-black uppercase tracking-widest title-font ${
            isEmerald ? 'text-[#0f533f]' : 'text-slate-400 dark:text-slate-500'
          }`}>
            Visits per Facility — Grouped by Nationality (الزيارات لكل مؤسسة صحية — حسب الجنسية)
          </h3>
        </div>

        <div style={{ height: `${chartHeight}px` }} className="w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={detailedChartData}
              layout="vertical"
              margin={{ top: 15, right: 30, left: 25, bottom: 10 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={isEmerald ? '#10b98118' : '#80808018'} horizontal={true} vertical={true} />
              <XAxis type="number" stroke="#334155" fontSize={12} fontWeight="bold" />
              <YAxis
                type="category"
                dataKey="name"
                stroke="#334155"
                fontSize={12}
                fontWeight="bold"
                width={180}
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
                  fontSize: '12px',
                  fontWeight: 'bold',
                }}
              />
              <Legend
                verticalAlign="top"
                height={40}
                wrapperStyle={{ fontSize: '12px', fontWeight: 'bold' }}
              />
              {nationalities.map(nat => {
                const info = NATIONALITIES_MAP[nat] || { label: nat, color: '#10B981' };
                // Override colors for Emerald mode
                let customColor = info.color;
                if (isEmerald) {
                  customColor = nat.toLowerCase().includes('oman') ? '#0F766E' : '#14B8A6';
                } else {
                  // Fallback: slightly different shade from patients to differentiate visits
                  customColor = info.color === '#2E93FA' ? '#1D9E75' : '#8A82F1';
                }
                return (
                  <Bar
                    key={`visits-${nat}`}
                    dataKey={`${info.label}_visits`}
                    name={`${info.label} (Visits)`}
                    fill={customColor}
                    radius={[0, 4, 4, 0]}
                    barSize={14}
                  />
                );
              })}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
