import { pool } from './init';
import { Execution, ExecutionStatus } from '@workflow-automation/shared';

export async function createExecution(
  workflowId: string,
  triggerData: Record<string, any>
): Promise<Execution> {
  const result = await pool.query(
    `INSERT INTO executions (workflow_id, status, trigger_data, step_results)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [workflowId, 'pending', JSON.stringify(triggerData), JSON.stringify({})]
  );

  return mapRowToExecution(result.rows[0]);
}

export async function getExecutionById(id: string): Promise<Execution | null> {
  const result = await pool.query('SELECT * FROM executions WHERE id = $1', [id]);
  if (result.rows.length === 0) return null;
  return mapRowToExecution(result.rows[0]);
}

export async function getExecutionsByWorkflowId(workflowId: string): Promise<Execution[]> {
  const result = await pool.query(
    'SELECT * FROM executions WHERE workflow_id = $1 ORDER BY started_at DESC',
    [workflowId]
  );
  return result.rows.map(mapRowToExecution);
}

export async function getExecutionsByUserId(userId: string, limit: number = 100): Promise<Execution[]> {
  const result = await pool.query(
    `SELECT e.* FROM executions e
     JOIN workflows w ON e.workflow_id = w.id
     WHERE w.user_id = $1
     ORDER BY e.started_at DESC
     LIMIT $2`,
    [userId, limit]
  );
  return result.rows.map(mapRowToExecution);
}

export async function updateExecution(
  id: string,
  updates: Partial<{
    status: ExecutionStatus;
    step_results: Record<string, any>;
    error_message: string;
    completed_at: Date;
    duration_ms: number;
  }>
): Promise<Execution | null> {
  const fields: string[] = [];
  const values: any[] = [];
  let paramIndex = 1;

  if (updates.status !== undefined) {
    fields.push(`status = $${paramIndex++}`);
    values.push(updates.status);
  }
  if (updates.step_results !== undefined) {
    fields.push(`step_results = $${paramIndex++}`);
    values.push(JSON.stringify(updates.step_results));
  }
  if (updates.error_message !== undefined) {
    fields.push(`error_message = $${paramIndex++}`);
    values.push(updates.error_message);
  }
  if (updates.completed_at !== undefined) {
    fields.push(`completed_at = $${paramIndex++}`);
    values.push(updates.completed_at);
  }
  if (updates.duration_ms !== undefined) {
    fields.push(`duration_ms = $${paramIndex++}`);
    values.push(updates.duration_ms);
  }

  if (fields.length === 0) {
    return getExecutionById(id);
  }

  values.push(id);

  const result = await pool.query(
    `UPDATE executions SET ${fields.join(', ')} 
     WHERE id = $${paramIndex++}
     RETURNING *`,
    values
  );

  if (result.rows.length === 0) return null;
  return mapRowToExecution(result.rows[0]);
}

function mapRowToExecution(row: any): Execution {
  return {
    id: row.id,
    workflow_id: row.workflow_id,
    status: row.status as ExecutionStatus,
    trigger_data: row.trigger_data || {},
    step_results: row.step_results || {},
    error_message: row.error_message || undefined,
    started_at: row.started_at,
    completed_at: row.completed_at || undefined,
    duration_ms: row.duration_ms || undefined,
  };
}
