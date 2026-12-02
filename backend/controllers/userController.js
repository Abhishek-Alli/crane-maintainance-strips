const { query, transaction } = require('../config/database');

class UserController {
  /**
   * Create a new user (Admin only)
   * POST /api/users/create
   *
   * Body: {
   *   username: string (unique),
   *   password: string (plain text),
   *   role: 'ADMIN' | 'OPERATOR',
   *   is_active: boolean (default: true)
   * }
   */
  static async createUser(req, res) {
    try {
      const { username, password, role, user_type, is_active, telegram_chat_id } = req.body;

      // Validation
      if (!username || !password || !role) {
        return res.status(400).json({
          success: false,
          message: 'Username, password, and role are required'
        });
      }

      if (!['ADMIN', 'OPERATOR'].includes(role)) {
        return res.status(400).json({
          success: false,
          message: 'Role must be ADMIN or OPERATOR'
        });
      }

      const effectiveUserType = (user_type && user_type.trim())
        ? user_type.trim().toUpperCase().replace(/\s+/g, '_')
        : (role === 'ADMIN' ? 'ADMIN' : 'CRANE_MAINTENANCE');

      // Check if username already exists
      const existingUser = await query(
        'SELECT id FROM users WHERE username = $1',
        [username.trim()]
      );

      if (existingUser.rows.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Username already exists'
        });
      }

      const chatId = telegram_chat_id !== undefined && String(telegram_chat_id).trim() !== ''
        ? String(telegram_chat_id).trim()
        : null;

      // Create user
      const userResult = await query(
        `INSERT INTO users (username, password, role, user_type, is_active, telegram_chat_id)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, username, role, user_type, is_active, telegram_chat_id, created_at`,
        [
          username.trim(),
          password,
          role,
          effectiveUserType,
          is_active !== false ? true : false,
          chatId
        ]
      );

      const newUser = userResult.rows[0];

