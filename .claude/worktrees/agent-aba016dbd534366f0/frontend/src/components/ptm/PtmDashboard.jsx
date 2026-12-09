import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ptmAPI } from '../../services/api';

export default function PtmDashboard() {
  const [stats, setStats] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([ptmAPI.getDashboard(), ptmAPI.getTemplates()])
      .then(([sRes, tRes]) => {
        setStats(sRes.data);
        setTemplates(tRes.data || []);
      })
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
    </div>
  );

  const cards = [
    { label: 'Active Templates', value: stats?.active_templates ?? '-', color: 'bg-blue-500', icon: '📋' },
    { label: 'Logs Filled Today', value: stats?.logs_today ?? '-', color: 'bg-emerald-500', icon: '✅' },
    { label: 'NOT OK This Month', value: stats?.not_ok_this_month ?? '-', color: 'bg-red-500', icon: '⚠️' },
    { label: 'Breakdown Min (Month)', value: stats?.breakdown_minutes_this_month ?? '-', color: 'bg-orange-500', icon: '🔧' },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-blue-800">PTM Checksheets</h1>
        <p className="text-gray-500 text-sm mt-1">Pipe Tube Mill — Dashboard</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-4 mb-8 sm:grid-cols-4">
        {cards.map((c, i) => (
          <div key={i} className={`${c.color} text-white rounded-xl p-4 shadow`}>
            <div className="text-2xl mb-1">{c.icon}</div>
            <div className="text-3xl font-bold">{c.value}</div>
            <div className="text-xs mt-1 opacity-90">{c.label}</div>
          </div>
        ))}
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 mb-8">
        <Link to="/ptm/checksheet/new" className="flex items-center gap-3 bg-blue-600 text-white rounded-xl px-5 py-4 hover:bg-blue-700 shadow transition-colors">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          <span className="font-semibold">Fill Checksheet</span>
        </Link>
        <Link to="/ptm/checksheet/history" className="flex items-center gap-3 bg-white text-blue-700 border border-blue-200 rounded-xl px-5 py-4 hover:bg-blue-50 shadow transition-colors">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
          <span className="font-semibold">View History</span>
        </Link>
        <Link to="/ptm/breakdown/new" className="flex items-center gap-3 bg-orange-600 text-white rounded-xl px-5 py-4 hover:bg-orange-700 shadow transition-colors">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M5.07 19H19a2 2 0 001.75-2.96l-7-12a2 2 0 00-3.5 0l-7 12A2 2 0 005.07 19z" /></svg>
          <span className="font-semibold">Breakdown Report</span>
        </Link>
        <Link to="/ptm/monthly-register" className="flex items-center gap-3 bg-white text-orange-700 border border-orange-200 rounded-xl px-5 py-4 hover:bg-orange-50 shadow transition-colors">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 6h18M3 14h18M3 18h18" /></svg>
          <span className="font-semibold">Monthly Register</span>
        </Link>
      </div>

      {/* Templates list */}
      {templates.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-700 mb-3">Active Templates</h2>
          <div className="space-y-2">
            {templates.map(t => (
              <div key={t.id} className="flex items-center justify-between bg-white rounded-xl border border-gray-200 px-4 py-3 shadow-sm">
                <div>
                  <span className="font-medium text-gray-800">{t.name}</span>
                  <span className={`ml-2 text-xs px-2 py-0.5 rounded-full font-medium
                    ${t.type === 'dc-motor' ? 'bg-blue-100 text-blue-700' :
                      t.type === 'mechanical' ? 'bg-emerald-100 text-emerald-700' :
                      'bg-purple-100 text-purple-700'}`}>
                    {t.type}
                  </span>
                </div>
                <div className="text-sm text-gray-500">{t.item_count} items</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
