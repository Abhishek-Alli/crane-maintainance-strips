import React from 'react';
import { Flame, Factory, Plug, Cog, Construction } from 'lucide-react';
import SmsSheetCard, { SmsSheetPage } from './SmsSheetCard';

const FURNACE_SIDE_KEYS = ['furnace-stand-by', 'bundle-press', 'furnace-motor-panel', 'furnace-poker', 'furnace-transformer'];
const MAIN_PCC_KEYS = ['furnace-pollution', 'dg', 'lt-transformer'];
const PUMP_HOUSE_KEYS = ['pump-house-motor'];
const BILLET_CASTER_KEYS = ['ccm-motor'];

export default function Electrical({ allowedSheets }) {
  const canAny = (keys) => !allowedSheets || keys.some((k) => allowedSheets.includes(k));
  const can = (key) => !allowedSheets || allowedSheets.includes(key);
  return (
    <SmsSheetPage title="ELECTRICAL" back="Dashboard" backTo="/sms/dashboard">
      {canAny(FURNACE_SIDE_KEYS) && <SmsSheetCard to="/sms/furnace-side" label="FURNACE SIDE" sub="Stand By · Bundle Press · Motor Panel · Poker · Transformer" icon={Flame} color="orange" />}
      {canAny(MAIN_PCC_KEYS) && <SmsSheetCard to="/sms/main-pcc-room" label="MAIN PCC ROOM" sub="Furnace Pollution · DG · LT Transformer" icon={Factory} color="indigo" />}
      {canAny(PUMP_HOUSE_KEYS) && <SmsSheetCard to="/sms/fc-ccm-pump-house" label="FURNACE PUMP HOUSE" sub="Pump House Motor Panel" icon={Plug} color="blue" />}
      {canAny(BILLET_CASTER_KEYS) && <SmsSheetCard to="/sms/billet-slab-caster" label="BILLET AND SLAB CASTER" sub="CCM Motor" icon={Cog} color="teal" />}
      {can('eot-crane-electrical') && <SmsSheetCard label="EOT Crane" sub="Electrical maintenance · cabin · hoist · LT · CT" icon={Construction} color="purple" sheet="eot-crane-electrical" fill="/sms/eot-crane-electrical/new" history="/sms/eot-crane-electrical/history" />}
    </SmsSheetPage>
  );
}
