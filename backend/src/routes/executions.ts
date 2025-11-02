import { Router } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import {
  getExecutionById,
  getExecutionsByWorkflowId,
  getExecutionsByUserId,
  updateExecution,
} from '../db/executionRepository';
import { getWorkflowById } from '../db/workflowRepository';
import { queueExecution } from '../queue/queue';

export const executionRouter = Router();

executionRouter.use(authenticate);

// List executions
executionRouter.get('/', async (req: AuthRequest, res, next) => {
  try {
    const limit = parseInt(req.query.limit as string) || 100;
    const executions = await getExecutionsByUserId(req.user!.id, limit);
    res.json(executions);
  } catch (error) {
    next(error);
  }
});

// Get execution by ID
executionRouter.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const execution = await getExecutionById(req.params.id);
    if (!execution) {
      throw new AppError('Execution not found', 404);
    }

    // Verify ownership
    const workflow = await getWorkflowById(execution.workflow_id);
    if (!workflow || workflow.user_id !== req.user!.id) {
      throw new AppError('Unauthorized', 403);
    }

    res.json(execution);
  } catch (error) {
    next(error);
  }
});

// Retry failed execution
executionRouter.post('/:id/retry', async (req: AuthRequest, res, next) => {
  try {
    const execution = await getExecutionById(req.params.id);
    if (!execution) {
      throw new AppError('Execution not found', 404);
    }

    const workflow = await getWorkflowById(execution.workflow_id);
    if (!workflow || workflow.user_id !== req.user!.id) {
      throw new AppError('Unauthorized', 403);
    }

    // Queue retry
    const newExecution = await queueExecution(
      execution.workflow_id,
      execution.trigger_data,
      req.user!.id
    );
    res.json({ execution_id: newExecution.id, message: 'Retry queued' });
  } catch (error) {
    next(error);
  }
});

// Cancel running execution
executionRouter.post('/:id/cancel', async (req: AuthRequest, res, next) => {
  try {
    const execution = await getExecutionById(req.params.id);
    if (!execution) {
      throw new AppError('Execution not found', 404);
    }

    const workflow = await getWorkflowById(execution.workflow_id);
    if (!workflow || workflow.user_id !== req.user!.id) {
      throw new AppError('Unauthorized', 403);
    }

    if (execution.status !== 'running') {
      throw new AppError('Execution is not running', 400);
    }

    await updateExecution(req.params.id, {
      status: 'cancelled',
      completed_at: new Date(),
    });

    res.json({ message: 'Execution cancelled' });
  } catch (error) {
    next(error);
  }
});

// Get executions for a workflow
executionRouter.get('/workflow/:workflowId', async (req: AuthRequest, res, next) => {
  try {
    const workflow = await getWorkflowById(req.params.workflowId);
    if (!workflow || workflow.user_id !== req.user!.id) {
      throw new AppError('Unauthorized', 403);
    }

    const executions = await getExecutionsByWorkflowId(req.params.workflowId);
    res.json(executions);
  } catch (error) {
    next(error);
  }
});
