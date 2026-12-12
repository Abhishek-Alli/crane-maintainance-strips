import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { smsAPI } from '../../services/api';
import { CASTER_SHEETS, casterBack, isOverMax, emptyCasterForm } from './casterMotorConfig';

const inputCls =
  'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400';

const loggedInUsername = () => {
  try {
    return JSON.parse(localStorage.getItem('user'))?.username || '';
  } catch {
    return '';
  }
};

export default function CasterMotorForm() {
  const { sheet: sheetKey, id: editId } = useParams();
  const sheet = CASTER_SHEETS[sheetKey];
  if (!sheet) return <Navigate to="/sms/electrical" replace />;
  return <CasterMotorFormInner key={`${sheetKey}-${editId || 'new'}`} sheetKey={sheetKey} sheet={sheet} editId={editId} />;
}

function CasterMotorFormInner({ sheetKey, sheet, editId }) {
  const isEdit = Boolean(editId);
  const navigate = useNavigate();
  const base = `/sms/caster-motor/${sheetKey}`;
  const [form, setForm] = useState(() => ({ ...emptyCasterForm(sheet), recorded_by: isEdit ? '' : loggedInUsername() }));
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [motorIdx, setMotorIdx] = useState(0);

  useEffect(() => {
    if (!editId) return;
    smsAPI.getCasterMotorById(sheetKey, editId)
      .then((res) => {
        const d = res?.data || res;
        if (!d?.can_modify) {
          toast.error('Edit window expired (10 hours)');
          navigate(`${base}/${editId}`);
          return;
        }
        const empty = emptyCasterForm(sheet);
        const readings = {};
        sheet.motors.forEach((m) => {
          const r = d.readings?.[m.key] || {};
          readings[m.key] = { value: r.value ?? '', remark: r.remark || '' };
        });
        setForm({
          ...empty,
          report_date: String(d.report_date || '').slice(0, 10),
          recorded_by: d.recorded_by || '',
          readings,
          remark: d.remark || '',
        });
      })
      .catch(() => {
        toast.error('Failed to load checklist');
        navigate(`${base}/history`);
      })
      .finally(() => setLoading(false));
  }, [editId, navigate, sheetKey, sheet, base]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setReading = (key, patch) =>
    setForm((f) => ({ ...f, readings: { ...f.readings, [key]: { ...f.readings[key], ...patch } } }));

  const currentMotor = sheet.motors[motorIdx];
  const currentRow = form.readings[currentMotor?.key] || { value: '', remark: '' };
  const isOver = currentMotor ? isOverMax(currentMotor, currentRow.value) : false;
  const filledCount = sheet.motors.filter((m) => form.readings[m.key]?.value !== '').length;
  const overList = sheet.motors.filter((m) => isOverMax(m, form.readings[m.key]?.value));

  const goToMotor = (idx) => {
    setMotorIdx(Math.max(0, Math.min(idx, sheet.motors.length - 1)));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNext = () => {
    if (isOver && !currentRow.remark.trim()) {
      return toast.error('Current is above max — enter a remark before proceeding');
    }
    if (motorIdx < sheet.motors.length - 1) {
      goToMotor(motorIdx + 1);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const missing = overList.find((m) => !form.readings[m.key].remark.trim());
    if (missing) return toast.error(`${missing.label}: current is above max — enter a remark`);
    setSaving(true);
    try {
      if (isEdit) {
        await smsAPI.updateCasterMotor(sheetKey, editId, form);
        toast.success('Checklist updated');
        navigate(`${base}/${editId}`);
      } else {
        const res = await smsAPI.createCasterMotor(sheetKey, form);
        toast.success('Checklist saved');
        const id = res?.data?.id;
        navigate(id ? `${base}/${id}` : `${base}/history`);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save checklist');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-amber-600" />
      </div>
    );
  }

  const isLastMotor = motorIdx === sheet.motors.length - 1;

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6">
      <form onSubmit={handleSubmit} className="max-w-2xl mx-auto">

        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <button type="button" onClick={() => navigate(casterBack(sheetKey))} className="text-sm text-gray-500 hover:text-gray-700 mb-1">
              ← Back
            </button>
            <h1 className="text-2xl font-bold text-gray-900">{isEdit ? 'Edit ' : ''}{sheet.label}</h1>
            <p className="text-sm text-gray-500 mt-1">Motor current check</p>
          </div>
          <Link to={`${base}/history`} className="text-sm font-semibold text-amber-700 hover:opacity-80 shrink-0">
            History →
          </Link>
        </div>

        {/* Date + Recorded By */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 mb-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Date *</label>
            <input type="date" value={form.report_date} onChange={(e) => set({ report_date: e.target.value })} className={inputCls} required />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Recorded By *</label>
            <input type="text" value={form.recorded_by} onChange={(e) => set({ recorded_by: e.target.value })} className={inputCls} required />
          </div>
        </div>

        {/* Progress */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-gray-500 font-medium">Motor {motorIdx + 1} of {sheet.motors.length}</span>
            <span className="text-xs text-gray-500">{filledCount} filled</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-1.5">
            <div
              className="bg-amber-500 h-1.5 rounded-full transition-all"
              style={{ width: `${((motorIdx + 1) / sheet.motors.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Motor Dropdown */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 mb-4">
          <label className="block text-xs font-semibold text-gray-600 mb-1">Select Motor *</label>
          <select
            value={motorIdx}
            onChange={(e) => goToMotor(Number(e.target.value))}
            className={inputCls}
          >
            {sheet.motors.map((m, i) => (
              <option key={m.key} value={i}>
                {i + 1}. {m.label}
                {form.readings[m.key]?.value !== '' ? ' ✓' : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Current Motor Card */}
        {currentMotor && (
          <div className={`bg-white rounded-xl border shadow-sm p-5 mb-4 ${isOver ? 'border-red-300' : 'border-gray-200'}`}>
            <div className="mb-4">
              <h2 className="text-lg font-bold text-gray-900">{currentMotor.label}</h2>
              <div className="flex gap-4 mt-1">
                <span className="text-xs text-gray-500">{currentMotor.hp} HP</span>
                <span className="text-xs text-gray-500">Max: {currentMotor.max} A</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Current (A) *</label>
              <input
                type="number"
                step="any"
                min="0"
                inputMode="decimal"
                value={currentRow.value}
                onChange={(e) => setReading(currentMotor.key, { value: e.target.value })}
                className={`${inputCls} text-lg ${isOver ? 'border-red-500 text-red-700 font-bold focus:ring-red-400' : ''}`}
                placeholder="Enter current reading"
                autoFocus
              />
            </div>

            {isOver && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-xs font-bold text-red-700 mb-2">
                  ⚠ ALERT: {currentRow.value} A is above max {currentMotor.max} A
                </p>
                <input
                  type="text"
                  value={currentRow.remark}
                  onChange={(e) => setReading(currentMotor.key, { remark: e.target.value })}
                  className={inputCls}
                  placeholder="Remark / action taken (required)"
                />
              </div>
            )}
          </div>
        )}

        {/* Overall remark — show on last motor */}
        {isLastMotor && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 mb-4">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Overall Remark (if any)</label>
            <textarea rows={3} value={form.remark} onChange={(e) => set({ remark: e.target.value })} className={inputCls} />
          </div>
        )}

        {/* Over-max summary */}
        {overList.length > 0 && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span className="font-bold">⚠ {overList.length} motor{overList.length > 1 ? 's' : ''} above max:</span>{' '}
            {overList.map((m) => m.label).join(', ')}
          </div>
        )}

        {/* Navigation buttons */}
        <div className="flex gap-3">
          {motorIdx > 0 && (
            <button
              type="button"
              onClick={() => goToMotor(motorIdx - 1)}
              className="flex-1 px-4 py-3 border border-gray-300 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              ← Previous
            </button>
          )}
          {!isLastMotor ? (
            <button
              type="button"
              onClick={handleNext}
              className="flex-1 px-4 py-3 bg-amber-600 text-white rounded-xl text-sm font-semibold hover:bg-amber-700"
            >
              Next →
            </button>
          ) : (
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-3 bg-amber-600 text-white rounded-xl text-sm font-semibold hover:bg-amber-700 disabled:opacity-50"
            >
              {saving ? 'Saving…' : isEdit ? 'Update' : 'Save Checklist'}
            </button>
          )}
        </div>

      </form>
    </div>
  );
}
