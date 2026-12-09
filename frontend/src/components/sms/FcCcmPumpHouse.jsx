import React from 'react';
import { Plug } from 'lucide-react';
import SmsSheetCard, { SmsSheetPage } from './SmsSheetCard';
import { canAccessSms } from './smsSheetAccess';

export default function FcCcmPumpHouse({ allowedSheets }) {
  const can = (key) => canAccessSms(allowedSheets, key);
  return (
    <SmsSheetPage title="FURNACE PUMP HOUSE" back="Electrical" backTo="/sms/electrical">
      {can('pump-house-motor') && <SmsSheetCard label="FURNACE PUMP HOUSE" sub="Motor current · drive · panel check" icon={Plug} color="blue" sheet="pump-house-motor" fill="/sms/pump-house-motor/new" history="/sms/pump-house-motor/history" />}
      {can('ccm-pump-house') && <SmsSheetCard label="CCM PUMP HOUSE" sub="Motor current · drive · panel check" icon={Plug} color="blue" sheet="ccm-pump-house" fill="/sms/ccm-pump-house/new" history="/sms/ccm-pump-house/history" />}
    </SmsSheetPage>
  );
}
