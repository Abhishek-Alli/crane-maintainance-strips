// Telegram Recipients Controller – CRUD + Test

const { query } = require('../config/database');
const { sendTestMessage, sendTelegramMessage, TYPE_LABEL_TO_KEY } = require('../utils/telegram');
const { listDepartmentSheets } = require('../utils/smsNotifyRegistry');
const { sendDeptStatusSummary, sendAllDeptStatusSummaries } = require('../utils/telegramDeptSummary');
const { sendDateNotifications } = require('../utils/telegramDateNotify');

class TelegramController {

  // GET /api/telegram/recipients
  static async getRecipients(req, res) {
    try {
      const { rows } = await query(
        `SELECT tr.id, tr.chat_id, tr.label, tr.is_active, tr.checksheet_types,
                tr.is_admin, tr.alerts_only, tr.sms_sheets, tr.user_id, tr.created_at,
                u.username AS linked_username
         FROM telegram_recipients tr
         LEFT JOIN users u ON u.id = tr.user_id
         ORDER BY tr.created_at DESC`
      );
      res.json({ success: true, recipients: rows });
    } catch (error) {
      console.error('Get recipients error:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // POST /api/telegram/recipients
  static async addRecipient(req, res) {
    try {
      const { chat_id, label, user_id } = req.body;

      if (!chat_id || !label) {
        return res.status(400).json({ success: false, message: 'chat_id and label are required' });
      }

      const { rows } = await query(
        'INSERT INTO telegram_recipients (chat_id, label, user_id) VALUES ($1, $2, $3) RETURNING *',
        [chat_id.trim(), label.trim(), user_id ? parseInt(user_id, 10) : null]
      );

      res.status(201).json({ success: true, recipient: rows[0] });
    } catch (error) {
      if (error.code === '23505') {
        return res.status(409).json({ success: false, message: 'This Chat ID already exists' });
      }
      console.error('Add recipient error:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // PUT /api/telegram/recipients/:id/toggle
  static async toggleRecipient(req, res) {
    try {
      const { id } = req.params;
      const { rows } = await query(
        'UPDATE telegram_recipients SET is_active = NOT is_active WHERE id = $1 RETURNING *',
        [parseInt(id, 10)]
      );

      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Recipient not found' });
      }

      res.json({ success: true, recipient: rows[0] });
    } catch (error) {
      console.error('Toggle recipient error:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // DELETE /api/telegram/recipients/:id
  static async deleteRecipient(req, res) {
    try {
      const { id } = req.params;
      const { rowCount } = await query(
        'DELETE FROM telegram_recipients WHERE id = $1',
        [parseInt(id, 10)]
      );

      if (rowCount === 0) {
        return res.status(404).json({ success: false, message: 'Recipient not found' });
      }

      res.json({ success: true, message: 'Recipient deleted' });
    } catch (error) {
      console.error('Delete recipient error:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // POST /api/telegram/test
  static async sendTest(req, res) {
    try {
      const { chat_id } = req.body;
      const result = await sendTestMessage(chat_id || undefined);

      if (result) {
        res.json({ success: true, message: 'Test message sent' });
      } else {
        res.status(400).json({ success: false, message: 'Failed to send test message. Check Chat ID.' });
      }
    } catch (error) {
      console.error('Test message error:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // PUT /api/telegram/recipients/:id/checksheets
  // Body: { checksheet_types: ['dc-motor','mill-mech'] } or { checksheet_types: null } for all
  static async updateChecksheets(req, res) {
    try {
      const { id } = req.params;
      const { checksheet_types } = req.body;

      // null / empty array → NULL in DB (receives all types)
      const value = Array.isArray(checksheet_types) && checksheet_types.length > 0
        ? checksheet_types
        : null;

      const { rows } = await query(
        'UPDATE telegram_recipients SET checksheet_types = $1 WHERE id = $2 RETURNING *',
        [value, parseInt(id, 10)]
      );

      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Recipient not found' });
      }

      res.json({ success: true, recipient: rows[0] });
    } catch (error) {
      console.error('Update checksheets error:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // POST /api/telegram/date-notifications
  // Body: { date?: 'YYYY-MM-DD' } — sends the latest entry of that day for every SMS / HSM / PTM sheet
  // and every Crane inspection of that day (HBM has its own sender: POST /api/hbm/send-daily-notifications)
  static async sendDateNotifications(req, res) {
    try {
      const date = (req.body && req.body.date) || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({ success: false, message: 'date must be YYYY-MM-DD' });
      }
      const results = await sendDateNotifications(date, req.user);
      res.json({ success: true, results });
    } catch (error) {
      console.error('Date notifications error:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // POST /api/telegram/dept-summary
  // Body: { dept: 'sms' | 'hsm' | 'ptm' | 'all', date?: 'YYYY-MM-DD' }
  static async sendDeptSummary(req, res) {
    try {
      const { dept = 'all', date } = req.body || {};
      if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({ success: false, message: 'date must be YYYY-MM-DD' });
      }
      const results = dept === 'all'
        ? await sendAllDeptStatusSummaries(date || undefined)
        : [await sendDeptStatusSummary(dept, date || undefined)];
      res.json({ success: true, results });
    } catch (error) {
      console.error('Dept summary error:', error);
      res.status(400).json({ success: false, message: error.message });
    }
  }

  // GET /api/telegram/sheets – every sheet that can send Telegram notifications, by department
  static async getSheets(req, res) {
    try {
      const hbm = Object.entries(TYPE_LABEL_TO_KEY).map(([label, key]) => ({ key, label }));
      res.json({ success: true, hbm, ...listDepartmentSheets() });
    } catch (error) {
      console.error('Get telegram sheets error:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // PUT /api/telegram/recipients/:id/settings
  // Body: { is_admin, alerts_only, sms_sheets, user_id }
  static async updateSettings(req, res) {
    try {
      const { id } = req.params;
      const { is_admin, alerts_only, sms_sheets, user_id } = req.body;
      const sheets = Array.isArray(sms_sheets) && sms_sheets.length > 0
        ? sms_sheets.map(String)
        : null;
      const uid = user_id !== undefined ? (user_id ? parseInt(user_id, 10) : null) : undefined;

      let rows;
      if (uid !== undefined) {
        ({ rows } = await query(
          `UPDATE telegram_recipients
           SET is_admin = $1, alerts_only = $2, sms_sheets = $3, user_id = $4
           WHERE id = $5 RETURNING *`,
          [Boolean(is_admin), Boolean(alerts_only), sheets, uid, parseInt(id, 10)]
        ));
      } else {
        ({ rows } = await query(
          `UPDATE telegram_recipients
           SET is_admin = $1, alerts_only = $2, sms_sheets = $3
           WHERE id = $4 RETURNING *`,
          [Boolean(is_admin), Boolean(alerts_only), sheets, parseInt(id, 10)]
        ));
      }
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Recipient not found' });
      }
      res.json({ success: true, recipient: rows[0] });
    } catch (error) {
      console.error('Update recipient settings error:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // POST /api/telegram/broadcast – manual test broadcast to all recipients
  static async broadcast(req, res) {
    try {
      const { message } = req.body;
      if (!message) {
        return res.status(400).json({ success: false, message: 'message is required' });
      }
      const results = await sendTelegramMessage(message);
      const sent = results.filter(Boolean).length;
      res.json({ success: true, sent, total: results.length });
    } catch (error) {
      console.error('Broadcast error:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }
}

module.exports = TelegramController;
