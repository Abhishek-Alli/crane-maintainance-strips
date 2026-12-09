import React from 'react';
import { Cog } from 'lucide-react';
import SmsSheetCard, { SmsSheetPage } from './SmsSheetCard';
import { canAccessSms } from './smsSheetAccess';

export default function BilletCaster({ allowedSheets }) {
  const can = (key) => canAccessSms(allowedSheets, key);
  return (
    <SmsSheetPage title="BILLET CASTER" back="Billet and Slab Caster" backTo="/sms/billet-slab-caster">
      {can('billet-strand-1') && <SmsSheetCard label="BILLET STRAND 1" sub="Motor current · max current alert" icon={Cog} color="teal" sheet="billet-strand-1" fill="/sms/caster-motor/billet-strand-1/new" history="/sms/caster-motor/billet-strand-1/history" />}
      {can('billet-strand-2') && <SmsSheetCard label="BILLET STRAND 2" sub="Motor current · max current alert" icon={Cog} color="teal" sheet="billet-strand-2" fill="/sms/caster-motor/billet-strand-2/new" history="/sms/caster-motor/billet-strand-2/history" />}
    </SmsSheetPage>
  );
}
