import { pool } from './init';
import { AppConnection, AppName } from '@workflow-automation/shared';

export async function createConnection(
  userId: string,
  appName: AppName,
  accessToken: string,
  refreshToken?: string,
  expiresAt?: Date
): Promise<AppConnection> {
  const result = await pool.query(
    `INSERT INTO app_connections (user_id, app_name, access_token, refresh_token, expires_at)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id, app_name) 
     DO UPDATE SET 
       access_token = EXCLUDED.access_token,
       refresh_token = EXCLUDED.refresh_token,
       expires_at = EXCLUDED.expires_at,
       updated_at = NOW(),
       is_active = true
     RETURNING *`,
    [userId, appName, accessToken, refreshToken || null, expiresAt || null]
  );

  return mapRowToConnection(result.rows[0]);
}

export async function getConnection(
  userId: string,
  appName: AppName
): Promise<AppConnection | null> {
  const result = await pool.query(
    'SELECT * FROM app_connections WHERE user_id = $1 AND app_name = $2 AND is_active = true',
    [userId, appName]
  );
  if (result.rows.length === 0) return null;
  return mapRowToConnection(result.rows[0]);
}

export async function getConnectionsByUserId(userId: string): Promise<AppConnection[]> {
  const result = await pool.query(
    'SELECT * FROM app_connections WHERE user_id = $1 ORDER BY created_at DESC',
    [userId]
  );
  return result.rows.map(mapRowToConnection);
}

export async function deleteConnection(id: string, userId: string): Promise<boolean> {
  const result = await pool.query(
    'UPDATE app_connections SET is_active = false WHERE id = $1 AND user_id = $2',
    [id, userId]
  );
  return result.rowCount! > 0;
}

function mapRowToConnection(row: any): AppConnection {
  return {
    id: row.id,
    user_id: row.user_id,
    app_name: row.app_name as AppName,
    access_token: row.access_token,
    refresh_token: row.refresh_token || undefined,
    expires_at: row.expires_at || undefined,
    is_active: row.is_active,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}
