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
}

export default function ChartsView({ aggregatedData }: ChartsViewProps) {
  if (aggregatedData.length === 0) {
    return (
      <div className="text-center py-20 text-slate-400 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-3xl shadow-sm">
        <p className="text-xs font-bold uppercase tracking-widest text-slate-500">ارفع ملف CSV لعرض الرسوم البيانية المفصلة</p>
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
      .replace('مرآز', 'مركز')
      .replace('مستشفى', 'مستشفى');

    const result: any = {
      fullName: est,
      name: shortName,
    };

    nationalities.forEach(nat => {
      const s = sumValues({ ESTABLISHMENT: est, NATIONALITY: nat });
      const label = NATIONALITIES_MAP[nat]?.label || nat;
      result[`${label}_مرضى`] = s.patients;
      result[`${label}_زيارات`] = s.visits;
    });

    return result;
  });

  const arabicTooltipFormatter = (value: any, name: any) => {
    const cleanName = name.replace('_مرضى', '').replace('_زيارات', '');
    return [Number(value).toLocaleString('ar-SA'), cleanName];
  };

  // Dynamic Height based on number of establishments
  const chartHeight = Math.max(300, establishments.length * 52 + 80);

  return (
    <div className="space-y-6">
      {/* 1. Detailed Patients Chart */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-3xl p-6 shadow-sm">
        <div className="border-b border-slate-100 dark:border-slate-805 pb-4 mb-5 text-right">
          <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            المرضى لكل مؤسسة — مفصّل حسب الجنسية
          </h3>
        </div>

        <div style={{ height: `${chartHeight}px` }} className="w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={detailedChartData}
              layout="vertical"
              margin={{ top: 15, right: 10, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#80808015" horizontal={true} vertical={false} />
              <XAxis type="number" stroke="#94a3b8" fontSize={9} />
              <YAxis
                type="category"
                dataKey="name"
                stroke="#94a3b8"
                fontSize={9}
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
              <Legend
                verticalAlign="top"
                height={36}
                wrapperStyle={{ fontSize: '10px', direction: 'rtl' }}
              />
              {nationalities.map(nat => {
                const info = NATIONALITIES_MAP[nat] || { label: nat, color: '#7F77DD' };
                return (
                  <Bar
                    key={`patients-${nat}`}
                    dataKey={`${info.label}_مرضى`}
                    name={`${info.label} (مرضى)`}
                    fill={info.color}
                    radius={[0, 3, 3, 0]}
                    barSize={10}
                  />
                );
              })}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2. Detailed Visits Chart */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-3xl p-6 shadow-sm">
        <div className="border-b border-slate-100 dark:border-slate-805 pb-4 mb-5 text-right">
          <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            الزيارات لكل مؤسسة — مفصّل حسب الجنسية
          </h3>
        </div>

        <div style={{ height: `${chartHeight}px` }} className="w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={detailedChartData}
              layout="vertical"
              margin={{ top: 15, right: 10, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#80808015" horizontal={true} vertical={false} />
              <XAxis type="number" stroke="#94a3b8" fontSize={9} />
              <YAxis
                type="category"
                dataKey="name"
                stroke="#94a3b8"
                fontSize={9}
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
              <Legend
                verticalAlign="top"
                height={36}
                wrapperStyle={{ fontSize: '10px', direction: 'rtl' }}
              />
              {nationalities.map(nat => {
                const info = NATIONALITIES_MAP[nat] || { label: nat, color: '#7F77DD' };
                return (
                  <Bar
                    key={`visits-${nat}`}
                    dataKey={`${info.label}_زيارات`}
                    name={`${info.label} (زيارات)`}
                    fill={info.color}
                    radius={[0, 3, 3, 0]}
                    barSize={10}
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
