import React, { useState, useEffect } from 'react';
import {
  Cog, CalendarDays, Flame, Wrench, Droplets, BrickWall, ShoppingCart, Train, Factory, Waves,
} from 'lucide-react';
import SmsSheetCard, { SmsSheetPage } from './SmsSheetCard';
import { TodaySchedule, RecentEotCrane } from './SmsDashboard';
import { userAPI } from '../../services/api';

const MECHANICAL_SHEETS = [
  { key: 'eot-crane-maintenance', label: 'EOT Crane Maintenance', sub: 'Mechanical · LT · CT · Main Hoist', icon: Cog, color: 'indigo', sheet: 'eot-crane', fill: '/sms/eot-crane-maintenance/new', history: '/sms/eot-crane-maintenance/history' },
  { key: 'eot-crane-maintenance', label: 'EOT Crane Schedule', sub: 'Calendar · plan cranes by date', icon: CalendarDays, color: 'violet', to: '/sms/eot-crane-maintenance/calendar' },
  { key: 'crucible-maintenance', label: 'Crucible Maintenance', sub: 'Furnace · Coating · Coil In / Coil Out', icon: Flame, color: 'orange', sheet: 'crucible', fill: '/sms/crucible-maintenance/new', history: '/sms/crucible-maintenance/history' },
  { key: 'poker-maintenance', label: 'Hyd Poker Maintenance', sub: 'Furnace · Hydraulic Poker', icon: Wrench, color: 'cyan', sheet: 'poker', fill: '/sms/poker-maintenance/new', history: '/sms/poker-maintenance/history' },
  { key: 'pump-house-motor', label: 'Pump House — Mechanical', sub: 'Furnace and CCM · Area · Pump', icon: Droplets, color: 'blue', sheet: 'pump-house', fill: '/sms/pump-house/new', history: '/sms/pump-house/history' },
  { key: 'patching', label: 'Patching', sub: 'Furnace · Lining · Air Pressure', icon: BrickWall, color: 'rose', sheet: 'patching', fill: '/sms/patching/new', history: '/sms/patching/history' },
  { key: 'scrap-trolly', label: 'Scrap Transfer Trolly', sub: 'Furnace · Gear Box · Hydraulic Power Pack', icon: ShoppingCart, color: 'teal', sheet: 'scrap-trolly', fill: '/sms/scrap-trolly/new', history: '/sms/scrap-trolly/history' },
  { key: 'ladle-car', label: 'Ladle Car — Mechanical', sub: 'Furnace · Gear Box 1 & 2 · Wheel', icon: Train, color: 'amber', sheet: 'ladle-car', fill: '/sms/ladle-car/new', history: '/sms/ladle-car/history' },
  { key: 'pollution', label: 'Pollution — Daily Check Sheet', sub: 'Pollution Mechanical · Hoods · ID Fans · Dampers', icon: Factory, color: 'emerald', sheet: 'pollution', fill: '/sms/pollution/new', history: '/sms/pollution/history' },
  { key: 'dm-unit', label: 'DM Unit Check List', sub: 'Furnace · DM Water · Heat Exchanger', icon: Waves, color: 'purple', sheet: 'dm-unit', fill: '/sms/dm-unit/new', history: '/sms/dm-unit/history' },
];

export default function SmsMechanical() {
  const [user, setUser] = useState(null);
  const [visibleSheets, setVisibleSheets] = useState(MECHANICAL_SHEETS);

  useEffect(() => {
    userAPI.getMe?.()
      .then(res => {
        const userData = res.data?.data;
        setUser(userData);
        let allowed = userData?.sms_allowed_checksheets;

        // Parse JSON if it's a string
        if (typeof allowed === 'string') {
          try {
            allowed = JSON.parse(allowed);
          } catch (e) {
            allowed = null;
          }
        }

        // If allowed_checksheets is NULL, show all; otherwise filter
        if (allowed === null) {
          setVisibleSheets(MECHANICAL_SHEETS);
        } else if (Array.isArray(allowed)) {
          const allowedSet = new Set(allowed);
          const filtered = MECHANICAL_SHEETS.filter(sheet => allowedSet.has(sheet.key));
          setVisibleSheets(filtered);
        } else {
          setVisibleSheets([]);
        }
      })
      .catch(() => setVisibleSheets(MECHANICAL_SHEETS));
  }, []);

  return (
    <>
      <SmsSheetPage title="MECHANICAL" back="Dashboard" backTo="/sms/dashboard">
        {visibleSheets.map((sheet) =>
          sheet.to ? (
            <SmsSheetCard key={sheet.key + sheet.label} to={sheet.to} label={sheet.label} sub={sheet.sub} icon={sheet.icon} color={sheet.color} />
          ) : (
            <SmsSheetCard key={sheet.key + sheet.label} label={sheet.label} sub={sheet.sub} icon={sheet.icon} color={sheet.color} sheet={sheet.sheet} fill={sheet.fill} history={sheet.history} />
          )
        )}
        {visibleSheets.length === 0 && (
          <div className="p-10 text-center text-gray-400">You don't have access to any mechanical checksheets.</div>
        )}
      </SmsSheetPage>
      <div className="max-w-6xl mx-auto px-4 pb-8 grid grid-cols-1 lg:grid-cols-2 gap-5">
        <TodaySchedule />
        <RecentEotCrane />
      </div>
    </>
  );
}
