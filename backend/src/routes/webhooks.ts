import { Router } from 'express';
import { pool } from '../db/init';
import { queueExecution } from '../queue/queue';
import { getActiveWorkflowsByTrigger } from '../db/workflowRepository';

export const webhookRouter = Router();

// Receive webhook trigger
webhookRouter.post('/:workflowId', async (req, res, next) => {
  try {
    const { workflowId } = req.params;
    const triggerData = req.body;

    // Find active workflows with webhook trigger
    const workflows = await getActiveWorkflowsByTrigger('webhook', 'webhook', 'http_post');
    
    // Find matching workflow
    const workflow = workflows.find(w => w.id === workflowId);
    if (!workflow) {
      return res.status(404).json({ error: 'Workflow not found or inactive' });
    }

    // Queue execution
    await queueExecution(workflow.id, triggerData, workflow.user_id);

    res.json({ message: 'Webhook received and queued' });
  } catch (error) {
    next(error);
  }
});

// Get webhook URL
webhookRouter.get('/:workflowId/url', async (req, res, next) => {
  try {
    const { workflowId } = req.params;
    const baseUrl = process.env.BASE_URL || 'http://localhost:3001';
    const webhookUrl = `${baseUrl}/api/webhooks/${workflowId}`;
    
    res.json({ url: webhookUrl });
  } catch (error) {
    next(error);
  }
});