      res.status(201).json({
        success: true,
        message: 'User created successfully',
        data: {
          id: newUser.id,
          username: newUser.username,
          role: newUser.role,
          user_type: newUser.user_type,
          is_active: newUser.is_active,
          telegram_chat_id: newUser.telegram_chat_id,
          created_at: newUser.created_at
        }
      });

    } catch (error) {
      console.error('Create user error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create user'
      });
    }
  }

  /**
   * Get all users with their assigned departments
   * GET /api/users
   */
  static async getAll(req, res) {
    try {
      const result = await query(
        `SELECT
          u.id,
          u.username,
          u.role,
          u.user_type,
          u.is_active,
          u.telegram_chat_id,
          u.created_at,
          u.last_login,
          COALESCE(
            json_agg(
              json_build_object('id', d.id, 'name', d.name)
            ) FILTER (WHERE d.id IS NOT NULL),
            '[]'
          ) as departments
         FROM users u
         LEFT JOIN user_departments ud ON u.id = ud.user_id
         LEFT JOIN departments d ON ud.department_id = d.id AND d.is_active = true
         GROUP BY u.id
         ORDER BY u.created_at DESC`
      );

      res.json({
        success: true,
        data: result.rows,
        count: result.rows.length
      });
    } catch (error) {
      console.error('Get users error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch users'
      });
    }
  }

  /**
   * Get user by ID with assigned departments
   * GET /api/users/:id
   */
  static async getById(req, res) {
    try {
      const { id } = req.params;

      const result = await query(
        `SELECT
          u.id,
          u.username,
          u.role,
          u.is_active,
          u.telegram_chat_id,
          u.created_at,
          u.last_login,
          COALESCE(
            json_agg(
              json_build_object('id', d.id, 'name', d.name)
            ) FILTER (WHERE d.id IS NOT NULL),
            '[]'
          ) as departments
         FROM users u
         LEFT JOIN user_departments ud ON u.id = ud.user_id
         LEFT JOIN departments d ON ud.department_id = d.id AND d.is_active = true
         WHERE u.id = $1
         GROUP BY u.id`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.json({
        success: true,
        data: result.rows[0]
      });

    } catch (error) {
      console.error('Get user error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch user'
      });
    }
  }

  /**
   * Update user (Admin only)
   * PUT /api/users/:id
   *
   * Body: {
   *   password?: string,
   *   role?: 'ADMIN' | 'OPERATOR',
   *   department_ids?: integer[],
   *   is_active?: boolean
   * }
   */
  static async updateUser(req, res) {
    try {
      const { id } = req.params;
      const { password, role, user_type, department_ids, is_active, telegram_chat_id } = req.body;

      // Check if user exists
      const userCheck = await query('SELECT id FROM users WHERE id = $1', [id]);
      if (userCheck.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Build dynamic update query for user table
      const updates = [];
      const values = [];
      let paramCount = 1;

      if (password !== undefined) {
        updates.push(`password = $${paramCount++}`);
        values.push(password);
      }

      if (role !== undefined) {
        if (!['ADMIN', 'OPERATOR'].includes(role)) {
          return res.status(400).json({
            success: false,
            message: 'Role must be ADMIN or OPERATOR'
          });
        }
        updates.push(`role = $${paramCount++}`);
        values.push(role);
      }

      if (is_active !== undefined) {
        updates.push(`is_active = $${paramCount++}`);
        values.push(is_active);
      }

      if (user_type !== undefined && user_type.trim()) {
        updates.push(`user_type = $${paramCount++}`);
        values.push(user_type.trim().toUpperCase().replace(/\s+/g, '_'));
      }

      // Telegram chat id for permission-driven notifications (empty string clears it)
      if (telegram_chat_id !== undefined) {
        const chatId = String(telegram_chat_id).trim();
        updates.push(`telegram_chat_id = $${paramCount++}`);
        values.push(chatId === '' ? null : chatId);
      }

      // Handle department updates
      if (department_ids !== undefined) {
        if (!Array.isArray(department_ids) || department_ids.length === 0) {
          return res.status(400).json({
            success: false,
            message: 'At least one department must be selected'
          });
        }

        // Verify all departments exist
        const deptResult = await query(
          'SELECT id, name FROM departments WHERE id = ANY($1) AND is_active = true',
          [department_ids]
        );

        if (deptResult.rows.length !== department_ids.length) {
          return res.status(400).json({
            success: false,
            message: 'One or more invalid or inactive departments'
          });
        }

        // Update department_id for backward compatibility
        updates.push(`department_id = $${paramCount++}`);
        values.push(department_ids[0]);
      }

      if (updates.length === 0 && department_ids === undefined) {
        return res.status(400).json({
          success: false,
          message: 'No fields to update'
        });
      }

      // Execute updates in transaction
      await transaction(async (client) => {
        // Update user fields if any
        if (updates.length > 0) {
          values.push(id);
          await client.query(
            `UPDATE users SET ${updates.join(', ')} WHERE id = $${paramCount}`,
            values
          );
        }

        // Update department assignments if provided
        if (department_ids !== undefined) {
          // Remove old assignments
          await client.query('DELETE FROM user_departments WHERE user_id = $1', [id]);

          // Add new assignments
          for (const deptId of department_ids) {
            await client.query(
              'INSERT INTO user_departments (user_id, department_id) VALUES ($1, $2)',
              [id, deptId]
            );
          }
        }
      });

      // Fetch updated user data
      const updatedUser = await query(
        `SELECT
          u.id,
          u.username,
          u.role,
          u.is_active,
          u.telegram_chat_id,
          COALESCE(
            json_agg(
              json_build_object('id', d.id, 'name', d.name)
            ) FILTER (WHERE d.id IS NOT NULL),
            '[]'
          ) as departments
         FROM users u
         LEFT JOIN user_departments ud ON u.id = ud.user_id
         LEFT JOIN departments d ON ud.department_id = d.id
         WHERE u.id = $1
         GROUP BY u.id`,
        [id]
      );

      res.json({
        success: true,
        message: 'User updated successfully',
        data: updatedUser.rows[0]
      });

    } catch (error) {
      console.error('Update user error:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to update user'
      });
    }
  }

  /**
   * Get HBM permissions for a user
   * GET /api/users/:id/hbm-permissions
   */
  static async getPermissions(req, res) {
    try {
      const { id } = req.params;
      const result = await query(
        `SELECT allowed_checksheets, can_download_pdf, can_delete, can_edit_submitted
         FROM hbm_user_permissions WHERE user_id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        // Return defaults if no row yet
        return res.json({
          success: true,
          data: {
            allowed_checksheets: null,
            can_download_pdf: true,
            can_delete: false,
            can_edit_submitted: false,
          }
        });
      }

      res.json({ success: true, data: result.rows[0] });
    } catch (error) {
      console.error('Get permissions error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch permissions' });
    }
  }

  /**
   * Update HBM permissions for a user
   * PUT /api/users/:id/hbm-permissions
   */
  static async updatePermissions(req, res) {
    try {
      const { id } = req.params;
      const { allowed_checksheets, can_download_pdf, can_delete, can_edit_submitted } = req.body;

      await query(
        `INSERT INTO hbm_user_permissions (user_id, allowed_checksheets, can_download_pdf, can_delete, can_edit_submitted, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW())
         ON CONFLICT (user_id) DO UPDATE SET
           allowed_checksheets  = EXCLUDED.allowed_checksheets,
           can_download_pdf     = EXCLUDED.can_download_pdf,
           can_delete           = EXCLUDED.can_delete,
           can_edit_submitted   = EXCLUDED.can_edit_submitted,
           updated_at           = NOW()`,
        [id, allowed_checksheets, can_download_pdf, can_delete, can_edit_submitted]
      );

      res.json({ success: true, message: 'Permissions updated' });
    } catch (error) {
      console.error('Update permissions error:', error);
      res.status(500).json({ success: false, message: 'Failed to update permissions' });
    }
  }

  /**
   * Get Crane Maintenance section permissions for a user
   * GET /api/users/:id/crane-permissions
   */
  static async getCranePermissions(req, res) {
    try {
      const { id } = req.params;
      const result = await query(
        `SELECT allowed_sections FROM crane_user_permissions WHERE user_id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.json({ success: true, data: { allowed_sections: null } });
      }

      res.json({ success: true, data: result.rows[0] });
    } catch (error) {
      console.error('Get crane permissions error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch crane permissions' });
    }
  }

  /**
   * Update Crane Maintenance section permissions for a user
   * PUT /api/users/:id/crane-permissions
   */
  static async updateCranePermissions(req, res) {
    try {
      const { id } = req.params;
      const { allowed_sections } = req.body;

      await query(
        `INSERT INTO crane_user_permissions (user_id, allowed_sections, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (user_id) DO UPDATE SET
           allowed_sections = EXCLUDED.allowed_sections,
           updated_at       = NOW()`,
        [id, allowed_sections]
      );

      res.json({ success: true, message: 'Crane permissions updated' });
    } catch (error) {
      console.error('Update crane permissions error:', error);
      res.status(500).json({ success: false, message: 'Failed to update crane permissions' });
    }
  }

  /**
   * Get HOD review scope for a user
   * GET /api/users/:id/hod-permissions
   */
  static async getHodPermissions(req, res) {
    try {
      const { id } = req.params;
      const result = await query(
        `SELECT allowed_scope FROM hod_user_permissions WHERE user_id = $1`,
        [id]
      );
      if (result.rows.length === 0) {
        return res.json({ success: true, data: { allowed_scope: null } });
      }
      res.json({ success: true, data: result.rows[0] });
    } catch (error) {
      console.error('Get HOD permissions error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch HOD permissions' });
    }
  }

  /**
   * Update HOD review scope for a user
   * PUT /api/users/:id/hod-permissions
   * Body: { allowed_scope: null | { "HSM_CHECKSHEETS": ["fm-daily-checklist", ...] } }
   */
  static async updateHodPermissions(req, res) {
    try {
      const { id } = req.params;
      const { allowed_scope } = req.body;
      await query(
        `INSERT INTO hod_user_permissions (user_id, allowed_scope, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (user_id) DO UPDATE SET
           allowed_scope = EXCLUDED.allowed_scope,
           updated_at    = NOW()`,
        [id, allowed_scope == null ? null : JSON.stringify(allowed_scope)]
      );
      res.json({ success: true, message: 'HOD permissions updated' });
    } catch (error) {
      console.error('Update HOD permissions error:', error);
      res.status(500).json({ success: false, message: 'Failed to update HOD permissions' });
    }
  }

  /** GET /api/users/:id/hsm-permissions */
  static async getHsmPermissions(req, res) {
    try {
      const { id } = req.params;
      const result = await query(
        `SELECT allowed_checksheets, can_download_pdf, can_delete, can_edit_submitted
         FROM hsm_user_permissions WHERE user_id = $1`,
        [id]
      );
      if (result.rows.length === 0) {
        return res.json({ success: true, data: { allowed_checksheets: null, can_download_pdf: true, can_delete: false, can_edit_submitted: false } });
      }
      res.json({ success: true, data: result.rows[0] });
    } catch (error) {
      console.error('Get HSM permissions error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch HSM permissions' });
    }
  }

  /** PUT /api/users/:id/hsm-permissions */
  static async updateHsmPermissions(req, res) {
    try {
      const { id } = req.params;
      const { allowed_checksheets, can_download_pdf, can_delete, can_edit_submitted } = req.body;
      await query(
        `INSERT INTO hsm_user_permissions (user_id, allowed_checksheets, can_download_pdf, can_delete, can_edit_submitted, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW())
         ON CONFLICT (user_id) DO UPDATE SET
           allowed_checksheets  = EXCLUDED.allowed_checksheets,
           can_download_pdf     = EXCLUDED.can_download_pdf,
           can_delete           = EXCLUDED.can_delete,
           can_edit_submitted   = EXCLUDED.can_edit_submitted,
           updated_at           = NOW()`,
        [id, allowed_checksheets, can_download_pdf, can_delete, can_edit_submitted]
      );
      res.json({ success: true, message: 'HSM permissions updated' });
    } catch (error) {
      console.error('Update HSM permissions error:', error);
      res.status(500).json({ success: false, message: 'Failed to update HSM permissions' });
    }
  }

  /** GET /api/users/:id/ptm-permissions */
  static async getPtmPermissions(req, res) {
    try {
      const { id } = req.params;
      const result = await query(
        `SELECT allowed_checksheets, can_download_pdf, can_delete, can_edit_submitted
         FROM ptm_user_permissions WHERE user_id = $1`,
        [id]
      );
      if (result.rows.length === 0) {
        return res.json({ success: true, data: { allowed_checksheets: null, can_download_pdf: true, can_delete: false, can_edit_submitted: false } });
      }
      res.json({ success: true, data: result.rows[0] });
    } catch (error) {
      console.error('Get PTM permissions error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch PTM permissions' });
    }
  }

  /** PUT /api/users/:id/ptm-permissions */
  static async updatePtmPermissions(req, res) {
    try {
      const { id } = req.params;
      const { allowed_checksheets, can_download_pdf, can_delete, can_edit_submitted } = req.body;
      await query(
        `INSERT INTO ptm_user_permissions (user_id, allowed_checksheets, can_download_pdf, can_delete, can_edit_submitted, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW())
         ON CONFLICT (user_id) DO UPDATE SET
           allowed_checksheets  = EXCLUDED.allowed_checksheets,
           can_download_pdf     = EXCLUDED.can_download_pdf,
           can_delete           = EXCLUDED.can_delete,
           can_edit_submitted   = EXCLUDED.can_edit_submitted,
           updated_at           = NOW()`,
        [id, allowed_checksheets, can_download_pdf, can_delete, can_edit_submitted]
      );
      res.json({ success: true, message: 'PTM permissions updated' });
    } catch (error) {
      console.error('Update PTM permissions error:', error);
      res.status(500).json({ success: false, message: 'Failed to update PTM permissions' });
    }
  }

  /** GET /api/users/:id/sms-permissions */
  static async getSmsPermissions(req, res) {
    try {
      const { id } = req.params;
      const result = await query(
        `SELECT allowed_checksheets, can_download_pdf, can_delete, can_edit_submitted
         FROM sms_user_permissions WHERE user_id = $1`,
        [id]
      );
      if (result.rows.length === 0) {
        return res.json({ success: true, data: { allowed_checksheets: null, can_download_pdf: true, can_delete: false, can_edit_submitted: false } });
      }
      res.json({ success: true, data: result.rows[0] });
    } catch (error) {
      console.error('Get SMS permissions error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch SMS permissions' });
    }
  }

  /** PUT /api/users/:id/sms-permissions */
  static async updateSmsPermissions(req, res) {
    try {
      const { id } = req.params;
      const { allowed_checksheets, can_download_pdf, can_delete, can_edit_submitted } = req.body;
      await query(
        `INSERT INTO sms_user_permissions (user_id, allowed_checksheets, can_download_pdf, can_delete, can_edit_submitted, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW())
         ON CONFLICT (user_id) DO UPDATE SET
           allowed_checksheets  = EXCLUDED.allowed_checksheets,
           can_download_pdf     = EXCLUDED.can_download_pdf,
           can_delete           = EXCLUDED.can_delete,
           can_edit_submitted   = EXCLUDED.can_edit_submitted,
           updated_at           = NOW()`,
        [id, allowed_checksheets == null ? null : JSON.stringify(allowed_checksheets), can_download_pdf, can_delete, can_edit_submitted]
      );
      res.json({ success: true, message: 'SMS permissions updated' });
    } catch (error) {
      console.error('Update SMS permissions error:', error);
      res.status(500).json({ success: false, message: 'Failed to update SMS permissions' });
    }
  }

  /**
   * Delete user (Admin only)
   * DELETE /api/users/:id
   */
  static async deleteUser(req, res) {
    try {
      const { id } = req.params;

      const result = await query(
        'DELETE FROM users WHERE id = $1 RETURNING id, username',
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.json({
        success: true,
        message: 'User deleted successfully',
        data: result.rows[0]
      });

    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete user'
      });
    }
  }

  /** GET /api/users/:id/all-permissions — all module permissions in one call */
  static async getAllPermissions(req, res) {
    try {
      const { id } = req.params;

      const [hbm, sms, hsm, ptm, crane] = await Promise.all([
        query(`SELECT allowed_checksheets FROM hbm_user_permissions WHERE user_id = $1`, [id]),
        query(`SELECT allowed_checksheets FROM sms_user_permissions WHERE user_id = $1`, [id]),
        query(`SELECT allowed_checksheets FROM hsm_user_permissions WHERE user_id = $1`, [id]),
        query(`SELECT allowed_checksheets FROM ptm_user_permissions WHERE user_id = $1`, [id]),
        query(`SELECT allowed_sections FROM crane_user_permissions WHERE user_id = $1`, [id]),
      ]);

      res.json({
        success: true,
        data: {
          hbm:   hbm.rows[0]?.allowed_checksheets   ?? null,
          sms:   sms.rows[0]?.allowed_checksheets   ?? null,
          hsm:   hsm.rows[0]?.allowed_checksheets   ?? null,
          ptm:   ptm.rows[0]?.allowed_checksheets   ?? null,
          crane: crane.rows[0]?.allowed_sections    ?? null,
        }
      });
    } catch (error) {
      console.error('Get all permissions error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch permissions' });
    }
  }
}

module.exports = UserController;
