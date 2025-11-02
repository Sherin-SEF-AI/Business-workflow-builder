import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import {
  generateWorkflowFromText,
  improveWorkflow,
  explainWorkflow,
} from '../services/aiService';
import { WorkflowDefinition } from '@workflow-automation/shared';

export const aiRouter = Router();

aiRouter.use(authenticate);

// Generate workflow from text
aiRouter.post('/generate', async (req, res, next) => {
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

// Improve workflow
aiRouter.post('/improve', async (req, res, next) => {
  try {
    const { workflow, suggestions } = req.body;
    if (!workflow || !suggestions) {
      throw new AppError('Workflow and suggestions are required', 400);
    }

    const improved = await improveWorkflow(workflow as WorkflowDefinition, suggestions);
    res.json({ workflow: improved });
  } catch (error) {
    next(error);
  }
});

// Explain workflow
aiRouter.post('/explain', async (req, res, next) => {
  try {
    const { workflow } = req.body;
    if (!workflow) {
      throw new AppError('Workflow is required', 400);
    }

    const explanation = await explainWorkflow(workflow as WorkflowDefinition);
    res.json({ explanation });
  } catch (error) {
    next(error);
  }
});
