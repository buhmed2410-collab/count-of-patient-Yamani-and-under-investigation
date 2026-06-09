/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { 
  Upload, 
  Trash2, 
  FileSpreadsheet, 
  HeartPulse, 
  ArrowUpRight, 
  Users, 
  Calendar, 
  Building2, 
  Activity, 
  X,
  FileText,
  Search,
  Filter
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import Sidebar from './components/Sidebar';
import KPICard from './components/KPICard';
import DashboardView from './components/DashboardView';
import TableView from './components/TableView';
import ChartsView from './components/ChartsView';

import { parseCSV, aggregateRows, mergeAggregatedData } from './utils/csvParser';
import { ViewType, UploadedFile, AggregatedRow, NATIONALITIES_MAP, MONTHS_AR } from './types';

const STORE_KEY = 'hDash_agg_v3';
const STORE_FILES = 'hDash_files_v3';

export default function App() {
  const [activeView, setView] = useState<ViewType>('dash');
  const [loadedFiles, setLoadedFiles] = useState<UploadedFile[]>([]);
  const [aggregatedData, setAggregatedData] = useState<AggregatedRow[]>([]);
  
  // New Filter / Search States
  const [searchTerm, setSearchTerm] = useState('');
  
  // Custom export states
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportNats, setExportNats] = useState<string[]>([]);
  const [exportMetrics, setExportMetrics] = useState({ patients: true, visits: true });
  const [exportStartMonth, setExportStartMonth] = useState('');
  const [exportEndMonth, setExportEndMonth] = useState('');

  // Interaction/Toast States
  const [toast, setToast] = useState<{ message: string; show: boolean }>({ message: '', show: false });
  const [debugBox, setDebugBox] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Load initial data on mount
  useEffect(() => {
    try {
      const storedAgg = sessionStorage.getItem(STORE_KEY) || localStorage.getItem(STORE_KEY);
      const storedFiles = sessionStorage.getItem(STORE_FILES) || localStorage.getItem(STORE_FILES);

      if (storedAgg) {
        setAggregatedData(JSON.parse(storedAgg));
      }
      if (storedFiles) {
        setLoadedFiles(JSON.parse(storedFiles));
      }
    } catch (e) {
      console.error('Error loading datasets from storage', e);
    }
  }, []);

  // Save data to storage whenever it changes
  useEffect(() => {
    if (loadedFiles.length > 0) {
      try {
        const aggsStr = JSON.stringify(aggregatedData);
        const filesStr = JSON.stringify(loadedFiles);
        
        sessionStorage.setItem(STORE_KEY, aggsStr);
        sessionStorage.setItem(STORE_FILES, filesStr);
        
        localStorage.setItem(STORE_KEY, aggsStr);
        localStorage.setItem(STORE_FILES, filesStr);
      } catch (e) {
        console.error('Failed to write updates to storage', e);
      }
    } else {
      sessionStorage.removeItem(STORE_KEY);
      sessionStorage.removeItem(STORE_FILES);
      localStorage.removeItem(STORE_KEY);
      localStorage.removeItem(STORE_FILES);
    }
  }, [loadedFiles, aggregatedData]);

  // Synchronize export criteria options based on loaded records
  useEffect(() => {
    if (aggregatedData.length > 0) {
      const nats = Array.from(new Set(aggregatedData.map(r => r.NATIONALITY))).filter(Boolean) as string[];
      setExportNats(nats);

      const list = Array.from(new Set(aggregatedData.map(r => `${r.Month}_${r.Year}`))) as string[];
      const items = list
        .map(m => {
          const [mo, yr] = m.split('_').map(Number);
          return { key: m, year: yr, month: mo };
        })
        .sort((a, b) => (a.year !== b.year ? a.year - b.year : a.month - b.month));
      
      if (items.length > 0) {
        setExportStartMonth(items[0].key);
        setExportEndMonth(items[items.length - 1].key);
      }
    }
  }, [aggregatedData]);

  // Helper trigger toast
  const triggerToast = (msg: string) => {
    setToast({ message: msg, show: true });
    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 4000);
  };

  const triggerDebug = (msg: string) => {
    setDebugBox(msg);
    setTimeout(() => {
      setDebugBox(null);
    }, 8000);
  };

  // CSV Processing Handlers
  const handleCSVText = (text: string, filename: string) => {
    try {
      const rows = parseCSV(text);
      if (rows.length === 0) {
        triggerDebug(`الملف فارغ أو لم نتمكن من قراءته بشكل صحيح: ${filename}`);
        return;
      }

      // Check schema completeness
      const sample = rows[0];
      const keys = Object.keys(sample).map(k => k.toLowerCase());
      
      const hasPatient = keys.includes('count patient') || keys.includes('patients');
      const hasVisit = keys.includes('total visit') || keys.includes('visits');
      const hasEst = keys.includes('establishment');
      const hasNat = keys.includes('nationality');

      if (!hasPatient || !hasVisit || !hasEst || !hasNat) {
        triggerDebug(
          `الأعمدة المطلوبة غير متوفرة في الملف (${filename}). الأعمدة الحالية: ${Object.keys(sample).join(', ')}`
        );
        return;
      }

      const fileAgg = aggregateRows(rows);
      if (fileAgg.length === 0) {
        triggerDebug(`لم نتمكن من استخلاص بيانات مجمّعة صالحة من الملف: ${filename}`);
        return;
      }

      // Append file
      const newFile: UploadedFile = {
        name: filename,
        rowsCount: rows.length,
        agg: fileAgg,
      };

      setLoadedFiles(prev => {
        const updated = [...prev, newFile];
        // Merge into active aggregated state
        setAggregatedData(currentAgg => mergeAggregatedData(currentAgg, fileAgg));
        return updated;
      });

      triggerToast(`✓ تم رفع الملف بنجاح: ${filename} (${rows.length.toLocaleString('ar-SA')} سجل)`);
    } catch (err: any) {
      triggerDebug(`حدث خطأ أثناء معالجة ملف ${filename}: ${err.message}`);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList: File[] = Array.from(files);
    fileList.forEach(file => {
      // Check if file already exists in our active array
      if (loadedFiles.some(f => f.name === file.name)) {
        triggerToast(`الملف مرفوع مسبقاً: ${file.name}`);
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        handleCSVText(text, file.name);
      };
      reader.onerror = () => {
        triggerDebug(`فشل قراءة الملف من القرص: ${file.name}`);
      };
      reader.readAsText(file, 'UTF-8');
    });

    e.target.value = ''; // Reset file input
  };

  const removeFile = (idx: number) => {
    const filename = loadedFiles[idx].name;
    const remainingFiles = loadedFiles.filter((_, i) => i !== idx);

    // Recompute total aggregation from remaining files
    let newAgg: AggregatedRow[] = [];
    remainingFiles.forEach(f => {
      newAgg = mergeAggregatedData(newAgg, f.agg);
    });

    setLoadedFiles(remainingFiles);
    setAggregatedData(newAgg);
    triggerToast(`تم إزالة الملف: ${filename}`);
  };

  const clearAll = () => {
    if (window.confirm('هل أنت متأكد من رغبتك في مسح كافة البيانات والملفات المرفوعة؟')) {
      setLoadedFiles([]);
      setAggregatedData([]);
      setSearchTerm('');
      triggerToast('تم مسح جميع البيانات بنجاح.');
    }
  };

  // Drag and drop event handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const fileList: File[] = Array.from(files);
      fileList.forEach(file => {
        if (!file.name.endsWith('.csv')) {
          triggerToast('نحن ندعم ملفات CSV التفاعلية فقط.');
          return;
        }
        if (loadedFiles.some(f => f.name === file.name)) {
          triggerToast(`الملف مرفوع مسبقاً: ${file.name}`);
          return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
          const text = event.target?.result as string;
          handleCSVText(text, file.name);
        };
        reader.readAsText(file, 'UTF-8');
      });
    }
  };

  // Excel builder incorporating custom options
  const performExport = () => {
    if (aggregatedData.length === 0) {
      triggerToast('لا توجد بيانات متاحة للتصدير حالياً.');
      return;
    }

    const getMonthsAndYears = () => {
      const list = Array.from(new Set(aggregatedData.map(r => `${r.Month}_${r.Year}`))) as string[];
      let items = list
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

      // Apply range filters
      if (exportStartMonth && exportEndMonth) {
        const [sMo, sYr] = exportStartMonth.split('_').map(Number);
        const [eMo, eYr] = exportEndMonth.split('_').map(Number);
        const startVal = sYr * 12 + sMo;
        const endVal = eYr * 12 + eMo;

        items = items.filter(m => {
          const val = m.year * 12 + m.month;
          return val >= startVal && val <= endVal;
        });
      }
      return items;
    };

    const monthList = getMonthsAndYears();
    if (monthList.length === 0) {
      triggerToast('لا توجد فترات زمنية تطابق التصفية الاختيارية.');
      return;
    }

    const activeNats = exportNats.filter(Boolean);
    if (activeNats.length === 0) {
      triggerToast('الرجاء اختيار جنسية واحدة على الأقل للتصدير.');
      return;
    }

    if (!exportMetrics.patients && !exportMetrics.visits) {
      triggerToast('الرجاء اختيار مؤشر واحد على الأقل (مرضى أو زيارات).');
      return;
    }

    // Filter root rows based on selected options
    const filteredRows = aggregatedData.filter(r => {
      if (!activeNats.includes(r.NATIONALITY)) return false;

      const [sMo, sYr] = exportStartMonth.split('_').map(Number);
      const [eMo, eYr] = exportEndMonth.split('_').map(Number);
      const startVal = sYr * 12 + sMo;
      const endVal = eYr * 12 + eMo;
      const rVal = Number(r.Year) * 12 + Number(r.Month);
      return rVal >= startVal && rVal <= endVal;
    });

    const ests = Array.from(new Set(filteredRows.map(r => r.ESTABLISHMENT))).filter(Boolean).sort() as string[];

    const sumValuesFiltered = (filters: Partial<AggregatedRow>) => {
      return filteredRows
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

    const wb = XLSX.utils.book_new();
    const sd: any[][] = [];

    // Header 1
    const h1 = ['الشهر', 'المؤسسة الصحية'];
    activeNats.forEach(n => {
      const natLabel = NATIONALITIES_MAP[n]?.label || n;
      if (exportMetrics.patients && exportMetrics.visits) {
        h1.push(natLabel, '');
      } else {
        h1.push(natLabel);
      }
    });
    if (exportMetrics.patients && exportMetrics.visits) {
      h1.push('الإجمالي', '');
    } else {
      h1.push('الإجمالي');
    }
    sd.push(h1);

    // Header 2
    const h2 = ['', ''];
    activeNats.forEach(() => {
      if (exportMetrics.patients && exportMetrics.visits) {
        h2.push('مرضى', 'زيارات');
      } else if (exportMetrics.patients) {
        h2.push('مرضى');
      } else {
        h2.push('زيارات');
      }
    });
    if (exportMetrics.patients && exportMetrics.visits) {
      h2.push('مرضى', 'زيارات');
    } else if (exportMetrics.patients) {
      h2.push('مرضى');
    } else {
      h2.push('زيارات');
    }
    sd.push(h2);

    // Initialize accumulators
    const estTotals: Record<string, { patients: number; visits: number; natBreakdown: Record<string, { p: number; v: number }> }> = {};
    ests.forEach(est => {
      estTotals[est] = { patients: 0, visits: 0, natBreakdown: {} };
      activeNats.forEach(n => {
        estTotals[est].natBreakdown[n] = { p: 0, v: 0 };
      });
    });

    let overallP = 0;
    let overallV = 0;
    const overallNatBreakdown: Record<string, { p: number; v: number }> = {};
    activeNats.forEach(n => {
      overallNatBreakdown[n] = { p: 0, v: 0 };
    });

    // Write monthly sections
    monthList.forEach((m) => {
      const moStr = String(m.month);
      const yrStr = String(m.year);
      
      let mTotalP = 0;
      let mTotalV = 0;
      const mNatBreakdown: Record<string, { p: number; v: number }> = {};
      activeNats.forEach(n => {
        mNatBreakdown[n] = { p: 0, v: 0 };
      });

      ests.forEach((est, ei) => {
        const row = [ei === 0 ? m.label : '', est];
        let rP = 0;
        let rV = 0;

        activeNats.forEach(n => {
          const v = sumValuesFiltered({
            ESTABLISHMENT: est,
            NATIONALITY: n,
            Month: moStr,
            Year: yrStr,
          });

          if (exportMetrics.patients && exportMetrics.visits) {
            row.push(String(v.patients), String(v.visits));
          } else if (exportMetrics.patients) {
            row.push(String(v.patients));
          } else {
            row.push(String(v.visits));
          }
          
          mNatBreakdown[n].p += v.patients;
          mNatBreakdown[n].v += v.visits;

          overallNatBreakdown[n].p += v.patients;
          overallNatBreakdown[n].v += v.visits;

          estTotals[est].natBreakdown[n].p += v.patients;
          estTotals[est].natBreakdown[n].v += v.visits;
          estTotals[est].patients += v.patients;
          estTotals[est].visits += v.visits;

          rP += v.patients;
          rV += v.visits;
        });

        if (exportMetrics.patients && exportMetrics.visits) {
          row.push(String(rP), String(rV));
        } else if (exportMetrics.patients) {
          row.push(String(rP));
        } else {
          row.push(String(rV));
        }
        sd.push(row);
        mTotalP += rP;
        mTotalV += rV;
      });

      // Monthly Sum Row
      const sr = [`مجموع ${m.label}`, ''];
      activeNats.forEach(n => {
        if (exportMetrics.patients && exportMetrics.visits) {
          sr.push(String(mNatBreakdown[n].p), String(mNatBreakdown[n].v));
        } else if (exportMetrics.patients) {
          sr.push(String(mNatBreakdown[n].p));
        } else {
          sr.push(String(mNatBreakdown[n].v));
        }
      });
      if (exportMetrics.patients && exportMetrics.visits) {
        sr.push(String(mTotalP), String(mTotalV));
      } else if (exportMetrics.patients) {
        sr.push(String(mTotalP));
      } else {
        sr.push(String(mTotalV));
      }
      sd.push(sr);

      overallP += mTotalP;
      overallV += mTotalV;
    });

    // Separator line
    sd.push(['إجمالي المؤسسات التراكمي', '']);

    // Establishment wise totals
    ests.forEach(est => {
      const er = [est, ''];
      activeNats.forEach(n => {
        if (exportMetrics.patients && exportMetrics.visits) {
          er.push(String(estTotals[est].natBreakdown[n].p), String(estTotals[est].natBreakdown[n].v));
        } else if (exportMetrics.patients) {
          er.push(String(estTotals[est].natBreakdown[n].p));
        } else {
          er.push(String(estTotals[est].natBreakdown[n].v));
        }
      });
      if (exportMetrics.patients && exportMetrics.visits) {
        er.push(String(estTotals[est].patients), String(estTotals[est].visits));
      } else if (exportMetrics.patients) {
        er.push(String(estTotals[est].patients));
      } else {
        er.push(String(estTotals[est].visits));
      }
      sd.push(er);
    });

    // Grand totals
    const grow = ['المجموع الكلي', ''];
    activeNats.forEach(n => {
      if (exportMetrics.patients && exportMetrics.visits) {
        grow.push(String(overallNatBreakdown[n].p), String(overallNatBreakdown[n].v));
      } else if (exportMetrics.patients) {
        grow.push(String(overallNatBreakdown[n].p));
      } else {
        grow.push(String(overallNatBreakdown[n].v));
      }
    });
    if (exportMetrics.patients && exportMetrics.visits) {
      grow.push(String(overallP), String(overallV));
    } else if (exportMetrics.patients) {
      grow.push(String(overallP));
    } else {
      grow.push(String(overallV));
    }
    sd.push(grow);

    // Convert and append sheets
    const ws = XLSX.utils.aoa_to_sheet(sd);
    ws['!cols'] = [
      { wch: 16 }, 
      { wch: 28 }, 
      ...activeNats.flatMap(() => exportMetrics.patients && exportMetrics.visits ? [{ wch: 10 }, { wch: 10 }] : [{ wch: 12 }]),
      ...(exportMetrics.patients && exportMetrics.visits ? [{ wch: 12 }, { wch: 12 }] : [{ wch: 14 }])
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'إحصائية المرضى المفلترة');

    // Sheet 2: Raw data for reference
    const raw: any[][] = [['الشهر', 'السنة', 'المؤسسة', 'الجنسية', 'عدد المرضى', 'عدد الزيارات']];
    filteredRows.forEach(r => {
      const natLabel = NATIONALITIES_MAP[r.NATIONALITY]?.label || r.NATIONALITY;
      const moLabel = MONTHS_AR[Number(r.Month)] || r.Month;
      raw.push([moLabel, r.Year, r.ESTABLISHMENT, natLabel, r.patients, r.visits]);
    });
    const ws2 = XLSX.utils.aoa_to_sheet(raw);
    ws2['!cols'] = [
      { wch: 12 },
      { wch: 8 },
      { wch: 28 },
      { wch: 16 },
      { wch: 14 },
      { wch: 14 }
    ];
    XLSX.utils.book_append_sheet(wb, ws2, 'البيانات الخام المفلترة');

    const t = new Date();
    const datestr = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    XLSX.writeFile(wb, `إحصائية_ظفار_مخصصة_${datestr}.xlsx`);
    
    setShowExportModal(false);
    triggerToast('✓ تم تصدير ملف الـ Excel وفق خيارات الفلترة بنجاح.');
  };

  // Trigger opening configuration modal
  const handleExportClick = () => {
    if (aggregatedData.length === 0) {
      triggerToast('لا توجد بيانات متاحة للتصدير حالياً.');
      return;
    }
    setShowExportModal(true);
  };

  // ----------------------------------------------------
  // Dynamic Real-time filtering based on Search Terms
  // ----------------------------------------------------
  const filteredData = aggregatedData.filter(item => {
    if (!searchTerm) return true;
    return item.ESTABLISHMENT.toLowerCase().includes(searchTerm.toLowerCase());
  });

  // Aggregated metadata for cards (derived dynamically to allow real-time filtering updates!)
  const totalPatients = filteredData.reduce((acc, curr) => acc + curr.patients, 0);
  const totalVisits = filteredData.reduce((acc, curr) => acc + curr.visits, 0);
  const totalEsts = Array.from(new Set(filteredData.map(r => r.ESTABLISHMENT))).length;
  const visitRatio = totalPatients > 0 ? (totalVisits / totalPatients).toFixed(2) : '0.00';
  
  const getMonthsAndYearsString = () => {
    const list: string[] = Array.from(new Set(filteredData.map(r => `${r.Month}_${r.Year}`)));
    const items = list
      .map(m => {
        const [mo, yr] = m.split('_').map(Number);
        return { year: yr, month: mo };
      })
      .sort((a, b) => (a.year !== b.year ? a.year - b.year : a.month - b.month));
    
    if (items.length === 0) return '—';
    const first = items[0];
    const last = items[items.length - 1];
    if (items.length === 1) return `${MONTHS_AR[first.month] || first.month} ${first.year}`;
    return `${MONTHS_AR[first.month] || first.month} ${first.year} إلى ${MONTHS_AR[last.month] || last.month} ${last.year}`;
  };

  const totalFiles = loadedFiles.length;
  const totalRecordsCount = loadedFiles.reduce((acc, curr) => acc + curr.rowsCount, 0);

  // Helper lists for dropdowns in modal
  const uniqueMonthsList = (Array.from(new Set(aggregatedData.map(r => `${r.Month}_${r.Year}`))) as string[])
    .map(m => {
      const [mo, yr] = m.split('_').map(Number);
      return { key: m, level: yr * 12 + mo, label: `${MONTHS_AR[mo] || mo} ${yr}` };
    })
    .sort((a, b) => a.level - b.level);

  const filterNationalitiesAvailable = Array.from(new Set(aggregatedData.map(r => r.NATIONALITY))).filter(Boolean) as string[];

  return (
    <div 
      className="flex h-screen w-screen overflow-hidden bg-slate-50 dark:bg-slate-950 font-sans select-none relative"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Background Drag Overlay */}
      {isDragging && (
        <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-sm z-50 flex flex-col items-center justify-center text-slate-100 border-4 border-dashed border-blue-500 m-5 rounded-3xl pointer-events-none">
          <Upload className="w-16 h-16 mb-4 animate-bounce text-blue-500" />
          <h2 className="text-xl font-bold mb-2">أفلت ملفات الـ CSV هنا</h2>
          <p className="text-xs text-slate-400">سيتم دمج وتحليل البيانات التفاعلية بشكل فوري</p>
        </div>
      )}

      {/* Main Grid Sidebar */}
      <Sidebar 
        activeView={activeView} 
        setView={setView} 
        loadedFiles={loadedFiles} 
        onRemoveFile={removeFile} 
      />

      {/* Frame Container */}
      <div className="flex-1 flex flex-col h-full min-w-0">
        
        {/* Topbar Layout */}
        <header className="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-850 py-4 px-8 flex items-center justify-between shrink-0 flex-wrap gap-4 select-none">
          <div className="text-right">
            <h1 className="text-sm font-bold text-slate-950 dark:text-white flex items-center gap-2 justify-end tracking-tight">
              <HeartPulse className="w-4 h-4 text-blue-600" />
              <span>إحصائية المرضى اليمنيين وقيد الدراسة والبدون — محافظة ظفار</span>
            </h1>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 font-semibold select-all" dir="rtl">
              {totalFiles > 0 
                ? `مشاهدة نشطة لـ ${totalFiles.toLocaleString('ar-SA')} ملف — تضمّ ${totalRecordsCount.toLocaleString('ar-SA')} سجل تفصيلي` 
                : 'ارفع ملف CSV تفاعلي لبدء عرض التليمتري والبيانات الميدانية.'
              }
            </p>
          </div>

          {/* Search bar inside header to look native and integrated */}
          {totalFiles > 0 && (
            <div className="relative w-full max-w-xs order-last sm:order-none">
              <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="البحث بتصفية المؤسسات الصحية..."
                className="w-full pl-3 pr-9 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-xl text-[11px] font-bold text-right text-slate-800 dark:text-white placeholder-slate-400 transition-all outline-none"
                dir="rtl"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 bg-transparent border-none cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          {/* Action Triggers */}
          <div className="flex items-center gap-2.5">
            {totalFiles > 0 && (
              <>
                <button
                  onClick={clearAll}
                  className="flex items-center gap-2 px-4.5 py-2.5 rounded-xl border border-rose-100 hover:bg-rose-50/50 text-rose-600 transition-all text-xs font-bold cursor-pointer bg-white"
                  title="مسح كافة البيانات المخزنة"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>مسح الكل</span>
                </button>

                <button
                  onClick={handleExportClick}
                  className="flex items-center gap-2 px-4.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all text-xs font-bold cursor-pointer border-0 shadow-sm"
                  title="تصدير لملف Excel احترافي مع خيارات الفلترة"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>تصدير Excel</span>
                </button>
              </>
            )}

            <label 
              htmlFor="csv-uploader" 
              className="flex items-center gap-2 px-4.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-all text-xs font-bold cursor-pointer border-0 shadow-sm"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>رفع ملف</span>
            </label>
            <input 
              id="csv-uploader"
              type="file" 
              accept=".csv" 
              multiple 
              onChange={handleFileUpload} 
              className="hidden" 
            />
          </div>
        </header>

        {/* Dynamic Canvas Container */}
        <div className="flex-1 overflow-y-auto p-8 scrollbar-thin">
          <div className="max-w-7xl mx-auto space-y-6">
            
            {/* Debug Banner */}
            {debugBox && (
              <div className="bg-rose-50/50 border border-rose-100 rounded-2xl p-4 text-xs text-rose-600 flex items-start gap-2.5 shadow-sm text-right justify-between select-text animate-pulse">
                <p className="flex-1 leading-relaxed">{debugBox}</p>
                <button onClick={() => setDebugBox(null)} className="text-rose-400 hover:text-rose-600 p-0.5 bg-transparent border-0 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {aggregatedData.length === 0 ? (
              /* High-quality Dashboard Empty State */
              <motion.div 
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center justify-center p-20 text-center border border-slate-100 dark:border-slate-850 rounded-3xl bg-white dark:bg-slate-900 shadow-sm max-w-2xl mx-auto mt-12"
              >
                <div className="w-16 h-16 rounded-2xl bg-blue-500/10 dark:bg-blue-500/5 flex items-center justify-center mb-6 border border-blue-500/20">
                  <Upload className="w-7 h-7 text-blue-600" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mb-2 tracking-tight">ارفع ملفات المؤشرات الإحصائية لمحافظة ظفار</h3>
                <p className="text-xs text-slate-400 dark:text-slate-500 max-w-md leading-relaxed mb-8">
                  يرجى رفع ملف أو أكثر بصيغة <code className="font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 px-1 py-0.5 rounded text-rose-500 font-bold mx-0.5 text-[11px] border-none">.csv</code> تحتوي على حقول الفرز المعتمدة (الشهور، المستشفيات، الجنسية، وعدد الحالات) لعرض الرسوم البيانية التفاعلية والجداول التلخيصية.
                </p>
                
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <label 
                    htmlFor="csv-uploader-centered" 
                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer transition-all border-0 shadow-sm"
                  >
                    <Upload className="w-4 h-4" />
                    <span>تحديد ملفات الـ CSV</span>
                  </label>
                  <input 
                    id="csv-uploader-centered"
                    type="file" 
                    accept=".csv" 
                    multiple 
                    onChange={handleFileUpload} 
                    className="hidden" 
                  />
                </div>
              </motion.div>
            ) : (
              /* Actual Dashboard Applet Workspace */
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-6"
              >
                {/* Search Feedback warning if filtered to zero */}
                {filteredData.length === 0 && (
                  <div className="p-8 text-center bg-amber-500/5 border border-amber-500/20 rounded-3xl text-xs font-bold text-amber-600 leading-relaxed" dir="rtl">
                    ⚠️ لم نجد نتائج تطابق بحثك عن "<span className="underline select-text font-extrabold">{searchTerm}</span>". يرجى التحقق من الاسم أو مسح الفلترة لعرض كافة البيانات المتاحة.
                  </div>
                )}

                {/* 1. Summary KPIs row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <KPICard 
                    title="إجمالي المرضى" 
                    value={totalPatients.toLocaleString('ar-SA')} 
                    subtitle={getMonthsAndYearsString()}
                    icon={Users}
                    color="text-blue-600"
                    stripeColor="#2563EB"
                  />
                  <KPICard 
                    title="إجمالي الزيارات" 
                    value={totalVisits.toLocaleString('ar-SA')} 
                    subtitle={`${totalRecordsCount.toLocaleString('ar-SA')} سجل مجمّع`}
                    icon={Calendar}
                    color="text-emerald-600"
                    stripeColor="#10B981"
                  />
                  <KPICard 
                    title="المؤسسات الصحية" 
                    value={totalEsts} 
                    subtitle="مستشفيات ومراكز صحية نشطة"
                    icon={Building2}
                    color="text-amber-500"
                    stripeColor="#F59E0B"
                  />
                  <KPICard 
                    title="معدل الزيارة لكل مريض" 
                    value={visitRatio} 
                    subtitle="متوسط تكرار زيارة المرضى"
                    icon={Activity}
                    color="text-violet-500"
                    stripeColor="#8B5CF6"
                  />
                </div>

                {/* 2. Interactive tab Views Switcher */}
                <div className="min-h-0 min-w-0">
                  <AnimatePresence mode="wait">
                    {activeView === 'dash' && (
                      <motion.div
                        key="view-dash"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2 }}
                      >
                        <DashboardView aggregatedData={filteredData} />
                      </motion.div>
                    )}
                    {activeView === 'table' && (
                      <motion.div
                        key="view-table"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2 }}
                      >
                        <TableView aggregatedData={filteredData} />
                      </motion.div>
                    )}
                    {activeView === 'charts' && (
                      <motion.div
                        key="view-charts"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2 }}
                      >
                        <ChartsView aggregatedData={filteredData} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}

          </div>
        </div>

      </div>

      {/* Advanced Interactive Excel Exporter Config Dialog / Modal */}
      <AnimatePresence>
        {showExportModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto" dir="rtl">
            <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
              
              {/* Overlay Backdrop */}
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowExportModal(false)}
                className="fixed inset-0 transition-opacity bg-slate-900/60 backdrop-blur-sm"
              />

              {/* Centered Modal Content Block */}
              <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
              
              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="inline-block w-full max-w-lg p-8 my-8 overflow-hidden text-right align-middle transition-all transform bg-white dark:bg-slate-900 shadow-2xl rounded-3xl border border-slate-100 dark:border-slate-800"
              >
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight">خيارات تصفية وتجهيز ملف الـ Excel</h3>
                  </div>
                  <button 
                    onClick={() => setShowExportModal(false)} 
                    className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors border-none cursor-pointer bg-transparent"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-5">
                  
                  {/* Scope 1: Time range bounds */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">النطاق الزمني للتصدير</label>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <span className="block text-[10px] text-slate-400 mb-1">من شهر</span>
                        <select
                          value={exportStartMonth}
                          onChange={(e) => setExportStartMonth(e.target.value)}
                          className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-right outline-none text-slate-800 dark:text-white"
                        >
                          {uniqueMonthsList.map(m => (
                            <option key={m.key} value={m.key}>{m.label}</option>
                          ))}
                        </select>
                      </div>
                      
                      <div>
                        <span className="block text-[10px] text-slate-400 mb-1">إلى شهر</span>
                        <select
                          value={exportEndMonth}
                          onChange={(e) => setExportEndMonth(e.target.value)}
                          className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-right outline-none text-slate-800 dark:text-white"
                        >
                          {uniqueMonthsList.map(m => (
                            <option key={m.key} value={m.key}>{m.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Scope 2: Metric selectors */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2.5">المؤشرات المطلوبة (أعمدة الإجمالي)</label>
                    <div className="flex flex-wrap gap-4 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                      <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-slate-700 dark:text-slate-350">
                        <input
                          type="checkbox"
                          checked={exportMetrics.patients}
                          onChange={(e) => setExportMetrics(prev => ({ ...prev, patients: e.target.checked }))}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4 ml-1"
                        />
                        <span>إجمالي المرضى المستفيدين</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-slate-700 dark:text-slate-350">
                        <input
                          type="checkbox"
                          checked={exportMetrics.visits}
                          onChange={(e) => setExportMetrics(prev => ({ ...prev, visits: e.target.checked }))}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4 ml-1"
                        />
                        <span>إجمالي الزيارات التفصيلية</span>
                      </label>
                    </div>
                  </div>

                  {/* Scope 3: Nationalities checkmarks list */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">الجنسيات المعتمدة للدمج والحساب</label>
                    <p className="text-[10px] text-slate-400 mb-2.5">سيتم استبعاد الجنسيات غير المحددة في ملف التصدير التراكمي.</p>
                    <div className="space-y-2 max-h-36 overflow-y-auto p-2 border border-slate-100 dark:border-slate-800 rounded-2xl">
                      {filterNationalitiesAvailable.map(nat => {
                        const info = NATIONALITIES_MAP[nat] || { label: nat, color: '#000' };
                        const isChecked = exportNats.includes(nat);
                        return (
                          <label key={nat} className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/80 cursor-pointer text-xs font-bold transition-colors">
                            <span className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: info.color }} />
                              <span className="text-slate-800 dark:text-slate-300">{info.label}</span>
                            </span>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                if (isChecked) {
                                  setExportNats(prev => prev.filter(v => v !== nat));
                                } else {
                                  setExportNats(prev => [...prev, nat]);
                                }
                              }}
                              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>

                </div>

                {/* Footer and confirm buttons */}
                <div className="mt-8 flex items-center justify-end gap-2.5 border-t border-slate-100 dark:border-slate-800 pt-5">
                  <button
                    onClick={() => setShowExportModal(false)}
                    className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-bold transition-all cursor-pointer bg-transparent"
                  >
                    إلغاء
                  </button>
                  <button
                    onClick={performExport}
                    className="px-6 py-2.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-extrabold transition-all border-none cursor-pointer flex items-center gap-1.5 shadow-sm"
                  >
                    <span>تحميل ملف الـ Excel</span>
                    <ArrowUpRight className="w-3.5 h-3.5 transform rotate-90" />
                  </button>
                </div>

              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Modern float-bottom-centered Toast Notification */}
      <AnimatePresence>
        {toast.show && (
          <motion.div 
            initial={{ opacity: 0, y: 50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 20, x: '-50%' }}
            className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-slate-900 border border-slate-800 rounded-2xl px-5 py-3.5 shadow-2xl flex items-center gap-3.5 z-50 text-xs font-bold text-slate-100"
          >
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
