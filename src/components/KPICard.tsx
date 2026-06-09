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
  stripeColor: string; // hex color for left stripe
  themePreset?: 'classic' | 'emerald-aurora';
}

export default function KPICard({ title, value, subtitle, icon: Icon, color, stripeColor, themePreset }: KPICardProps) {
  const isEmerald = themePreset === 'emerald-aurora';
  return (
    <div className={`relative overflow-hidden border rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 ${
      isEmerald 
        ? 'bg-[#081411]/85 backdrop-blur-md border-emerald-500/20 hover:border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.02)] hover:shadow-[0_0_20px_rgba(10,200,120,0.07)]' 
        : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-850'
    }`}>
      {/* Accent stripe for LTR */}
      <div 
        className="absolute top-0 left-0 w-1.5 h-full" 
        style={{ backgroundColor: isEmerald ? '#10B981' : stripeColor }} 
      />

      <div className="flex flex-col items-start text-left pl-2">
        {/* Title and Icon */}
        <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500 text-[10px] font-extrabold uppercase tracking-widest mb-2.5">
          <Icon className="w-4 h-4" style={{ color: isEmerald ? '#10B981' : stripeColor }} />
          <span>{title}</span>
        </div>

        {/* Value */}
        <div 
          className="text-3xl font-black tracking-tight leading-none"
          style={{ color: isEmerald ? '#34D399' : stripeColor }}
        >
          {value}
        </div>

        {/* Subtitle */}
        <div className={`text-[11px] mt-3 font-semibold truncate max-w-full italic select-all ${
          isEmerald ? 'text-emerald-400/70' : 'text-slate-500 dark:text-slate-450'
        }`}>
          {subtitle}
        </div>
      </div>
    </div>
  );
}
