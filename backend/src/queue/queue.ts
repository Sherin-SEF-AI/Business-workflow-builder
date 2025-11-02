import { Queue, Worker } from 'bullmq';
import Redis from 'ioredis';
import { executeWorkflow } from '../services/workflowEngine';
import { getWorkflowById } from '../db/workflowRepository';
import {
  createExecution,
  updateExecution,
} from '../db/executionRepository';

const connection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

export const workflowQueue = new Queue('workflow-execution', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: {
      age: 3600, // Keep completed jobs for 1 hour
    },
    removeOnFail: {
      age: 86400, // Keep failed jobs for 24 hours
    },
  },
});

export async function initializeQueue() {
  const worker = new Worker(
    'workflow-execution',
    async (job) => {
      const { workflowId, triggerData, userId } = job.data;
      const executionId = job.id as string;

      console.log(`Executing workflow ${workflowId}, execution ${executionId}`);

      // Update execution status to running
      await updateExecution(executionId, {
        status: 'running',
      });

      try {
        // Get workflow
        const workflow = await getWorkflowById(workflowId);
        if (!workflow) {
          throw new Error('Workflow not found');
        }

        if (!workflow.is_active) {
          throw new Error('Workflow is not active');
        }

        // Execute workflow
        const startTime = Date.now();
        const stepResults = await executeWorkflow(
          workflow.workflow,
          triggerData,
          userId
        );
        const duration = Date.now() - startTime;

        // Update execution with results
        await updateExecution(executionId, {
          status: 'success',
          step_results: stepResults,
          completed_at: new Date(),
          duration_ms: duration,
        });

        // Update workflow execution stats
        // TODO: Update workflow.execution_count and last_execution_at

        return { success: true, stepResults };
      } catch (error: any) {
        console.error(`Workflow execution error: ${error.message}`, error);

        // Update execution with error
        await updateExecution(executionId, {
          status: 'failed',
          error_message: error.message,
          completed_at: new Date(),
        });

        throw error;
      }
    },
    {
      connection,
      concurrency: 10, // Process up to 10 workflows concurrently
    }
  );

  worker.on('completed', (job) => {
    console.log(`Workflow execution ${job.id} completed`);
  });

  worker.on('failed', (job, err) => {
    console.error(`Workflow execution ${job?.id} failed:`, err.message);
  });

  console.log('✅ Workflow queue initialized');
}

export async function queueExecution(
  workflowId: string,
  triggerData: Record<string, any>,
  userId: string
) {
  // Create execution record
  const execution = await createExecution(workflowId, triggerData);

  // Queue job
  await workflowQueue.add(
    'execute',
    {
      workflowId,
      triggerData,
      userId,
    },
    {
      jobId: execution.id,
    }
  );

  return execution;
}
