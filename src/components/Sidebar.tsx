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
}

export default function Sidebar({ activeView, setView, loadedFiles, onRemoveFile }: SidebarProps) {
  return (
    <aside className="w-64 bg-slate-900 text-slate-400 flex flex-col h-full border-l border-slate-850 shrink-0 select-none">
      {/* Logos and Headers */}
      <div className="p-5 border-b border-slate-800 mb-4 text-right">
        <div className="font-bold text-xs text-white leading-relaxed tracking-wider">
          المديرية العامة للخدمات الصحية
        </div>
        <div className="text-[10px] text-blue-400 mt-1 font-semibold italic tracking-wide">
          دائرة التخطيط والتنظيم الصحي
        </div>
        <div className="text-[10px] text-slate-500 mt-0.5 font-medium">
          إدارة المعلومات الصحية
        </div>
      </div>

      {/* Navigation */}
      <nav className="px-3 flex-1 space-y-1.5">
        <button
          onClick={() => setView('dash')}
          className={`w-full flex items-center justify-end gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all duration-150 border cursor-pointer ${
            activeView === 'dash'
              ? 'bg-blue-500/10 text-blue-400 border-blue-500/20 shadow-sm'
              : 'border-transparent text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
          }`}
        >
          <span>لوحة التحكم</span>
          <LayoutDashboard className="w-4 h-4 shrink-0 stroke-[2.5]" />
        </button>

        <button
          onClick={() => setView('table')}
          className={`w-full flex items-center justify-end gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all duration-150 border cursor-pointer ${
            activeView === 'table'
              ? 'bg-blue-500/10 text-blue-400 border-blue-500/20 shadow-sm'
              : 'border-transparent text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
          }`}
        >
          <span>الجدول التفصيلي</span>
          <Table className="w-4 h-4 shrink-0 stroke-[2.5]" />
        </button>

        <button
          onClick={() => setView('charts')}
          className={`w-full flex items-center justify-end gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all duration-150 border cursor-pointer ${
            activeView === 'charts'
              ? 'bg-blue-500/10 text-blue-400 border-blue-500/20 shadow-sm'
              : 'border-transparent text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
          }`}
        >
          <span>الرسوم البيانية</span>
          <BarChart3 className="w-4 h-4 shrink-0 stroke-[2.5]" />
        </button>
      </nav>

      {/* Loaded Files Area */}
      <div className="p-4 border-t border-slate-800 mt-auto bg-slate-950/70">
        <div className="text-[10px] text-blue-400 mb-2.5 font-bold tracking-wider flex items-center gap-1.5 justify-end uppercase">
          <span>الملفات المحملة</span>
          <Database className="w-3.5 h-3.5 text-blue-400" />
        </div>
        
        <div className="max-h-48 overflow-y-auto space-y-1.5 scrollbar-thin">
          {loadedFiles.length === 0 ? (
            <div className="text-[10px] text-slate-600 text-center py-4 italic">
              لا توجد ملفات محملة
            </div>
          ) : (
            loadedFiles.map((file, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2 rounded-xl bg-slate-900 border border-slate-850 text-[11px]"
                title={file.name}
              >
                <button
                  onClick={() => onRemoveFile(idx)}
                  className="text-slate-500 hover:text-rose-400 transition-colors p-0.5 border-0 bg-transparent cursor-pointer"
                  aria-label="حذف الملف"
                >
                  <X className="w-3 h-3" />
                </button>
                <div className="flex items-center gap-1.5 overflow-hidden justify-end">
                  <span className="text-[9px] text-[#B5D4F4]/60 shrink-0 bg-slate-800 px-1 py-0.5 rounded-lg">
                    {file.rowsCount.toLocaleString('ar-SA')}
                  </span>
                  <span className="truncate max-w-[100px] text-left text-[10.5px] font-medium text-slate-300" dir="ltr">
                    {file.name}
                  </span>
                  <FileText className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Footer info banner */}
      <div className="p-4 text-center text-[10px] text-slate-500 font-medium border-t border-slate-805 tracking-wide">
        محافظة ظفار — سلطنة عُمان
      </div>
    </aside>
  );
}
