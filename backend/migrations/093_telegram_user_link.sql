-- Link telegram_recipients to a system user so notifications auto-follow their permissions
ALTER TABLE telegram_recipients ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE SET NULL;
