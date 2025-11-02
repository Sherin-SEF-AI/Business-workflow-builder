export type TriggerType = 'webhook' | 'app_event' | 'schedule';
export type AppName = 'gmail' | 'slack' | 'jira' | 'salesforce' | 'discord' | 'webhook' | 'schedule';
export type LogicType = 'action' | 'condition' | 'loop';
export type ActionName = 'send_message' | 'send_email' | 'create_ticket' | 'update_record' | 'add_comment';
export type Operator = 'contains' | 'equals' | 'not_equals' | 'starts_with' | 'gt' | 'lt';

export interface TriggerCondition {
  field: string;
  operator: Operator;
  value: string;
}

export interface Trigger {
  type: TriggerType;
  app: AppName;
  event: string;
  conditions?: TriggerCondition;
}

export interface ActionInputs {
  [key: string]: string | number | boolean;
}

export interface ActionStep {
  id: string;
  type: 'action';
  app: AppName;
  action: ActionName;
  inputs: ActionInputs;
}

export interface ConditionStep {
  id: string;
  type: 'condition';
  if_condition: {
    field: string;
    operator: Operator;
    value: string | number;
  };
  then: WorkflowStep[];
  else?: WorkflowStep[];
}

export interface LoopStep {
  id: string;
  type: 'loop';
  loop_on: string;
  loop_steps: WorkflowStep[];
}

export type WorkflowStep = ActionStep | ConditionStep | LoopStep;

export interface WorkflowDefinition {
  trigger: Trigger;
  steps: WorkflowStep[];
}

export interface Workflow {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  workflow: WorkflowDefinition;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
  execution_count: number;
  last_execution_at?: Date;
}

export type ExecutionStatus = 'pending' | 'running' | 'success' | 'failed' | 'cancelled';

export interface Execution {
  id: string;
  workflow_id: string;
  status: ExecutionStatus;
  trigger_data: Record<string, any>;
  step_results: Record<string, any>;
  error_message?: string;
  started_at: Date;
  completed_at?: Date;
  duration_ms?: number;
}

export interface AppConnection {
  id: string;
  user_id: string;
  app_name: AppName;
  access_token: string; // encrypted
  refresh_token?: string; // encrypted
  expires_at?: Date;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}
