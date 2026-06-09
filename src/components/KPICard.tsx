/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { LucideIcon } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle: string;
  icon: LucideIcon;
  color: string; // Tailwind color class or hex string
  stripeColor: string; // hex color for right stripe
}

export default function KPICard({ title, value, subtitle, icon: Icon, color, stripeColor }: KPICardProps) {
  return (
    <div className="relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
      {/* Accent right stripe for RTL */}
      <div 
        className="absolute top-0 right-0 w-1.5 h-full" 
        style={{ backgroundColor: stripeColor }} 
      />

      <div className="flex flex-col items-end text-right pr-2">
        {/* Title and Icon */}
        <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500 text-xs font-bold uppercase tracking-widest mb-1.5">
          <span>{title}</span>
          <Icon className="w-4 h-4 text-slate-400" style={{ color: stripeColor }} />
        </div>

        {/* Value */}
        <div 
          className="text-3xl font-extrabold tracking-tight leading-none"
          style={{ color: stripeColor }}
        >
          {value}
        </div>

        {/* Subtitle */}
        <div className="text-[11px] text-slate-500 dark:text-slate-450 mt-2.5 font-medium truncate max-w-full italic">
          {subtitle}
        </div>
      </div>
    </div>
  );
}
