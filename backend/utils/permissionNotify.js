// Fix B: permission-driven Telegram notifications.
//
// When an admin sets users.telegram_chat_id, that user automatically receives
// notifications for exactly the sheets in their Allowed Checksheets. Permission
// overrides manual subscription: a linked user's scope is driven purely by
// <module>_user_permissions.allowed_checksheets, never by telegram_recipients.
//
//   allowed_checksheets = NULL  -> all sheets in that module
//   allowed_checksheets = '[]'  -> no sheets
//   allowed_checksheets = [...] -> those specific sheet keys (permission keys)
//
// Mapping notify-key -> permission-key is done by the caller (each module's
// registry knows its own keys); this helper only does the DB lookup by the
// permission key.

const { query } = require('../config/database');

// module -> per-user permission table that holds allowed_checksheets
const PERM_TABLE = {
  hbm: 'hbm_user_permissions',
  hsm: 'hsm_user_permissions',
  ptm: 'ptm_user_permissions',
  sms: 'sms_user_permissions',
};

/**
 * Chat IDs of users who are linked (telegram_chat_id set) and whose Allowed
 * Checksheets for `module` include `permissionKey`.
 *
 * A user with allowed_checksheets = NULL is allowed every sheet in the module,
 * so they match any permissionKey. Users without a permission row are treated
 * as having no explicit restriction for that module (NULL => all), matching how
 * the app itself reads permissions (missing row => all allowed).
 *
 * @param {'hbm'|'hsm'|'ptm'|'sms'} module
 * @param {string} permissionKey  e.g. 'eot-crane-maintenance', 'transformer'
 * @returns {Promise<string[]>}
 */
async function getPermissionLinkedChatIds(module, permissionKey) {
  const table = PERM_TABLE[module];
  if (!table || !permissionKey) return [];
  try {
    // LEFT JOIN so users with no permission row (NULL allowed_checksheets => all)
    // are included. The JSONB containment check `allowed_checksheets @> to_jsonb(key)`
    // is true only when the array explicitly lists the key.
    const { rows } = await query(
      `SELECT u.telegram_chat_id
         FROM users u
         LEFT JOIN ${table} p ON p.user_id = u.id
        WHERE u.is_active = true
          AND u.telegram_chat_id IS NOT NULL
          AND u.telegram_chat_id <> ''
          AND (
            p.allowed_checksheets IS NULL
            OR p.allowed_checksheets @> to_jsonb($1::text)
          )`,
      [permissionKey]
    );
    return rows.map((r) => String(r.telegram_chat_id));
  } catch (e) {
    console.error(`getPermissionLinkedChatIds(${module}, ${permissionKey}) error:`, e.message);
    return [];
  }
}

module.exports = { getPermissionLinkedChatIds };
