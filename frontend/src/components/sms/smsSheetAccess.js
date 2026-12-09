// Keys must match permission_lists.item_key for module SMS_CHECKSHEETS.
export const MECHANICAL_KEYS = [
  'eot-crane-maintenance', 'crucible-maintenance', 'poker-maintenance', 'pump-house',
  'patching', 'scrap-trolly', 'ladle-car', 'pollution', 'dm-unit',
];
export const FURNACE_SIDE_KEYS = [
  'furnace-stand-by', 'bundle-press', 'furnace-motor-panel', 'furnace-poker', 'furnace-transformer',
];
export const MAIN_PCC_ROOM_KEYS = [
  'furnace-pollution', 'furnace-pollution-pm', 'compressor-pm', 'dg', 'lt-transformer',
];
export const PUMP_HOUSE_KEYS = ['pump-house-motor', 'ccm-pump-house'];
export const BILLET_CASTER_KEYS = ['billet-strand-1', 'billet-strand-2'];
export const SLAB_CASTER_KEYS = ['slab-strand-1', 'slab-strand-2'];
export const CASTER_KEYS = ['ccm-motor', ...BILLET_CASTER_KEYS, ...SLAB_CASTER_KEYS, 'common-motor'];
export const ELECTRICAL_KEYS = [
  ...FURNACE_SIDE_KEYS, ...MAIN_PCC_ROOM_KEYS, ...PUMP_HOUSE_KEYS, ...CASTER_KEYS, 'eot-crane-electrical',
];

// allowedSheets null = unrestricted (admin or no permission row).
export const canAccessSms = (allowedSheets, ...keys) =>
  !allowedSheets || keys.flat().some((k) => allowedSheets.includes(k));
