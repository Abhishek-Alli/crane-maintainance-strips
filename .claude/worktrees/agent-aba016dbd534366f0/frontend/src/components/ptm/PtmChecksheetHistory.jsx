import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ptmAPI } from '../../services/api';

export default function PtmChecksheetHistory() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);
  const [logDetail, setLogDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await ptmAPI.getLogs({ date_from: dateFrom || undefined, date_to: dateTo || undefined, limit: 100 });
      setLogs(res.data || []);
    } catch {
      toast.error('Failed to load logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLogs(); }, []);

  const viewLog = async (id) => {
    setSelectedLog(id);
    setLogDetail(null);
    setDetailLoading(true);
    try {
      const res = await ptmAPI.getLogById(id);
      setLogDetail(res.data);
    } catch {
      toast.error('Failed to load log detail');
    } finally {
      setDetailLoading(false);
    }
  };

  const fmt = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-blue-800">PTM Checksheet History</h1>
          <p className="text-gray-500 text-sm mt-1">View all submitted checksheets</p>
        </div>
        <Link to="/ptm/checksheet/new" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
          + New
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 mb-5 flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">From</label>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">To</label>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
        </div>
        <button onClick={fetchLogs} className="bg-blue-600 text-white px-4 py-1.5 rounded-lg text-sm hover:bg-blue-700">Filter</button>
        <button onClick={() => { setDateFrom(''); setDateTo(''); setTimeout(fetchLogs, 50); }} className="border border-gray-300 text-gray-600 px-4 py-1.5 rounded-lg text-sm hover:bg-gray-50">Clear</button>
      </div>

      <div className="flex gap-5">
        {/* Log list */}
        <div className="flex-1 min-w-0">
          {loading ? (
            <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
          ) : logs.length === 0 ? (
            <div className="text-center py-10 text-gray-500">No checksheets found</div>
          ) : (
            <div className="space-y-2">
              {logs.map(log => (
                <div
                  key={log.id}
                  onClick={() => viewLog(log.id)}
                  className={`cursor-pointer rounded-xl border px-4 py-3 transition-all ${selectedLog === log.id ? 'border-blue-400 bg-blue-50' : 'border-gray-200 bg-white hover:border-blue-200'}`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-medium text-gray-800">{log.template_name}</span>
                      <span className={`ml-2 text-xs px-2 py-0.5 rounded-full
                        ${log.template_type === 'dc-motor' ? 'bg-blue-100 text-blue-700' :
                          log.template_type === 'mechanical' ? 'bg-emerald-100 text-emerald-700' :
                          'bg-purple-100 text-purple-700'}`}>
                        {log.template_type}
                      </span>
                    </div>
                    {parseInt(log.not_ok_count) > 0 && (
                      <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium">
                        {log.not_ok_count} NOT OK
                      </span>
                    )}
                  </div>
                  <div className="flex gap-3 mt-1 text-xs text-gray-500">
                    <span>{fmt(log.log_date)}</span>
                    {log.shift && <span>Shift {log.shift}</span>}
                    <span>{log.filled_by_name}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Detail panel */}
        {selectedLog && (
          <div className="w-80 bg-white rounded-xl border border-gray-200 shadow-sm p-4 self-start sticky top-20 max-h-[calc(100vh-8rem)] overflow-y-auto">
            {detailLoading ? (
              <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" /></div>
            ) : logDetail ? (
              <>
                <h3 className="font-bold text-gray-800 mb-1">{logDetail.template_name}</h3>
                <p className="text-xs text-gray-500 mb-3">{fmt(logDetail.log_date)}{logDetail.shift ? ` · Shift ${logDetail.shift}` : ''} · {logDetail.filled_by_name}</p>
                {logDetail.remark && <p className="text-sm text-gray-600 italic mb-3">"{logDetail.remark}"</p>}

                <div className="space-y-2">
                  {(logDetail.entries || []).map(entry => (
                    <div key={entry.id} className={`rounded-lg p-2 text-xs ${entry.status === 'NOT_OK' ? 'bg-red-50 border border-red-200' : entry.status === 'OK' ? 'bg-emerald-50' : 'bg-gray-50'}`}>
                      <div className="font-medium text-gray-800">{entry.item_name}</div>
                      {entry.status && <span className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-xs font-bold ${entry.status === 'OK' ? 'bg-emerald-200 text-emerald-800' : 'bg-red-200 text-red-800'}`}>{entry.status}</span>}
                      {entry.value_text && <div className="mt-0.5 text-gray-600">Value: {entry.value_text}</div>}
                      {entry.remark && <div className="mt-0.5 text-red-700">Remark: {entry.remark}</div>}
                      {entry.action_taken && <div className="mt-0.5 text-blue-700">Action: {entry.action_taken}</div>}
                    </div>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
