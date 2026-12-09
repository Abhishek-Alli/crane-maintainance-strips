import React from 'react';
import { Flame, Factory, Plug, Cog, Construction } from 'lucide-react';
import SmsSheetCard, { SmsSheetPage } from './SmsSheetCard';
import {
  FURNACE_SIDE_KEYS, MAIN_PCC_ROOM_KEYS, PUMP_HOUSE_KEYS, CASTER_KEYS, canAccessSms,
} from './smsSheetAccess';

const ELECTRICAL_SHEETS = [
  { keys: FURNACE_SIDE_KEYS, label: 'FURNACE SIDE', sub: 'Stand By · Bundle Press · Motor Panel · Poker · Transformer', icon: Flame, color: 'orange', to: '/sms/furnace-side' },
  { keys: MAIN_PCC_ROOM_KEYS, label: 'MAIN PCC ROOM', sub: 'Furnace Pollution · DG · LT Transformer', icon: Factory, color: 'indigo', to: '/sms/main-pcc-room' },
  { keys: PUMP_HOUSE_KEYS, label: 'FURNACE PUMP HOUSE', sub: 'Pump House Motor Panel', icon: Plug, color: 'blue', to: '/sms/fc-ccm-pump-house' },
  { keys: CASTER_KEYS, label: 'BILLET AND SLAB CASTER', sub: 'CCM Motor', icon: Cog, color: 'teal', to: '/sms/billet-slab-caster' },
  { keys: ['eot-crane-electrical'], label: 'EOT Crane', sub: 'Electrical maintenance · cabin · hoist · LT · CT', icon: Construction, color: 'purple', sheet: 'eot-crane-electrical', fill: '/sms/eot-crane-electrical/new', history: '/sms/eot-crane-electrical/history' },
];

export default function Electrical({ allowedSheets }) {
  const visibleSheets = ELECTRICAL_SHEETS.filter((sheet) => canAccessSms(allowedSheets, sheet.keys));

  return (
    <SmsSheetPage title="ELECTRICAL" back="Dashboard" backTo="/sms/dashboard">
      {visibleSheets.map((sheet) =>
        sheet.to ? (
          <SmsSheetCard key={sheet.label} to={sheet.to} label={sheet.label} sub={sheet.sub} icon={sheet.icon} color={sheet.color} />
        ) : (
          <SmsSheetCard key={sheet.label} label={sheet.label} sub={sheet.sub} icon={sheet.icon} color={sheet.color} sheet={sheet.sheet} fill={sheet.fill} history={sheet.history} />
        )
      )}
      {visibleSheets.length === 0 && (
        <div className="p-10 text-center text-gray-400">You don't have access to any electrical checksheets.</div>
      )}
    </SmsSheetPage>
  );
}
