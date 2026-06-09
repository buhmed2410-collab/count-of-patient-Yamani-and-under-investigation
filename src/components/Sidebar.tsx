/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { LayoutDashboard, Table, BarChart3, Database, FileText, X, ShieldAlert } from 'lucide-react';
import { ViewType, UploadedFile } from '../types';

interface SidebarProps {
  activeView: ViewType;
  setView: (view: ViewType) => void;
  loadedFiles: UploadedFile[];
  onRemoveFile: (index: number) => void;
  themePreset?: 'classic' | 'emerald-aurora';
  toggleThemePreset?: () => void;
}

export default function Sidebar({ activeView, setView, loadedFiles, onRemoveFile, themePreset }: SidebarProps) {
  const isEmerald = themePreset === 'emerald-aurora';
  return (
    <aside className={`w-64 flex flex-col h-full border-r shrink-0 select-none transition-colors duration-500 ${
      isEmerald 
        ? 'bg-[#06100E] text-emerald-400/80 border-emerald-500/10' 
        : 'bg-slate-900 text-slate-400 border-slate-800'
    }`}>
      {/* Logos and Headers */}
      <div className={`p-5 mb-4 text-left border-b ${
        isEmerald ? 'border-emerald-500/10' : 'border-slate-800'
      }`}>
        <div className={`font-black text-[13px] leading-relaxed tracking-tight ${
          isEmerald ? 'text-emerald-300' : 'text-white'
        }`}>
          Directorate General of Health Services
        </div>
        <div className={`text-[10px] mt-1 font-bold italic tracking-wide ${
          isEmerald ? 'text-teal-400' : 'text-blue-400'
        }`}>
          Dept. of Health Planning & Org
        </div>
        <div className="text-[10px] text-slate-500 mt-0.5 font-semibold">
          Health Information Division
        </div>
      </div>

      {/* Navigation */}
      <nav className="px-3 flex-1 space-y-1.5">
        <button
          onClick={() => setView('dash')}
          className={`w-full flex items-center justify-start gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all duration-150 border cursor-pointer ${
            activeView === 'dash'
              ? isEmerald 
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.1)]' 
                : 'bg-blue-500/10 text-blue-400 border-blue-500/20 shadow-sm'
              : 'border-transparent text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
          }`}
        >
          <LayoutDashboard className={`w-4 h-4 shrink-0 stroke-[2.5] ${
            activeView === 'dash' 
              ? isEmerald ? 'text-emerald-400' : 'text-blue-400' 
              : 'text-slate-500'
          }`} />
          <span>Dashboard Overview</span>
        </button>

        <button
          onClick={() => setView('table')}
          className={`w-full flex items-center justify-start gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all duration-150 border cursor-pointer ${
            activeView === 'table'
              ? isEmerald 
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.1)]' 
                : 'bg-blue-500/10 text-blue-400 border-blue-500/20 shadow-sm'
              : 'border-transparent text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
          }`}
        >
          <Table className={`w-4 h-4 shrink-0 stroke-[2.5] ${
            activeView === 'table' 
              ? isEmerald ? 'text-emerald-400' : 'text-blue-400' 
              : 'text-slate-500'
          }`} />
          <span>Detailed Ledger</span>
        </button>

        <button
          onClick={() => setView('charts')}
          className={`w-full flex items-center justify-start gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all duration-150 border cursor-pointer ${
            activeView === 'charts'
              ? isEmerald 
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.1)]' 
                : 'bg-blue-500/10 text-blue-400 border-blue-500/20 shadow-sm'
              : 'border-transparent text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
          }`}
        >
          <BarChart3 className={`w-4 h-4 shrink-0 stroke-[2.5] ${
            activeView === 'charts' 
              ? isEmerald ? 'text-emerald-400' : 'text-blue-400' 
              : 'text-slate-500'
          }`} />
          <span>Scientific Charts</span>
        </button>
      </nav>

      {/* Loaded Files Area */}
      <div className={`p-4 border-t mt-auto ${
        isEmerald ? 'bg-slate-950/40 border-emerald-500/10' : 'bg-slate-950/70 border-slate-800'
      }`}>
        <div className={`text-[10px] mb-2.5 font-bold tracking-wider flex items-center gap-1.5 justify-start uppercase ${
          isEmerald ? 'text-emerald-400/80' : 'text-blue-400'
        }`}>
          <Database className="w-3.5 h-3.5" />
          <span>LOADED CLOUD DATASETS</span>
        </div>
        
        <div className="max-h-48 overflow-y-auto space-y-1.5 scrollbar-thin">
          {loadedFiles.length === 0 ? (
            <div className="text-[10px] text-slate-600 py-4 italic text-center">
              No files active
            </div>
          ) : (
            loadedFiles.map((file, idx) => (
              <div
                key={idx}
                className={`flex items-center justify-between p-2 rounded-xl border text-[11px] ${
                  isEmerald 
                    ? 'bg-slate-900/40 border-emerald-500/10 text-slate-300' 
                    : 'bg-slate-900 border-slate-850 text-slate-300'
                }`}
                title={file.name}
              >
                <div className="flex items-center gap-1.5 overflow-hidden">
                  <FileText className={`w-3.5 h-3.5 shrink-0 ${isEmerald ? 'text-emerald-500' : 'text-blue-500'}`} />
                  <span className="truncate max-w-[100px] text-[10.5px] font-medium text-slate-300" dir="ltr">
                    {file.name}
                  </span>
                  <span className={`text-[9px] shrink-0 px-1 py-0.5 rounded-lg ${
                    isEmerald ? 'bg-slate-950 text-emerald-400' : 'bg-slate-800 text-[#B5D4F4]'
                  }`}>
                    {file.rowsCount.toLocaleString('en-US')}
                  </span>
                </div>
                <button
                  onClick={() => onRemoveFile(idx)}
                  className="text-slate-500 hover:text-rose-400 transition-colors p-0.5 border-0 bg-transparent cursor-pointer"
                  aria-label="Remove dataset file"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Footer info banner */}
      <div className={`p-4 text-center text-[9px] font-bold uppercase tracking-wider border-t ${
        isEmerald ? 'text-emerald-500/50 border-emerald-500/10' : 'text-slate-500 border-slate-850'
      }`}>
        Dhofar Governorate — Oman
      </div>
    </aside>
  );
}
