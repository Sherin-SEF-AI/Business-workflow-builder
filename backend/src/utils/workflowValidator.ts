import { WorkflowDefinition, WorkflowStep, AppName, ActionName, Operator } from '@workflow-automation/shared';

interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateWorkflow(workflow: WorkflowDefinition): ValidationResult {
  const errors: string[] = [];

  // Validate trigger
  if (!workflow.trigger) {
    errors.push('Workflow must have a trigger');
    return { valid: false, errors };
  }

  const { trigger } = workflow;
  if (!['webhook', 'app_event', 'schedule'].includes(trigger.type)) {
    errors.push(`Invalid trigger type: ${trigger.type}`);
  }

  const validApps: AppName[] = ['gmail', 'slack', 'jira', 'salesforce', 'discord', 'webhook', 'schedule'];
  if (!validApps.includes(trigger.app)) {
    errors.push(`Invalid app: ${trigger.app}`);
  }

  if (!trigger.event || typeof trigger.event !== 'string') {
    errors.push('Trigger must have an event');
  }

  // Validate steps
  if (!workflow.steps || !Array.isArray(workflow.steps)) {
    errors.push('Workflow must have a steps array');
    return { valid: false, errors };
  }

  // Check for duplicate step IDs
  const stepIds = new Set<string>();
  
  function validateStep(step: WorkflowStep, parentPath: string = ''): void {
    const stepPath = parentPath ? `${parentPath}.${step.id}` : step.id;
    
    if (stepIds.has(step.id)) {
      errors.push(`Duplicate step ID: ${step.id}`);
    }
    stepIds.add(step.id);

    if (step.type === 'action') {
      if (!validApps.includes(step.app)) {
        errors.push(`Invalid app in step ${step.id}: ${step.app}`);
      }
      
      const validActions: ActionName[] = ['send_message', 'send_email', 'create_ticket', 'update_record', 'add_comment'];
      if (!validActions.includes(step.action)) {
        errors.push(`Invalid action in step ${step.id}: ${step.action}`);
      }

      if (!step.inputs || typeof step.inputs !== 'object') {
        errors.push(`Step ${step.id} must have inputs object`);
      }
    } else if (step.type === 'condition') {
      if (!step.if_condition) {
        errors.push(`Condition step ${step.id} must have if_condition`);
      } else {
        const validOperators: Operator[] = ['contains', 'equals', 'not_equals', 'starts_with', 'gt', 'lt'];
        if (!validOperators.includes(step.if_condition.operator)) {
          errors.push(`Invalid operator in step ${step.id}: ${step.if_condition.operator}`);
        }
      }

      if (!step.then || !Array.isArray(step.then)) {
        errors.push(`Condition step ${step.id} must have then array`);
      } else {
        step.then.forEach((nestedStep) => validateStep(nestedStep, stepPath));
      }

      if (step.else && Array.isArray(step.else)) {
        step.else.forEach((nestedStep) => validateStep(nestedStep, stepPath));
      }
    } else if (step.type === 'loop') {
      if (!step.loop_on) {
        errors.push(`Loop step ${step.id} must have loop_on`);
      }

      if (!step.loop_steps || !Array.isArray(step.loop_steps) || step.loop_steps.length === 0) {
        errors.push(`Loop step ${step.id} must have loop_steps array`);
      } else {
        step.loop_steps.forEach((nestedStep) => validateStep(nestedStep, stepPath));
      }
    } else {
      errors.push(`Invalid step type in step ${step.id}: ${step.type}`);
    }
  }

  workflow.steps.forEach((step) => validateStep(step));

  return {
    valid: errors.length === 0,
    errors,
  };
}
