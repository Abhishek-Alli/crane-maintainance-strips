import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ModuleDashboard from '../shared/ModuleDashboard';
import { Cog, Zap, Factory, Flame, Wrench, Droplets, BrickWall, ShoppingCart, Train, Waves, Power, Layers, Cpu, Construction, Plug } from 'lucide-react';
import SmsSheetCard from './SmsSheetCard';
import { smsAPI } from '../../services/api';
import {
  SCHEDULE_STATUS_STYLE,
  craneLabel,
  findCrane,
  formatDate,
  scheduleStatus,
  todayISO,
} from './eotCraneConfig';

export const MECHANICAL_ACTIONS = [
  {
    to: '/sms/eot-crane-maintenance/new',
    label: 'EOT Crane Maintenance',
    sub: 'Mechanical · LT · CT · Main Hoist',
    primary: true,
    icon: '🏗️',
  },
  {
    to: '/sms/eot-crane-maintenance/calendar',
    label: 'EOT Crane Schedule',
    sub: 'Calendar · plan cranes by date',
    icon: '📅',
  },
  {
    to: '/sms/eot-crane-maintenance/history',
    label: 'EOT Crane Maintenance History',
    sub: 'Past crane checklists',
    icon: '📋',
  },
  {
    to: '/sms/crucible-maintenance/new',
    label: 'Crucible Maintenance',
    sub: 'Furnace · Coating · Coil In / Coil Out',
    primary: true,
    icon: '🔥',
  },
  {
    to: '/sms/crucible-maintenance/history',
    label: 'Crucible Maintenance History',
    sub: 'Past crucible checklists',
    icon: '📋',
  },
  {
    to: '/sms/poker-maintenance/new',
    label: 'Hyd Poker Maintenance',
    sub: 'Furnace · Hydraulic Poker',
    primary: true,
    icon: '🛠️',
  },
  {
    to: '/sms/poker-maintenance/history',
    label: 'Hyd Poker Maintenance History',
    sub: 'Past poker checklists',
    icon: '📋',
  },
  {
    to: '/sms/pump-house/new',
    label: 'Pump House — Mechanical',
    sub: 'Furnace and CCM · Area · Pump',
    primary: true,
    icon: '💧',
  },
  {
    to: '/sms/pump-house/history',
    label: 'Pump House History',
    sub: 'Past pump house checklists',
    icon: '📋',
  },
  {
    to: '/sms/patching/new',
    label: 'Patching',
    sub: 'Furnace · Lining · Air Pressure',
    primary: true,
    icon: '🧱',
  },
  {
    to: '/sms/patching/history',
    label: 'Patching History',
    sub: 'Past patching checklists',
    icon: '📋',
  },
  {
    to: '/sms/scrap-trolly/new',
    label: 'Scrap Transfer Trolly',
    sub: 'Furnace · Gear Box · Hydraulic Power Pack',
    primary: true,
    icon: '🛒',
  },
  {
    to: '/sms/scrap-trolly/history',
    label: 'Scrap Transfer Trolly History',
    sub: 'Past trolly checklists',
    icon: '📋',
  },
  {
    to: '/sms/ladle-car/new',
    label: 'Ladle Car — Mechanical',
    sub: 'Furnace · Gear Box 1 & 2 · Wheel',
    primary: true,
    icon: '🚃',
  },
  {
    to: '/sms/ladle-car/history',
    label: 'Ladle Car History',
    sub: 'Past ladle car checklists',
    icon: '📋',
  },
  {
    to: '/sms/pollution/new',
    label: 'Pollution — Daily Check Sheet',
    sub: 'Pollution Mechanical · Hoods · ID Fans · Dampers',
    primary: true,
    icon: '🏭',
  },
  {
    to: '/sms/pollution/history',
    label: 'Pollution History',
    sub: 'Past pollution check sheets',
    icon: '📋',
  },
  {
    to: '/sms/dm-unit/new',
    label: 'DM Unit Check List',
    sub: 'Furnace · DM Water · Heat Exchanger',
    primary: true,
    icon: '🚰',
  },
  {
    to: '/sms/dm-unit/history',
    label: 'DM Unit History',
    sub: 'Past DM unit checklists',
    icon: '📋',
  },
  {
    to: '/sms/electrical/new',
    label: 'Electrical Check Sheet',
    sub: 'Transformer · Motors · Panels · Cables · UPS',
    primary: true,
    icon: '⚡',
  },
  {
    to: '/sms/electrical/history',
    label: 'Electrical History',
    sub: 'Past electrical checklists',
    icon: '📋',
  },
];

