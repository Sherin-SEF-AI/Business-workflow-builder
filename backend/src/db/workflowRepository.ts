import { pool } from './init';
import { Workflow, WorkflowDefinition } from '@workflow-automation/shared';

export async function createWorkflow(
  userId: string,
  name: string,
  description: string | undefined,
  workflow: WorkflowDefinition
): Promise<Workflow> {
  const result = await pool.query(
    `INSERT INTO workflows (user_id, name, description, trigger, steps, is_active)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      userId,
      name,
      description || null,
      JSON.stringify(workflow.trigger),
      JSON.stringify(workflow.steps),
      false,
    ]
  );

  return mapRowToWorkflow(result.rows[0]);
}

export async function getWorkflowById(id: string): Promise<Workflow | null> {
  const result = await pool.query('SELECT * FROM workflows WHERE id = $1', [id]);
  if (result.rows.length === 0) return null;
  return mapRowToWorkflow(result.rows[0]);
}

export async function getWorkflowsByUserId(userId: string): Promise<Workflow[]> {
  const result = await pool.query(
    'SELECT * FROM workflows WHERE user_id = $1 ORDER BY created_at DESC',
    [userId]
  );
  return result.rows.map(mapRowToWorkflow);
}

export async function updateWorkflow(
  id: string,
  userId: string,
  updates: Partial<{
    name: string;
    description: string;
    workflow: WorkflowDefinition;
    is_active: boolean;
  }>
): Promise<Workflow | null> {
  const fields: string[] = [];
  const values: any[] = [];
  let paramIndex = 1;

  if (updates.name !== undefined) {
    fields.push(`name = $${paramIndex++}`);
    values.push(updates.name);
  }
  if (updates.description !== undefined) {
    fields.push(`description = $${paramIndex++}`);
    values.push(updates.description);
  }
  if (updates.workflow !== undefined) {
    fields.push(`trigger = $${paramIndex++}`);
    values.push(JSON.stringify(updates.workflow.trigger));
    fields.push(`steps = $${paramIndex++}`);
    values.push(JSON.stringify(updates.workflow.steps));
  }
  if (updates.is_active !== undefined) {
    fields.push(`is_active = $${paramIndex++}`);
    values.push(updates.is_active);
  }

  if (fields.length === 0) {
    return getWorkflowById(id);
  }

  fields.push(`updated_at = NOW()`);
  values.push(id, userId);

  const result = await pool.query(
    `UPDATE workflows SET ${fields.join(', ')} 
     WHERE id = $${paramIndex++} AND user_id = $${paramIndex++}
     RETURNING *`,
    values
  );

  if (result.rows.length === 0) return null;
  return mapRowToWorkflow(result.rows[0]);
}

export async function deleteWorkflow(id: string, userId: string): Promise<boolean> {
  const result = await pool.query(
    'DELETE FROM workflows WHERE id = $1 AND user_id = $2',
    [id, userId]
  );
  return result.rowCount! > 0;
}

export async function getActiveWorkflowsByTrigger(
  triggerType: string,
  app: string,
  event: string
): Promise<Workflow[]> {
  const result = await pool.query(
    `SELECT * FROM workflows 
     WHERE is_active = true 
     AND trigger->>'type' = $1 
     AND trigger->>'app' = $2 
     AND trigger->>'event' = $3`,
    [triggerType, app, event]
  );
  return result.rows.map(mapRowToWorkflow);
}

function mapRowToWorkflow(row: any): Workflow {
  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    description: row.description,
    workflow: {
      trigger: row.trigger,
      steps: row.steps,
    },
    is_active: row.is_active,
    created_at: row.created_at,
    updated_at: row.updated_at,
    execution_count: row.execution_count || 0,
    last_execution_at: row.last_execution_at || undefined,
  };
}
