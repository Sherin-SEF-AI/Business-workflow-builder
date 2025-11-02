import { Router } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import {
  createWorkflow,
  getWorkflowById,
  getWorkflowsByUserId,
  updateWorkflow,
  deleteWorkflow,
} from '../db/workflowRepository';
import { generateWorkflowFromText } from '../services/aiService';
import { validateWorkflow } from '../utils/workflowValidator';
import { queueExecution } from '../queue/queue';

export const workflowRouter = Router();

// All routes require authentication
workflowRouter.use(authenticate);

// Generate workflow from natural language
workflowRouter.post('/generate', async (req: AuthRequest, res, next) => {
  try {
    const { description } = req.body;
    if (!description || typeof description !== 'string') {
      throw new AppError('Description is required', 400);
    }

    const workflow = await generateWorkflowFromText(description);
    res.json({ workflow });
  } catch (error) {
    next(error);
  }
});

// Validate workflow JSON
workflowRouter.post('/validate', (req, res, next) => {
  try {
    const { workflow } = req.body;
    if (!workflow) {
      throw new AppError('Workflow is required', 400);
    }

    const result = validateWorkflow(workflow);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

// Create workflow
workflowRouter.post('/', async (req: AuthRequest, res, next) => {
  try {
    const { name, description, workflow } = req.body;
    if (!name || !workflow) {
      throw new AppError('Name and workflow are required', 400);
    }

    const validationResult = validateWorkflow(workflow);
    if (!validationResult.valid) {
      throw new AppError(`Invalid workflow: ${validationResult.errors.join(', ')}`, 400);
    }

    const created = await createWorkflow(req.user!.id, name, description, workflow);
    res.status(201).json(created);
  } catch (error) {
    next(error);
  }
});

// List workflows
workflowRouter.get('/', async (req: AuthRequest, res, next) => {
  try {
    const workflows = await getWorkflowsByUserId(req.user!.id);
    res.json(workflows);
  } catch (error) {
    next(error);
  }
});

// Get workflow by ID
workflowRouter.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const workflow = await getWorkflowById(req.params.id);
    if (!workflow) {
      throw new AppError('Workflow not found', 404);
    }

    if (workflow.user_id !== req.user!.id) {
      throw new AppError('Unauthorized', 403);
    }

    res.json(workflow);
  } catch (error) {
    next(error);
  }
});

// Update workflow
workflowRouter.put('/:id', async (req: AuthRequest, res, next) => {
  try {
    const workflow = await getWorkflowById(req.params.id);
    if (!workflow || workflow.user_id !== req.user!.id) {
      throw new AppError('Workflow not found', 404);
    }

    const updates: any = {};
    if (req.body.name !== undefined) updates.name = req.body.name;
    if (req.body.description !== undefined) updates.description = req.body.description;
    if (req.body.workflow !== undefined) {
      const validationResult = validateWorkflow(req.body.workflow);
      if (!validationResult.valid) {
        throw new AppError(`Invalid workflow: ${validationResult.errors.join(', ')}`, 400);
      }
      updates.workflow = req.body.workflow;
    }
    if (req.body.is_active !== undefined) updates.is_active = req.body.is_active;

    const updated = await updateWorkflow(req.params.id, req.user!.id, updates);
    res.json(updated);
  } catch (error) {
    next(error);
  }
});

// Delete workflow
workflowRouter.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    const deleted = await deleteWorkflow(req.params.id, req.user!.id);
    if (!deleted) {
      throw new AppError('Workflow not found', 404);
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

// Activate workflow
workflowRouter.post('/:id/activate', async (req: AuthRequest, res, next) => {
  try {
    const workflow = await getWorkflowById(req.params.id);
    if (!workflow || workflow.user_id !== req.user!.id) {
      throw new AppError('Workflow not found', 404);
    }

    const updated = await updateWorkflow(req.params.id, req.user!.id, { is_active: true });
    res.json(updated);
  } catch (error) {
    next(error);
  }
});

// Deactivate workflow
workflowRouter.post('/:id/deactivate', async (req: AuthRequest, res, next) => {
  try {
    const workflow = await getWorkflowById(req.params.id);
    if (!workflow || workflow.user_id !== req.user!.id) {
      throw new AppError('Workflow not found', 404);
    }

    const updated = await updateWorkflow(req.params.id, req.user!.id, { is_active: false });
    res.json(updated);
  } catch (error) {
    next(error);
  }
});

// Test workflow with sample data
workflowRouter.post('/:id/test', async (req: AuthRequest, res, next) => {
  try {
    const workflow = await getWorkflowById(req.params.id);
    if (!workflow || workflow.user_id !== req.user!.id) {
      throw new AppError('Workflow not found', 404);
    }

    const sampleData = req.body.trigger_data || {};
    
    // Queue test execution
    const execution = await queueExecution(workflow.id, sampleData, req.user!.id);
    res.json({ execution_id: execution.id, message: 'Test execution queued' });
  } catch (error) {
    next(error);
  }
});