const Spinner = () => (
  <div className="p-10 flex justify-center">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-600" />
  </div>
);

export function TodaySchedule() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const today = todayISO();
    smsAPI.getEotSchedules({ date_from: today, date_to: today })
      .then((res) => setList(res?.data || []))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <h2 className="font-bold text-gray-900">Today's EOT Crane Schedule</h2>
        <Link to="/sms/eot-crane-maintenance/calendar" className="text-xs font-semibold text-amber-700 hover:opacity-80">
          Calendar →
        </Link>
      </div>
      {loading ? <Spinner /> : list.length === 0 ? (
        <div className="p-10 text-center text-gray-400 text-sm">No cranes scheduled for today.</div>
      ) : (
        <div className="divide-y divide-gray-100">
          {list.map((s) => {
            const status = scheduleStatus(s);
            const st = SCHEDULE_STATUS_STYLE[status];
            return (
              <Link
                key={s.id}
                to={status === 'done' ? `/sms/eot-crane-maintenance/${s.log_id}` : `/sms/eot-crane-maintenance/new?schedule=${s.id}`}
                className="flex items-center justify-between px-5 py-3.5 transition-colors hover:bg-amber-50/50"
              >
                <div>
                  <p className="font-semibold text-gray-900 text-sm">
                    {s.shed_name} · {craneLabel(s.crane_number, findCrane(s.shed_name, s.crane_number)?.capacity)}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">Schedule #{s.id}</p>
                </div>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded border ${st.chip}`}>
                  {status === 'done' ? 'Done' : 'Fill now →'}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function RecentEotCrane() {
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    smsAPI.getEotCraneLogs({ limit: 5 })
      .then((res) => setRecent(res?.data || []))
      .catch(() => setRecent([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <h2 className="font-bold text-gray-900">Recent EOT Crane Maintenance</h2>
        <Link to="/sms/eot-crane-maintenance/history" className="text-xs font-semibold text-amber-700 hover:opacity-80">
          View all →
        </Link>
      </div>
      {loading ? <Spinner /> : recent.length === 0 ? (
        <div className="p-10 text-center text-gray-400 text-sm">No checklists yet. Fill your first EOT Crane Maintenance checklist.</div>
      ) : (
        <div className="divide-y divide-gray-100">
          {recent.map((log) => (
            <Link
              key={log.id}
              to={`/sms/eot-crane-maintenance/${log.id}`}
              className="flex items-center justify-between px-5 py-3.5 transition-colors hover:bg-amber-50/50"
            >
              <div>
                <p className="font-semibold text-gray-900 text-sm">
                  {log.shed_name} · {craneLabel(log.crane_number, log.crane_capacity)}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {formatDate(log.report_date)}{log.recorded_by ? ` · ${log.recorded_by}` : ''}
                </p>
              </div>
              <p className={`text-xs font-semibold ${log.alert_count ? 'text-red-600' : 'text-emerald-600'}`}>
                {log.alert_count ? `${log.alert_count} alert${log.alert_count === 1 ? '' : 's'}` : 'All OK'}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

const MECHANICAL_KEYS = ['eot-crane-maintenance', 'crucible-maintenance', 'poker-maintenance', 'pump-house', 'patching', 'scrap-trolly', 'ladle-car', 'pollution', 'dm-unit'];
const ELECTRICAL_KEYS = ['furnace-stand-by', 'bundle-press', 'furnace-motor-panel', 'furnace-poker', 'furnace-transformer', 'furnace-pollution', 'dg', 'lt-transformer', 'pump-house-motor', 'ccm-motor', 'eot-crane-electrical', 'compressor-pm'];
const CCM_KEYS = ['ccm-combo', 'ccm-slab', 'ccm-pump-house'];

const ALL_SHEET_CARDS = [
  { key: 'eot-crane-maintenance', label: 'EOT Crane Maintenance', sub: 'Mechanical · LT · CT · Main Hoist', icon: Cog, color: 'indigo', fill: '/sms/eot-crane-maintenance/new', history: '/sms/eot-crane-maintenance/history' },
  { key: 'crucible-maintenance', label: 'Crucible Maintenance', sub: 'Furnace · Coating · Coil In / Coil Out', icon: Flame, color: 'orange', fill: '/sms/crucible-maintenance/new', history: '/sms/crucible-maintenance/history' },
  { key: 'poker-maintenance', label: 'Hyd Poker Maintenance', sub: 'Furnace · Hydraulic Poker', icon: Wrench, color: 'cyan', fill: '/sms/poker-maintenance/new', history: '/sms/poker-maintenance/history' },
  { key: 'pump-house', label: 'Pump House — Mechanical', sub: 'Furnace and CCM · Area · Pump', icon: Droplets, color: 'blue', fill: '/sms/pump-house/new', history: '/sms/pump-house/history' },
  { key: 'patching', label: 'Patching', sub: 'Furnace · Lining · Air Pressure', icon: BrickWall, color: 'rose', fill: '/sms/patching/new', history: '/sms/patching/history' },
  { key: 'scrap-trolly', label: 'Scrap Transfer Trolly', sub: 'Furnace · Gear Box · Hydraulic Power Pack', icon: ShoppingCart, color: 'teal', fill: '/sms/scrap-trolly/new', history: '/sms/scrap-trolly/history' },
  { key: 'ladle-car', label: 'Ladle Car — Mechanical', sub: 'Furnace · Gear Box 1 & 2 · Wheel', icon: Train, color: 'amber', fill: '/sms/ladle-car/new', history: '/sms/ladle-car/history' },
  { key: 'pollution', label: 'Pollution — Daily Check Sheet', sub: 'Pollution Mechanical · Hoods · ID Fans · Dampers', icon: Factory, color: 'emerald', fill: '/sms/pollution/new', history: '/sms/pollution/history' },
  { key: 'dm-unit', label: 'DM Unit Check List', sub: 'Furnace · DM Water · Heat Exchanger', icon: Waves, color: 'purple', fill: '/sms/dm-unit/new', history: '/sms/dm-unit/history' },
  { key: 'furnace-stand-by', label: 'Furnace Stand By', sub: 'Sensors · hydraulic limit · RTD', icon: Power, color: 'indigo', fill: '/sms/furnace-stand-by/new', history: '/sms/furnace-stand-by/history' },
  { key: 'bundle-press', label: 'Bundle Press', sub: 'Motors · starters · solenoid coils · proximity', icon: Layers, color: 'teal', fill: '/sms/bundle-press/new', history: '/sms/bundle-press/history' },
  { key: 'furnace-motor-panel', label: 'Furnace Motor Panel', sub: 'Motor current · drive · starter · panel', icon: Cpu, color: 'orange', fill: '/sms/furnace-motor-panel/new', history: '/sms/furnace-motor-panel/history' },
  { key: 'furnace-poker', label: 'Furnace Poker (Electrical)', sub: 'Panel · proximity · remote · motor currents', icon: Wrench, color: 'cyan', fill: '/sms/furnace-poker/new', history: '/sms/furnace-poker/history' },
  { key: 'furnace-transformer', label: 'Furnace Transformer', sub: 'Oil level · OTI/WTI · silica gel · oil pump', icon: Zap, color: 'purple', fill: '/sms/furnace-transformer/new', history: '/sms/furnace-transformer/history' },
  { key: 'furnace-pollution', label: 'Furnace Pollution (Electrical)', sub: 'Pollution · DG · LT Transformer', icon: Factory, color: 'indigo', fill: '/sms/furnace-pollution/new', history: '/sms/furnace-pollution/history' },
  { key: 'dg', label: 'DG', sub: 'Generator daily check', icon: Zap, color: 'amber', fill: '/sms/dg/new', history: '/sms/dg/history' },
  { key: 'lt-transformer', label: 'LT Transformer', sub: 'Oil level · silica gel · voltage', icon: Zap, color: 'blue', fill: '/sms/lt-transformer/new', history: '/sms/lt-transformer/history' },
  { key: 'pump-house-motor', label: 'Pump House Motor Panel', sub: 'Motor current · panel check', icon: Plug, color: 'blue', fill: '/sms/pump-house-motor/new', history: '/sms/pump-house-motor/history' },
  { key: 'ccm-motor', label: 'CCM Motor', sub: 'CCM Motor electrical check', icon: Cog, color: 'teal', fill: '/sms/ccm-motor/new', history: '/sms/ccm-motor/history' },
  { key: 'eot-crane-electrical', label: 'EOT Crane (Electrical)', sub: 'Electrical · cabin · hoist · LT · CT', icon: Construction, color: 'purple', fill: '/sms/eot-crane-electrical/new', history: '/sms/eot-crane-electrical/history' },
  { key: 'compressor-pm', label: 'Compressor PM', sub: 'Scheduled compressor maintenance', icon: Cog, color: 'gray', fill: '/sms/compressor-pm/new', history: '/sms/compressor-pm/history' },
  { key: 'ccm-pump-house', label: 'CCM Pump House', sub: 'CCM pump house check', icon: Droplets, color: 'teal', fill: '/sms/ccm-pump-house/new', history: '/sms/ccm-pump-house/history' },
];

export default function SmsDashboard({ allowedSheets, isAdmin = false }) {
  const canAny = (keys) => !allowedSheets || keys.some((k) => allowedSheets.includes(k));
  const isRestricted = Array.isArray(allowedSheets);
  const mySheets = isRestricted ? ALL_SHEET_CARDS.filter((s) => allowedSheets.includes(s.key)) : [];

  const actions = [
    canAny(MECHANICAL_KEYS) && {
      to: '/sms/mechanical',
      label: 'MECHANICAL',
      sub: 'EOT Crane · Crucible · Poker · Pump House · Scrap Trolly · Ladle Car · Pollution · DM Unit',
      primary: true,
      icon: Cog,
    },
    canAny(ELECTRICAL_KEYS) && {
      to: '/sms/electrical',
      label: 'ELECTRICAL',
      sub: 'Furnace Side · Main PCC Room · Pump House · Billet and Slab Caster',
      primary: true,
      icon: Zap,
    },
    canAny(CCM_KEYS) && {
      to: '/sms/ccm',
      label: 'CCM',
      sub: 'CCM Combo · CCM Slab',
      primary: true,
      icon: Factory,
    },
  ].filter(Boolean);

  return (
    <ModuleDashboard module="sms" extraActions={actions} isAdmin={isAdmin} showAdminBack={isAdmin}>
      {isRestricted && mySheets.length > 0 && (
        <div className="mt-8">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Your Checksheets</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {mySheets.map((s) => (
              <SmsSheetCard key={s.key} label={s.label} sub={s.sub} icon={s.icon} color={s.color} sheet={s.key} fill={s.fill} history={s.history} />
            ))}
          </div>
        </div>
      )}
    </ModuleDashboard>
  );
}
