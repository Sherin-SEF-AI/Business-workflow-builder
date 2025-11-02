import { WorkflowDefinition, WorkflowStep, AppName } from '@workflow-automation/shared';
import { executeAction } from './appIntegrations';
import { getConnection } from '../db/connectionRepository';

interface ExecutionContext {
  triggerData: Record<string, any>;
  stepResults: Record<string, any>;
  userId: string;
}

export async function executeWorkflow(
  workflow: WorkflowDefinition,
  triggerData: Record<string, any>,
  userId: string
): Promise<Record<string, any>> {
  const context: ExecutionContext = {
    triggerData,
    stepResults: {},
    userId,
  };

  // Execute steps sequentially
  for (const step of workflow.steps) {
    await executeStep(step, context);
  }

  return context.stepResults;
}

async function executeStep(
  step: WorkflowStep,
  context: ExecutionContext
): Promise<void> {
  if (step.type === 'action') {
    // Resolve inputs with variable substitution
    const resolvedInputs = resolveVariables(step.inputs, context);
    
    // Get app connection
    const connection = await getConnection(context.userId, step.app);
    if (!connection || !connection.is_active) {
      throw new Error(`No active connection for app: ${step.app}`);
    }

    // Execute action
    const result = await executeAction(
      step.app,
      step.action,
      resolvedInputs,
      connection
    );

    context.stepResults[step.id] = result;
  } else if (step.type === 'condition') {
    const condition = step.if_condition;
    const fieldValue = resolveVariable(condition.field, context);
    const passed = evaluateCondition(fieldValue, condition.operator, condition.value);

    const branches = passed ? step.then : (step.else || []);
    for (const nestedStep of branches) {
      await executeStep(nestedStep, context);
    }
  } else if (step.type === 'loop') {
    const arrayValue = resolveVariable(step.loop_on, context);
    
    if (!Array.isArray(arrayValue)) {
      throw new Error(`Loop step ${step.id}: loop_on must resolve to an array`);
    }

    for (const item of arrayValue) {
      // Create temporary context with current item
      const loopContext = {
        ...context,
        triggerData: {
          ...context.triggerData,
          loop_item: item,
        },
      };

      for (const nestedStep of step.loop_steps) {
        await executeStep(nestedStep, loopContext);
      }
    }
  }
}

function resolveVariables(
  obj: Record<string, any>,
  context: ExecutionContext
): Record<string, any> {
  const resolved: Record<string, any> = {};

  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      resolved[key] = resolveVariableString(value, context);
    } else if (typeof value === 'object' && value !== null) {
      if (Array.isArray(value)) {
        resolved[key] = value.map((item) =>
          typeof item === 'string' ? resolveVariableString(item, context) : item
        );
      } else {
        resolved[key] = resolveVariables(value, context);
      }
    } else {
      resolved[key] = value;
    }
  }

  return resolved;
}

function resolveVariableString(
  template: string,
  context: ExecutionContext
): string {
  return template.replace(/\$\{([^}]+)\}/g, (match, path) => {
    const value = resolveVariable(path, context);
    return value !== undefined && value !== null ? String(value) : match;
  });
}

function resolveVariable(
  path: string,
  context: ExecutionContext
): any {
  const parts = path.split('.');
  let current: any = null;
  let source: any = null;

  // Determine source
  if (parts[0] === 'trigger') {
    source = context.triggerData;
    parts.shift(); // Remove 'trigger'
  } else if (parts[0].startsWith('step_')) {
    const stepId = parts[0];
    source = context.stepResults[stepId];
    if (!source) {
      throw new Error(`Step ${stepId} has not been executed yet`);
    }
    parts.shift(); // Remove step ID
  } else {
    // Try trigger first, then step results
    if (context.triggerData[parts[0]] !== undefined) {
      source = context.triggerData;
    } else {
      // Search through step results
      for (const stepId in context.stepResults) {
        if (context.stepResults[stepId]?.[parts[0]] !== undefined) {
          source = context.stepResults[stepId];
          break;
        }
      }
      if (!source) {
        throw new Error(`Variable ${path} not found`);
      }
    }
  }

  // Navigate through nested properties
  current = source;
  for (const part of parts) {
    if (current === null || current === undefined) {
      throw new Error(`Variable ${path} is null or undefined at ${part}`);
    }
    current = current[part];
  }

  return current;
}

function evaluateCondition(
  fieldValue: any,
  operator: string,
  compareValue: string | number
): boolean {
  switch (operator) {
    case 'contains':
      return String(fieldValue).includes(String(compareValue));
    case 'equals':
      return String(fieldValue) === String(compareValue);
    case 'not_equals':
      return String(fieldValue) !== String(compareValue);
    case 'starts_with':
      return String(fieldValue).startsWith(String(compareValue));
    case 'gt':
      return Number(fieldValue) > Number(compareValue);
    case 'lt':
      return Number(fieldValue) < Number(compareValue);
    default:
      throw new Error(`Unknown operator: ${operator}`);
  }
}
