import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ptmAPI } from '../../services/api';

// Autocomplete for breakdown reason (portal-based to escape overflow:hidden parents)
function ReasonAutocomplete({ value, onChange }) {
  const [suggestions, setSuggestions] = useState([]);
  const [rect, setRect] = useState(null);
  const debounceRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const hide = (e) => { if (inputRef.current && !inputRef.current.contains(e.target)) setRect(null); };
    document.addEventListener('mousedown', hide);
    return () => document.removeEventListener('mousedown', hide);
  }, []);

  const handleChange = (val) => {
    onChange(val);
    clearTimeout(debounceRef.current);
    if (!val.trim()) { setSuggestions([]); setRect(null); return; }
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await ptmAPI.getBreakdownReasons(val);
        const list = res.reasons || [];
        setSuggestions(list);
        if (list.length > 0 && inputRef.current) setRect(inputRef.current.getBoundingClientRect());
        else setRect(null);
      } catch {}
    }, 250);
  };

  const pick = (r) => { onChange(r); setSuggestions([]); setRect(null); };

  const dropdown = rect && suggestions.length > 0 && createPortal(
    <ul style={{ position: 'fixed', top: rect.bottom + 2, left: rect.left, width: rect.width, zIndex: 999999, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,0.15)', maxHeight: 220, overflowY: 'auto', margin: 0, padding: 0, listStyle: 'none' }}>
      {suggestions.map((r, i) => (
        <li key={i} onMouseDown={e => { e.preventDefault(); pick(r); }} style={{ padding: '9px 14px', fontSize: 13, cursor: 'pointer', borderBottom: '1px solid #f3f4f6', color: '#374151' }} onMouseEnter={e => e.currentTarget.style.background = '#eff6ff'} onMouseLeave={e => e.currentTarget.style.background = '#fff'}>{r}</li>
      ))}
    </ul>,
    document.body
  );

  return (
    <>
      <input ref={inputRef} type="text" value={value} onChange={e => handleChange(e.target.value)} onFocus={() => { if (suggestions.length > 0 && inputRef.current) setRect(inputRef.current.getBoundingClientRect()); }} placeholder="Type reason..." className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
      {dropdown}
    </>
  );
}

const TIME_SLOTS = [
  '08:00-09:00','09:00-10:00','10:00-11:00','11:00-12:00',
  '12:00-13:00','13:00-14:00','14:00-15:00','15:00-16:00',
  '16:00-17:00','17:00-18:00','18:00-19:00','19:00-20:00',
  '20:00-21:00','21:00-22:00','22:00-23:00','23:00-00:00',
  '00:00-01:00','01:00-02:00','02:00-03:00','03:00-04:00',
  '04:00-05:00','05:00-06:00','06:00-07:00','07:00-08:00',
];

const BREAKDOWN_TYPES = [
  'Mill Breakdown',
  'Mechanical Breakdown',
  'Electrical Breakdown',
  'RHF Breakdown',
  'Mill Maintenance',
  '132 KV Breakdown',
  'RHF Low Temperature',
  'Cold, CCM Chilli & Piping Breakdown',
  'CCM Heat Over',
  'Other',
  'Contractor Mistake',
];

const SIZE_OPTIONS = ['12MM', '16MM', '20MM', '25MM', '32MM'];

const emptyEntry = () => ({ breakdown_type: '', breakdown_minutes: '', breakdown_reason: '' });

const initSlots = () =>
  TIME_SLOTS.map((label, i) => ({
    slot_label: label,
    slot_order: i + 1,
    miss_roll: '',
    entries: [emptyEntry()],
  }));

const sumByType = (slots, type) =>
  slots.flatMap(s => s.entries)
    .filter(e => e.breakdown_type === type)
    .reduce((acc, e) => acc + (parseInt(e.breakdown_minutes) || 0), 0);

const calcSummary = (slots) => {
  const mill  = sumByType(slots, 'Mill Breakdown');
  const mech  = sumByType(slots, 'Mechanical Breakdown');
  const elec  = sumByType(slots, 'Electrical Breakdown');
  const rhf   = sumByType(slots, 'RHF Breakdown');
  const tmt   = mill + mech + elec + rhf;
  const maint = sumByType(slots, 'Mill Maintenance');
  const kv132 = sumByType(slots, '132 KV Breakdown');
  const rhfLow = sumByType(slots, 'RHF Low Temperature');
  const cold  = sumByType(slots, 'Cold, CCM Chilli & Piping Breakdown');
  const ccm   = sumByType(slots, 'CCM Heat Over');
  const other = sumByType(slots, 'Other');
  const cont  = sumByType(slots, 'Contractor Mistake');
  const total = tmt + maint + kv132 + rhfLow + cold + ccm + other + cont;
  return { mill, mech, elec, rhf, tmt, maint, kv132, rhfLow, cold, ccm, other, cont, total };
};

