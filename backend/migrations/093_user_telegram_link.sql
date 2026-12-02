-- Migration 093: link a web user to a Telegram chat
--
-- Fix B: when an admin sets a user's telegram_chat_id, that user automatically
-- receives Telegram notifications for exactly the sheets in their Allowed
-- Checksheets (per-module <module>_user_permissions.allowed_checksheets).
-- Permission overrides manual subscription: a linked user's notification scope
-- is driven purely by their permissions, not by telegram_recipients subscriptions.
--
--   allowed_checksheets = NULL  -> all sheets in that module
--   allowed_checksheets = '[]'  -> no sheets
--   allowed_checksheets = [...] -> those specific sheet keys

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS telegram_chat_id VARCHAR(100) DEFAULT NULL;

-- Optional: fast lookup of users who have a chat id set
CREATE INDEX IF NOT EXISTS idx_users_telegram_chat_id
  ON users(telegram_chat_id)
  WHERE telegram_chat_id IS NOT NULL;
