import React, { useState, useEffect } from 'react';
import { Flame, Factory, Plug, Cog, Construction } from 'lucide-react';
import SmsSheetCard, { SmsSheetPage } from './SmsSheetCard';
import { userAPI } from '../../services/api';

const ELECTRICAL_SHEETS = [
  { key: 'furnace-side', label: 'FURNACE SIDE', sub: 'Stand By · Bundle Press · Motor Panel · Poker · Transformer', icon: Flame, color: 'orange', to: '/sms/furnace-side' },
  { key: 'main-pcc-room', label: 'MAIN PCC ROOM', sub: 'Furnace Pollution · DG · LT Transformer', icon: Factory, color: 'indigo', to: '/sms/main-pcc-room' },
  { key: 'pump-house', label: 'FURNACE PUMP HOUSE', sub: 'Pump House Motor Panel', icon: Plug, color: 'blue', to: '/sms/fc-ccm-pump-house' },
  { key: 'ccm-motor', label: 'BILLET AND SLAB CASTER', sub: 'CCM Motor', icon: Cog, color: 'teal', to: '/sms/billet-slab-caster' },
  { key: 'eot-crane-electrical', label: 'EOT Crane', sub: 'Electrical maintenance · cabin · hoist · LT · CT', icon: Construction, color: 'purple', sheet: 'eot-crane-electrical', fill: '/sms/eot-crane-electrical/new', history: '/sms/eot-crane-electrical/history' },
];

export default function Electrical() {
  const [user, setUser] = useState(null);
  const [visibleSheets, setVisibleSheets] = useState(ELECTRICAL_SHEETS);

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
          setVisibleSheets(ELECTRICAL_SHEETS);
        } else if (Array.isArray(allowed)) {
          const allowedSet = new Set(allowed);
          const filtered = ELECTRICAL_SHEETS.filter(sheet => allowedSet.has(sheet.key));
          setVisibleSheets(filtered);
        } else {
          setVisibleSheets([]);
        }
      })
      .catch(() => setVisibleSheets(ELECTRICAL_SHEETS));
  }, []);

  return (
    <SmsSheetPage title="ELECTRICAL" back="Dashboard" backTo="/sms/dashboard">
      {visibleSheets.map((sheet) =>
        sheet.to ? (
          <SmsSheetCard key={sheet.key} to={sheet.to} label={sheet.label} sub={sheet.sub} icon={sheet.icon} color={sheet.color} />
        ) : (
          <SmsSheetCard key={sheet.key} label={sheet.label} sub={sheet.sub} icon={sheet.icon} color={sheet.color} sheet={sheet.sheet} fill={sheet.fill} history={sheet.history} />
        )
      )}
      {visibleSheets.length === 0 && (
        <div className="p-10 text-center text-gray-400">You don't have access to any electrical checksheets.</div>
      )}
    </SmsSheetPage>
  );
}
