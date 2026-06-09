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
  Filter,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import Sidebar from './components/Sidebar';
import KPICard from './components/KPICard';
import DashboardView from './components/DashboardView';
import TableView from './components/TableView';
import ChartsView from './components/ChartsView';

import { parseCSV, aggregateRows, mergeAggregatedData } from './utils/csvParser';
import { ViewType, UploadedFile, AggregatedRow, NATIONALITIES_MAP, MONTHS_EN } from './types';

const STORE_KEY = 'hDash_agg_v3';
const STORE_FILES = 'hDash_files_v3';

export default function App() {
  const [activeView, setView] = useState<ViewType>('dash');
  const [loadedFiles, setLoadedFiles] = useState<UploadedFile[]>([]);
  const [aggregatedData, setAggregatedData] = useState<AggregatedRow[]>([]);
  
  // Custom Visual Theme Preset: classic vs. futuristic glassmorphic emerald aurora
  const [themePreset, setThemePreset] = useState<'classic' | 'emerald-aurora'>(() => {
    return (localStorage.getItem('hDash_theme_preset') as 'classic' | 'emerald-aurora') || 'classic';
  });

  const toggleThemePreset = () => {
    setThemePreset(prev => {
      const next = prev === 'classic' ? 'emerald-aurora' : 'classic';
      localStorage.setItem('hDash_theme_preset', next);
      triggerToast(`Theme switched to: ${next === 'classic' ? 'Classic Clinical' : 'Emerald Aurora Space'}`);
      return next;
    });
  };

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
        triggerDebug(`The file is empty or cannot be read correctly: ${filename}`);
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
          `Required columns are missing in the file (${filename}). Found columns: ${Object.keys(sample).join(', ')}`
        );
        return;
      }

      const fileAgg = aggregateRows(rows);
      if (fileAgg.length === 0) {
        triggerDebug(`Could not extract valid aggregated indicators from file: ${filename}`);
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

      triggerToast(`✓ File loaded successfully: ${filename} (${rows.length.toLocaleString('en-US')} records)`);
    } catch (err: any) {
      triggerDebug(`An error occurred while processing file ${filename}: ${err.message}`);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList: File[] = Array.from(files);
    fileList.forEach(file => {
      // Check if file already exists in our active array
      if (loadedFiles.some(f => f.name === file.name)) {
        triggerToast(`File already uploaded: ${file.name}`);
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        handleCSVText(text, file.name);
      };
      reader.onerror = () => {
        triggerDebug(`Failed to read file from disk: ${file.name}`);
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
    triggerToast(`Removed file: ${filename}`);
  };

  const clearAll = () => {
    if (window.confirm('Are you sure you want to clear all data and uploaded files?')) {
      setLoadedFiles([]);
      setAggregatedData([]);
      setSearchTerm('');
      triggerToast('All data cleared successfully.');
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
          triggerToast('Only CSV files are supported.');
          return;
        }
        if (loadedFiles.some(f => f.name === file.name)) {
          triggerToast(`File already uploaded: ${file.name}`);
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
      triggerToast('No data available for export.');
      return;
    }

    const getMonthsAndYears = () => {
      const list = Array.from(new Set(aggregatedData.map(r => `${r.Month}_${r.Year}`))) as string[];
      let items = list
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
      triggerToast('No time periods match the selected filters.');
      return;
    }

    const activeNats = exportNats.filter(Boolean);
    if (activeNats.length === 0) {
      triggerToast('Please select at least one nationality for export.');
      return;
    }

    if (!exportMetrics.patients && !exportMetrics.visits) {
      triggerToast('Please select at least one metric (Patients or Visits).');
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
    const h1 = ['Month', 'Medical Establishment'];
    activeNats.forEach(n => {
      const natLabel = NATIONALITIES_MAP[n]?.label || n;
      if (exportMetrics.patients && exportMetrics.visits) {
        h1.push(natLabel, '');
      } else {
        h1.push(natLabel);
      }
    });
    if (exportMetrics.patients && exportMetrics.visits) {
      h1.push('Total', '');
    } else {
      h1.push('Total');
    }
    sd.push(h1);

    // Header 2
    const h2 = ['', ''];
    activeNats.forEach(() => {
      if (exportMetrics.patients && exportMetrics.visits) {
        h2.push('Patients', 'Visits');
      } else if (exportMetrics.patients) {
        h2.push('Patients');
      } else {
        h2.push('Visits');
      }
    });
    if (exportMetrics.patients && exportMetrics.visits) {
      h2.push('Patients', 'Visits');
    } else if (exportMetrics.patients) {
      h2.push('Patients');
    } else {
      h2.push('Visits');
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
      const sr = [`Subtotal ${m.label}`, ''];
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
    sd.push(['Cumulative Institutional Totals', '']);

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
    const grow = ['Grand Total', ''];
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
    XLSX.utils.book_append_sheet(wb, ws, 'Filtered Health Summary');

    // Sheet 2: Raw data for reference
    const raw: any[][] = [['Month', 'Year', 'Establishment', 'Nationality', 'Patients', 'Visits']];
    filteredRows.forEach(r => {
      const natLabel = NATIONALITIES_MAP[r.NATIONALITY]?.label || r.NATIONALITY;
      const moLabel = MONTHS_EN[Number(r.Month)] || r.Month;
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
    XLSX.utils.book_append_sheet(wb, ws2, 'Raw Filtered Data');

    const t = new Date();
    const datestr = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    XLSX.writeFile(wb, `Dhofar_Health_Statistics_${datestr}.xlsx`);
    
    setShowExportModal(false);
    triggerToast('✓ Excel export completed successfully.');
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
    if (items.length === 1) return `${MONTHS_EN[first.month] || first.month} ${first.year}`;
    return `${MONTHS_EN[first.month] || first.month} ${first.year} to ${MONTHS_EN[last.month] || last.month} ${last.year}`;
  };

  const totalFiles = loadedFiles.length;
  const totalRecordsCount = loadedFiles.reduce((acc, curr) => acc + curr.recordsCount, 0);

  // Helper lists for dropdowns in modal
  const uniqueMonthsList = (Array.from(new Set(aggregatedData.map(r => `${r.Month}_${r.Year}`))) as string[])
    .map(m => {
      const [mo, yr] = m.split('_').map(Number);
      return { key: m, level: yr * 12 + mo, label: `${MONTHS_EN[mo] || mo} ${yr}` };
    })
    .sort((a, b) => a.level - b.level);

  const filterNationalitiesAvailable = Array.from(new Set(aggregatedData.map(r => r.NATIONALITY))).filter(Boolean) as string[];

  return (
    <div 
      className={`flex h-screen w-screen overflow-hidden font-sans select-none relative transition-colors duration-500 ${
        themePreset === 'emerald-aurora' 
          ? 'bg-[#030706] text-slate-100 selection:bg-emerald-500/30' 
          : 'bg-slate-50 dark:bg-slate-950 text-slate-800'
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Background Drag Overlay */}
      {isDragging && (
        <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-sm z-50 flex flex-col items-center justify-center text-slate-100 border-4 border-dashed border-emerald-500 m-5 rounded-3xl pointer-events-none">
          <Upload className="w-16 h-16 mb-4 animate-bounce text-emerald-500" />
          <h2 className="text-xl font-bold mb-2">Drop CSV Files Here</h2>
          <p className="text-xs text-slate-400">Interactive statistical data will be aggregated instantly</p>
        </div>
      )}

      {/* Main Grid Sidebar */}
      <Sidebar 
        activeView={activeView} 
        setView={setView} 
        loadedFiles={loadedFiles} 
        onRemoveFile={removeFile} 
        themePreset={themePreset}
        toggleThemePreset={toggleThemePreset}
      />

      {/* Frame Container */}
      <div className="flex-1 flex flex-col h-full min-w-0">
        
        {/* Topbar Layout */}
        <header className={`py-4 px-8 flex items-center justify-between shrink-0 flex-wrap gap-4 select-none border-b transition-all duration-300 ${
          themePreset === 'emerald-aurora'
            ? 'bg-[#050C0A]/90 backdrop-blur-md border-emerald-500/15 text-white'
            : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-850'
        }`}>
          <div>
            <h1 className="text-sm font-bold flex items-center gap-2 tracking-tight">
              <HeartPulse className={`w-4 h-4 ${themePreset === 'emerald-aurora' ? 'text-emerald-400' : 'text-blue-600'}`} />
              <span>Dhofar Patient Indicator Watch — Yemeni, Under Investigation & Bidoon</span>
            </h1>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 font-semibold select-all">
              {totalFiles > 0 
                ? `Active view of ${totalFiles.toLocaleString('en-US')} files — containing ${totalRecordsCount.toLocaleString('en-US')} records` 
                : 'Upload interactive CSV datasets to begin real-time telemetry analysis.'
              }
            </p>
          </div>

          {/* Search bar inside header to look native and integrated */}
          {totalFiles > 0 && (
            <div className="relative w-full max-w-xs order-last sm:order-none">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search medical establishments..."
                className={`w-full pr-3 pl-9 py-2 rounded-xl text-[11px] font-bold transition-all outline-none ${
                  themePreset === 'emerald-aurora'
                    ? 'bg-slate-900/60 border border-emerald-500/20 text-white placeholder-slate-500 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/10'
                    : 'bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 text-slate-800 dark:text-white placeholder-slate-400'
                }`}
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 bg-transparent border-none cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          {/* Action Triggers */}
          <div className="flex items-center gap-2.5">
            {/* Theme Toggle Button */}
            <button
              onClick={toggleThemePreset}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border font-bold text-xs transition-all duration-200 cursor-pointer shadow-sm ${
                themePreset === 'emerald-aurora'
                  ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/25 text-emerald-400 border-emerald-500/30 hover:from-emerald-500/30'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-250 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
              }`}
              title="Toggle theme view (Classic vs. Futuristic Emerald Aurora Space)"
            >
              <Sparkles className={`w-3.5 h-3.5 ${themePreset === 'emerald-aurora' ? 'animate-pulse text-emerald-400' : 'text-amber-500'}`} />
              <span>{themePreset === 'emerald-aurora' ? 'Emerald Aurora' : 'Classic Theme'}</span>
            </button>

            {totalFiles > 0 && (
              <>
                <button
                  onClick={clearAll}
                  className={`flex items-center gap-2 px-4.5 py-2.5 rounded-xl border transition-all text-xs font-bold cursor-pointer bg-white ${
                    themePreset === 'emerald-aurora'
                      ? 'bg-transparent border-rose-500/30 text-rose-400 hover:bg-rose-500/10'
                      : 'border-rose-100 hover:bg-rose-50/50 text-rose-600 bg-white'
                  }`}
                  title="Clear all uploaded data files"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All</span>
                </button>

                <button
                  onClick={handleExportClick}
                  className={`flex items-center gap-2 px-4.5 py-2.5 rounded-xl text-white transition-all text-xs font-bold cursor-pointer border-0 shadow-sm ${
                    themePreset === 'emerald-aurora'
                      ? 'bg-emerald-500 hover:bg-emerald-600 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                  title="Export reports into customized Excel formatting"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Export Excel</span>
                </button>
              </>
            )}

            <label 
              htmlFor="csv-uploader" 
              className={`flex items-center gap-2 px-4.5 py-2.5 rounded-xl text-white transition-all text-xs font-bold cursor-pointer border-0 shadow-sm ${
                themePreset === 'emerald-aurora'
                  ? 'bg-teal-500 hover:bg-teal-600 shadow-[0_0_15px_rgba(20,184,166,0.2)]'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload CSV</span>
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
              <div className="bg-rose-50/50 border border-rose-100 rounded-2xl p-4 text-xs text-rose-600 flex items-start gap-2.5 shadow-sm justify-between select-text animate-pulse">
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
                className={`flex flex-col items-center justify-center p-20 text-center border rounded-3xl shadow-sm max-w-2xl mx-auto mt-12 transition-all ${
                  themePreset === 'emerald-aurora'
                    ? 'bg-white border-[#cbdcd5] text-[#1c4b3d] shadow-[0_4px_22px_0_rgba(16,185,129,0.03)]'
                    : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-850'
                }`}
              >
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 border ${
                  themePreset === 'emerald-aurora'
                    ? 'bg-emerald-50 border-[#cbdcd5] text-emerald-600'
                    : 'bg-blue-500/10 dark:bg-blue-500/5 border-blue-500/20 text-blue-600'
                }`}>
                  <Upload className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-extrabold mb-2 tracking-tight">Upload Dhofar Patient Indicator Data Files</h3>
                <p className="text-xs text-slate-400 dark:text-slate-500 max-w-md leading-relaxed mb-8">
                  Import one or more database <code className="font-mono bg-slate-100 dark:bg-slate-800 text-rose-500 font-bold px-1.5 py-0.5 rounded text-[11px] border-none">.csv</code> templates tracking monthly outpatient figures, establishments, and demographic breakdowns to generate interactive clinical charts.
                </p>
                
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <label 
                    htmlFor="csv-uploader-centered" 
                    className={`flex items-center gap-2 px-6 py-3 rounded-xl text-white text-xs font-bold cursor-pointer transition-all border-0 shadow-sm ${
                      themePreset === 'emerald-aurora'
                        ? 'bg-emerald-500 hover:bg-emerald-600'
                        : 'bg-blue-600 hover:bg-blue-700'
                    }`}
                  >
                    <Upload className="w-4 h-4" />
                    <span>Select CSV Files</span>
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
                  <div className="p-8 text-center bg-amber-500/5 border border-amber-500/20 rounded-3xl text-xs font-bold text-amber-600 leading-relaxed">
                    ⚠️ No healthcare establishments match your search "<span className="underline select-text font-extrabold">{searchTerm}</span>". Try another name or clear search to reset.
                  </div>
                )}

                {/* 1. Summary KPIs row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <KPICard 
                    title="Total Beneficiary Patients" 
                    value={totalPatients.toLocaleString('en-US')} 
                    subtitle={getMonthsAndYearsString()}
                    icon={Users}
                    color={themePreset === 'emerald-aurora' ? 'text-emerald-400' : 'text-blue-600'}
                    stripeColor={themePreset === 'emerald-aurora' ? '#10B981' : '#2563EB'}
                    themePreset={themePreset}
                  />
                  <KPICard 
                    title="Total Visits Logged" 
                    value={totalVisits.toLocaleString('en-US')} 
                    subtitle={`${totalRecordsCount.toLocaleString('en-US')} lines aggregated`}
                    icon={Calendar}
                    color={themePreset === 'emerald-aurora' ? 'text-teal-400' : 'text-emerald-600'}
                    stripeColor={themePreset === 'emerald-aurora' ? '#14B8A6' : '#10B981'}
                    themePreset={themePreset}
                  />
                  <KPICard 
                    title="Medical Establishments" 
                    value={totalEsts.toLocaleString('en-US')} 
                    subtitle="Active healthcare providers"
                    icon={Building2}
                    color="text-amber-500"
                    stripeColor="#F59E0B"
                    themePreset={themePreset}
                  />
                  <KPICard 
                    title="Visits per Patient Ratio" 
                    value={visitRatio} 
                    subtitle="Average frequency index"
                    icon={Activity}
                    color="text-violet-500"
                    stripeColor="#8B5CF6"
                    themePreset={themePreset}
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
                        <DashboardView aggregatedData={filteredData} themePreset={themePreset} />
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
                        <TableView aggregatedData={filteredData} themePreset={themePreset} />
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
                        <ChartsView aggregatedData={filteredData} themePreset={themePreset} />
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
          <div className="fixed inset-0 z-50 overflow-y-auto">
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
                className={`inline-block w-full max-w-lg p-8 my-8 overflow-hidden text-left align-middle transition-all transform rounded-3xl border shadow-2xl ${
                  themePreset === 'emerald-aurora'
                    ? 'bg-[#091512] border-emerald-500/25 text-white shadow-[0_0_40px_rgba(16,185,129,0.15)]'
                    : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800'
                }`}
              >
                <div className={`flex items-center justify-between border-b pb-4 mb-6 ${
                  themePreset === 'emerald-aurora' ? 'border-emerald-500/15' : 'border-slate-100 dark:border-slate-800'
                }`}>
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-5 h-5 text-emerald-500" />
                    <h3 className="text-sm font-extrabold text-slate-950 dark:text-white tracking-tight">Configure Excel Spreadsheet Export Criteria</h3>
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
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">Export Date Range Filter</label>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <span className="block text-[10px] text-slate-400 mb-1">From Month</span>
                        <select
                          value={exportStartMonth}
                          onChange={(e) => setExportStartMonth(e.target.value)}
                          className={`w-full p-2 border rounded-xl text-xs font-semibold outline-none text-left ${
                            themePreset === 'emerald-aurora'
                              ? 'bg-slate-900 border-emerald-500/20 text-white'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white'
                          }`}
                        >
                          {uniqueMonthsList.map(m => (
                            <option key={m.key} value={m.key}>{m.label}</option>
                          ))}
                        </select>
                      </div>
                      
                      <div>
                        <span className="block text-[10px] text-slate-400 mb-1">To Month</span>
                        <select
                          value={exportEndMonth}
                          onChange={(e) => setExportEndMonth(e.target.value)}
                          className={`w-full p-2 border rounded-xl text-xs font-semibold outline-none text-left ${
                            themePreset === 'emerald-aurora'
                              ? 'bg-slate-900 border-emerald-500/20 text-white'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white'
                          }`}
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
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2.5">Required Indicators (Total Columns)</label>
                    <div className={`flex flex-wrap gap-4 p-3 rounded-2xl border ${
                      themePreset === 'emerald-aurora'
                        ? 'bg-slate-900/60 border-emerald-500/15'
                        : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800'
                    }`}>
                      <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={exportMetrics.patients}
                          onChange={(e) => setExportMetrics(prev => ({ ...prev, patients: e.target.checked }))}
                          className="rounded border-slate-350 text-emerald-600 focus:ring-emerald-500 w-4 h-4 mr-1"
                        />
                        <span>Total Beneficiary Patients</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={exportMetrics.visits}
                          onChange={(e) => setExportMetrics(prev => ({ ...prev, visits: e.target.checked }))}
                          className="rounded border-slate-350 text-emerald-600 focus:ring-emerald-500 w-4 h-4 mr-1"
                        />
                        <span>Total Detailed Visits</span>
                      </label>
                    </div>
                  </div>

                  {/* Scope 3: Nationalities checkmarks list */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">Approved Demographics for Merging</label>
                    <p className="text-[10px] text-slate-400 mb-2.5">Unselected demographics will be omitted from the exported spreadsheet values.</p>
                    <div className={`space-y-2 max-h-36 overflow-y-auto p-2 border rounded-2xl ${
                      themePreset === 'emerald-aurora' ? 'border-emerald-500/15' : 'border-slate-100 dark:border-slate-800'
                    }`}>
                      {filterNationalitiesAvailable.map(nat => {
                        const info = NATIONALITIES_MAP[nat] || { label: nat, color: '#000' };
                        const isChecked = exportNats.includes(nat);
                        return (
                          <label key={nat} className={`flex items-center justify-between p-2 rounded-xl cursor-pointer text-xs font-bold transition-colors ${
                            themePreset === 'emerald-aurora' ? 'hover:bg-emerald-500/10' : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}>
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
                              className="rounded border-slate-300 text-emerald-500 focus:ring-emerald-500 w-4 h-4"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>

                </div>

                {/* Footer and confirm buttons */}
                <div className={`mt-8 flex items-center justify-end gap-2.5 border-t pt-5 ${
                  themePreset === 'emerald-aurora' ? 'border-emerald-500/15' : 'border-slate-100 dark:border-slate-800'
                }`}>
                  <button
                    onClick={() => setShowExportModal(false)}
                    className={`px-5 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer bg-transparent ${
                      themePreset === 'emerald-aurora'
                        ? 'border-emerald-500/20 hover:bg-emerald-500/10 text-emerald-400'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={performExport}
                    className={`px-6 py-2.5 rounded-xl text-white text-xs font-extrabold transition-all border-none cursor-pointer flex items-center gap-1.5 shadow-sm ${
                      themePreset === 'emerald-aurora'
                        ? 'bg-emerald-500 hover:bg-emerald-600 shadow-[0_0_15px_rgba(16,185,129,0.3)]'
                        : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    <span>Download Excel</span>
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
            className={`fixed bottom-6 left-1/2 transform -translate-x-1/2 border rounded-2xl px-5 py-3.5 shadow-2xl flex items-center gap-3.5 z-50 text-xs font-bold ${
              themePreset === 'emerald-aurora'
                ? 'bg-[#081512] border-emerald-500/30 text-emerald-300'
                : 'bg-slate-900 border-slate-800 text-slate-100'
            }`}
          >
            <div className={`w-2.5 h-2.5 rounded-full animate-ping shrink-0 ${
              themePreset === 'emerald-aurora' ? 'bg-emerald-400' : 'bg-emerald-500'
            }`} />
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
