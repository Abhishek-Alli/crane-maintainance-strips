import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { smsAPI } from '../../services/api';
import {
  CASTER_SHEETS, CASTER_MOTOR_CHECKS, isBadCasterCheck,
  casterBack, isOverMax, emptyCasterForm, emptyMotorReading,
} from './casterMotorConfig';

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
  const [openRemarks, setOpenRemarks] = useState({});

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
          const checks = {};
          CASTER_MOTOR_CHECKS.forEach((c) => {
            const row = r.checks?.[c.key] || {};
            checks[c.key] = { value: row.value || '', remark: row.remark || '' };
          });
          readings[m.key] = {
            r: r.r ?? '',
            y: r.y ?? '',
            b: r.b ?? '',
            checks,
            remark: r.remark || '',
          };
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
    setForm((f) => ({ ...f, readings: { ...f.readings, [key]: { ...(f.readings[key] || emptyMotorReading()), ...patch } } }));
  const setCheck = (motorKey, checkKey, patch) =>
    setForm((f) => {
      const r = f.readings[motorKey] || emptyMotorReading();
      return {
        ...f,
        readings: {
          ...f.readings,
          [motorKey]: { ...r, checks: { ...r.checks, [checkKey]: { ...r.checks[checkKey], ...patch } } },
        },
      };
    });

  const currentMotor = sheet.motors[motorIdx];
  const currentRow = form.readings[currentMotor?.key] || emptyMotorReading();
  const isOver = currentMotor ? isOverMax(currentMotor, currentRow) : false;
  const filledCount = sheet.motors.filter((m) => {
    const r = form.readings[m.key];
    return r && (r.r !== '' || r.y !== '' || r.b !== '');
  }).length;
  const overList = sheet.motors.filter((m) => isOverMax(m, form.readings[m.key]));

  const goToMotor = (idx) => {
    setMotorIdx(Math.max(0, Math.min(idx, sheet.motors.length - 1)));
    setOpenRemarks({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNext = () => {
    if (motorIdx < sheet.motors.length - 1) goToMotor(motorIdx + 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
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
  const motorFilled = (m) => {
    const r = form.readings[m.key];
    return r && (r.r !== '' || r.y !== '' || r.b !== '');
  };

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
                {i + 1}. {m.label}{motorFilled(m) ? ' ✓' : ''}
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

            {/* R / Y / B current */}
            <div className="mb-4">
              <p className="text-xs font-bold text-amber-800 uppercase tracking-wide mb-2">Current (A) *</p>
              <div className="grid grid-cols-3 gap-3">
                {[['r', 'R'], ['y', 'Y'], ['b', 'B']].map(([k, lbl]) => (
                  <div key={k}>
                    <label className="block text-xs font-semibold text-gray-600 mb-1 text-center">{lbl}</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      inputMode="decimal"
                      value={currentRow[k]}
                      onChange={(e) => setReading(currentMotor.key, { [k]: e.target.value })}
                      className={`${inputCls} text-center text-base ${isOver ? 'border-red-400' : ''}`}
                      placeholder="0.0"
                    />
                  </div>
                ))}
              </div>
              {isOver && (
                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-xs font-bold text-red-700 mb-2">
                    ⚠ ALERT: Current above max {currentMotor.max} A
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

            {/* OKAY / NOT OKAY checks */}
            <div className="space-y-3">
              {CASTER_MOTOR_CHECKS.map((c) => {
                const row = currentRow.checks?.[c.key] || { value: '', remark: '' };
                const bad = isBadCasterCheck(c, row.value);
                const remarkOpen = openRemarks[c.key];
                return (
                  <div key={c.key} className={`rounded-lg border ${bad ? 'border-red-200 bg-red-50/50' : 'border-gray-200 bg-gray-50'}`}>
                    <div className="px-3 py-2 bg-gray-100 rounded-t-lg border-b border-gray-200">
                      <p className="text-xs font-bold text-gray-700 uppercase tracking-wide">{c.label} *</p>
                    </div>
                    <div className="px-3 py-3 space-y-2">
                      <div className="flex flex-wrap gap-2">
                        {c.options.map((opt) => {
                          const selected = row.value === opt;
                          const isBad = isBadCasterCheck(c, opt);
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setCheck(currentMotor.key, c.key, { value: selected ? '' : opt })}
                              className={`px-5 py-2 rounded-lg text-sm font-semibold border ${
                                selected
                                  ? isBad
                                    ? 'bg-red-600 text-white border-red-600'
                                    : 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-white text-gray-700 border-gray-300 hover:border-amber-300'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {!bad && (
                        <button
                          type="button"
                          onClick={() => setOpenRemarks((o) => ({ ...o, [c.key]: !o[c.key] }))}
                          className="text-xs text-gray-400 hover:text-amber-600 flex items-center gap-1"
                        >
                          REMARK {remarkOpen || row.remark ? '▴' : '▾'}
                        </button>
                      )}
                      {(bad || remarkOpen || row.remark) && (
                        <input
                          type="text"
                          value={row.remark}
                          onChange={(e) => setCheck(currentMotor.key, c.key, { remark: e.target.value })}
                          className={inputCls}
                          placeholder="Remark"
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Per-motor remark (if not over-max already shown) */}
            {!isOver && (
              <div className="mt-4">
                <label className="block text-xs font-semibold text-gray-600 mb-1">Remark (if any)</label>
                <input
                  type="text"
                  value={currentRow.remark}
                  onChange={(e) => setReading(currentMotor.key, { remark: e.target.value })}
                  className={inputCls}
                  placeholder="Optional remark"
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

        {/* Navigation */}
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