export default function PtmBreakdownForm() {
  const navigate = useNavigate();
  const [logDate, setLogDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [size, setSize] = useState('');
  const [slots, setSlots] = useState(initSlots);
  const [submitting, setSubmitting] = useState(false);
  const [expandedSlots, setExpandedSlots] = useState(new Set());

  const summary = calcSummary(slots);
  const totalMissRoll = slots.reduce((a, s) => a + (parseInt(s.miss_roll) || 0), 0);

  const updateSlot = (idx, field, val) => {
    setSlots(prev => prev.map((s, i) => i === idx ? { ...s, [field]: val } : s));
  };

  const updateEntry = (slotIdx, entryIdx, field, val) => {
    setSlots(prev => prev.map((s, i) => {
      if (i !== slotIdx) return s;
      const entries = s.entries.map((e, j) => j === entryIdx ? { ...e, [field]: val } : e);
      return { ...s, entries };
    }));
  };

  const addEntry = (slotIdx) => {
    setSlots(prev => prev.map((s, i) => i === slotIdx ? { ...s, entries: [...s.entries, emptyEntry()] } : s));
  };

  const removeEntry = (slotIdx, entryIdx) => {
    setSlots(prev => prev.map((s, i) => {
      if (i !== slotIdx) return s;
      const entries = s.entries.filter((_, j) => j !== entryIdx);
      return { ...s, entries: entries.length ? entries : [emptyEntry()] };
    }));
  };

  const toggleExpand = (idx) => {
    setExpandedSlots(prev => {
      const s = new Set(prev);
      s.has(idx) ? s.delete(idx) : s.add(idx);
      return s;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!logDate) return toast.error('Date is required');
    setSubmitting(true);
    try {
      await ptmAPI.createBreakdownLog({ log_date: logDate, size: size || null, slots });
      toast.success('Breakdown report submitted');
      navigate('/ptm/checksheet/history');
    } catch (err) {
      toast.error(err?.message || 'Failed to submit');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-blue-800">PTM Breakdown Report</h1>
        <p className="text-gray-500 text-sm mt-1">Record breakdown events for each time slot</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Header */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
              <input type="date" value={logDate} onChange={e => setLogDate(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Size</label>
              <select value={size} onChange={e => setSize(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400">
                <option value="">-- Select --</option>
                {SIZE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="bg-blue-50 rounded-xl border border-blue-200 p-4">
          <h3 className="font-semibold text-blue-800 mb-2">Summary (minutes)</h3>
          <div className="grid grid-cols-3 gap-2 text-sm sm:grid-cols-4">
            {[
              ['Mill', summary.mill], ['Mech', summary.mech], ['Elec', summary.elec],
              ['RHF', summary.rhf], ['TMT Total', summary.tmt], ['Maintenance', summary.maint],
              ['132 KV', summary.kv132], ['RHF Low Temp', summary.rhfLow], ['Cold/CCM', summary.cold],
              ['CCM Heat', summary.ccm], ['Other', summary.other], ['Contractor', summary.cont],
            ].map(([label, val]) => (
              <div key={label} className="bg-white rounded-lg px-3 py-2 text-center shadow-sm">
                <div className="text-xs text-gray-500">{label}</div>
                <div className={`font-bold ${val > 0 ? 'text-red-600' : 'text-gray-400'}`}>{val}</div>
              </div>
            ))}
            <div className="bg-blue-700 text-white rounded-lg px-3 py-2 text-center shadow-sm">
              <div className="text-xs opacity-80">TOTAL</div>
              <div className="font-bold text-lg">{summary.total}</div>
            </div>
          </div>
          <div className="mt-2 text-sm text-blue-700">Total Miss Roll: <strong>{totalMissRoll}</strong></div>
        </div>

        {/* Slots */}
        <div className="space-y-2">
          {slots.map((slot, slotIdx) => {
            const hasData = slot.miss_roll || slot.entries.some(e => e.breakdown_type || e.breakdown_minutes);
            const isOpen = expandedSlots.has(slotIdx) || hasData;
            const slotTotal = slot.entries.reduce((a, e) => a + (parseInt(e.breakdown_minutes) || 0), 0);

            return (
              <div key={slotIdx} className={`bg-white rounded-xl border ${hasData ? 'border-orange-300' : 'border-gray-200'} shadow-sm overflow-hidden`}>
                <button type="button" onClick={() => toggleExpand(slotIdx)} className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-semibold text-gray-700">{slot.slot_label}</span>
                    {hasData && <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">{slotTotal} min</span>}
                    {slot.miss_roll && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">MR: {slot.miss_roll}</span>}
                  </div>
                  <svg className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 border-t border-gray-100">
                    <div className="mt-3 mb-3">
                      <label className="block text-xs font-medium text-gray-600 mb-1">Miss Roll</label>
                      <input type="number" min="0" value={slot.miss_roll} onChange={e => updateSlot(slotIdx, 'miss_roll', e.target.value)} className="w-24 border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="0" />
                    </div>

                    <div className="space-y-3">
                      {slot.entries.map((entry, entryIdx) => (
                        <div key={entryIdx} className="grid grid-cols-1 gap-2 bg-gray-50 rounded-lg p-3 sm:grid-cols-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Type</label>
                            <select value={entry.breakdown_type} onChange={e => updateEntry(slotIdx, entryIdx, 'breakdown_type', e.target.value)} className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                              <option value="">-- Select --</option>
                              {BREAKDOWN_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Minutes</label>
                            <input type="number" min="0" max="60" value={entry.breakdown_minutes} onChange={e => updateEntry(slotIdx, entryIdx, 'breakdown_minutes', e.target.value)} className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="0" />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Reason</label>
                            <div className="flex gap-1">
                              <div className="flex-1">
                                <ReasonAutocomplete value={entry.breakdown_reason} onChange={val => updateEntry(slotIdx, entryIdx, 'breakdown_reason', val)} />
                              </div>
                              {slot.entries.length > 1 && (
                                <button type="button" onClick={() => removeEntry(slotIdx, entryIdx)} className="text-red-400 hover:text-red-600 px-1">×</button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <button type="button" onClick={() => addEntry(slotIdx)} className="mt-2 text-xs text-blue-600 hover:text-blue-800 font-medium">+ Add entry</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button type="submit" disabled={submitting} className="w-full bg-blue-600 text-white rounded-xl py-3 font-semibold text-lg hover:bg-blue-700 disabled:opacity-50 transition-colors shadow">
          {submitting ? 'Submitting...' : 'Submit Breakdown Report'}
        </button>
      </form>
    </div>
  );
}
