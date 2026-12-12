import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { smsAPI } from '../../services/api';
import { isWithinEditWindow, editWindowLabel } from '../../utils/editWindow';
import { formatDate } from './eotCraneConfig';
import { CASTER_SHEETS, CASTER_MOTOR_CHECKS, isOverMax } from './casterMotorConfig';

export default function CasterMotorView() {
  const { sheet: sheetKey, id } = useParams();
  const sheet = CASTER_SHEETS[sheetKey];
  if (!sheet) return <Navigate to="/sms/electrical" replace />;
  return <CasterMotorViewInner key={`${sheetKey}-${id}`} sheetKey={sheetKey} sheet={sheet} id={id} />;
}

function CasterMotorViewInner({ sheetKey, sheet, id }) {
  const navigate = useNavigate();
  const base = `/sms/caster-motor/${sheetKey}`;
  const [log, setLog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    smsAPI.getCasterMotorById(sheetKey, id)
      .then((res) => setLog(res?.data || res))
      .catch(() => {
        toast.error('Failed to load checklist');
        navigate(`${base}/history`);
      })
      .finally(() => setLoading(false));
  }, [sheetKey, id, navigate, base]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await smsAPI.deleteCasterMotor(sheetKey, id);
      toast.success('Checklist deleted');
      navigate(`${base}/history`);
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Failed to delete');
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-amber-600" />
      </div>
    );
  }
  if (!log) return null;

  const canModify = log.can_modify ?? isWithinEditWindow(log.created_at);
  const readings = log.readings || {};
  const overCount = sheet.motors.filter((m) => isOverMax(m, readings[m.key])).length;

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6">
      <div className="max-w-4xl mx-auto">
        <button type="button" onClick={() => navigate(`${base}/history`)} className="text-sm text-gray-500 hover:text-gray-700 mb-1">
          ← Back to History
        </button>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{sheet.label}</h1>
            <p className="text-sm text-gray-500 mt-1">{formatDate(log.report_date)}</p>
            <p className="text-xs text-gray-400 mt-1">
              Recorded by {log.recorded_by || '—'} · Filled by {log.filled_by_name || '—'} · Edit window: {editWindowLabel(log.created_at)}
            </p>
          </div>
          {canModify && (
            <div className="flex gap-2">
              <button type="button" onClick={() => navigate(`${base}/${id}/edit`)} className="px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-semibold hover:bg-amber-700">Edit</button>
              <button type="button" onClick={() => setConfirmDelete(true)} className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700">Delete</button>
            </div>
          )}
        </div>

        {overCount > 0 && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-800">
            ⚠ {overCount} motor{overCount > 1 ? 's' : ''} above max current
          </div>
        )}

        <div className="space-y-4 mb-5">
          {sheet.motors.map((m, i) => {
            const r = readings[m.key] || {};
            const over = isOverMax(m, r);
            const hasAny = r.r !== '' || r.y !== '' || r.b !== '';
            return (
              <div key={m.key} className={`bg-white rounded-xl border shadow-sm p-4 ${over ? 'border-red-300' : 'border-gray-200'}`}>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <span className="text-xs text-gray-400 mr-2">{i + 1}.</span>
                    <span className="font-bold text-gray-900">{m.label}</span>
                    <span className="ml-2 text-xs text-gray-500">{m.hp} HP · Max {m.max} A</span>
                  </div>
                  {over && <span className="text-xs font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded">⚠ Above Max</span>}
                </div>
                {/* R/Y/B */}
                <div className="grid grid-cols-3 gap-2 mb-3">
                  {[['r', 'R'], ['y', 'Y'], ['b', 'B']].map(([k, lbl]) => {
                    const val = r[k];
                    const valOver = val !== '' && val !== undefined && Number.isFinite(Number(val)) && Number(val) > m.max;
                    return (
                      <div key={k} className={`rounded-lg px-3 py-2 text-center ${valOver ? 'bg-red-50 border border-red-200' : 'bg-gray-50 border border-gray-200'}`}>
                        <p className="text-xs text-gray-500 font-semibold mb-1">{lbl}</p>
                        <p className={`text-sm font-bold ${valOver ? 'text-red-700' : 'text-gray-900'}`}>
                          {val !== '' && val !== undefined ? `${valOver ? '▲ ' : ''}${val}` : '—'}
                        </p>
                      </div>
                    );
                  })}
                </div>
                {/* Checks */}
                {CASTER_MOTOR_CHECKS.map((c) => {
                  const row = r.checks?.[c.key] || {};
                  const bad = row.value && row.value !== c.options[0];
                  return (
                    <div key={c.key} className="flex items-center justify-between py-1 border-t border-gray-100 first:border-0">
                      <span className="text-xs text-gray-600">{c.label}</span>
                      <div className="flex items-center gap-2">
                        {row.value ? (
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded ${bad ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                            {row.value}
                          </span>
                        ) : <span className="text-xs text-gray-400">—</span>}
                        {row.remark && <span className="text-xs text-gray-500 italic">{row.remark}</span>}
                      </div>
                    </div>
                  );
                })}
                {r.remark && !over && (
                  <p className="mt-2 text-xs text-gray-500 italic border-t border-gray-100 pt-2">Remark: {r.remark}</p>
                )}
                {over && r.remark && (
                  <p className="mt-2 text-xs text-red-700 italic border-t border-red-100 pt-2">Remark: {r.remark}</p>
                )}
                {!hasAny && <p className="text-xs text-gray-400 italic">Not filled</p>}
              </div>
            );
          })}
        </div>

        {log.remark && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
            <p className="text-[11px] font-semibold text-gray-500 uppercase">Remark</p>
            <p className="text-sm text-gray-900 mt-1 whitespace-pre-wrap">{log.remark}</p>
          </div>
        )}
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Delete checklist?</h3>
            <p className="text-sm text-gray-600 mb-4">This cannot be undone.</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmDelete(false)} className="px-4 py-2 border border-gray-300 rounded-lg text-sm">Cancel</button>
              <button type="button" disabled={deleting} onClick={handleDelete} className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold disabled:opacity-50">
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
