import OpenAI from 'openai';
import { WorkflowDefinition, AppName, ActionName } from '@workflow-automation/shared';
import { validateWorkflow } from '../utils/workflowValidator';

// Lazy-load OpenAI client
let openai: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (!openai) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY environment variable is not set');
    }
    openai = new OpenAI({ apiKey });
  }
  return openai;
}

const SYSTEM_PROMPT = `You are an expert workflow automation engineer. Your task is to convert a user's natural language request into a structured JSON workflow.

RULES:
- Workflow MUST start with exactly one trigger
- Every step MUST have a unique ID (step_1, step_2, step_1_1 for nested)
- Use variable notation for referencing data: ${'${'}trigger.field_name${'}'} or ${'${'}step_id.output_field${'}'}
- Condition steps MUST have a 'then' branch; 'else' is optional
- Loop steps MUST have 'loop_steps' array populated
- Map user intent precisely to available apps and actions
- Never hallucinate capabilities not in the schema

SUPPORTED APPS:
- gmail: email operations
- slack: messaging operations
- jira: ticket management
- salesforce: CRM operations
- discord: community messaging

TRIGGER TYPES:
- webhook: External HTTP POST triggers
- app_event: Events from connected apps (new_email, new_message, new_ticket, etc.)
- schedule: Time-based triggers (interval, cron)

AVAILABLE ACTIONS:
- send_message: Send messages (Slack, Discord)
- send_email: Send emails (Gmail)
- create_ticket: Create tickets (Jira)
- update_record: Update records (Salesforce, Jira)
- add_comment: Add comments (Jira)

OPERATORS:
- contains: String contains substring
- equals: Exact match
- not_equals: Not equal
- starts_with: String starts with
- gt: Greater than (numeric)
- lt: Less than (numeric)

EXAMPLE TRIGGER DATA STRUCTURES:
- Gmail: { subject, from, body, attachments, to }
- Slack: { message, channel, user, timestamp }
- Jira: { ticket_id, title, description, status, priority }
- Salesforce: { lead_id, name, email, company, value }

Return ONLY valid JSON matching this schema:
{
  "trigger": {
    "type": "webhook | app_event | schedule",
    "app": "gmail | slack | jira | salesforce | discord | webhook | schedule",
    "event": "specific_event_name",
    "conditions": {
      "field": "string",
      "operator": "contains | equals | starts_with | gt | lt",
      "value": "string"
    }
  },
  "steps": [
    {
      "id": "unique_step_id",
      "type": "action | condition | loop",
      "app": "app_name (if action)",
      "action": "action_name (if action)",
      "inputs": { /* dynamic based on action */ },
      "if_condition": { /* if condition */ },
      "then": [ /* if condition */ ],
      "else": [ /* if condition */ ],
      "loop_on": "${'${'}variable_array${'}'}",
      "loop_steps": [ /* if loop */ ]
    }
  ]
}`;

export async function generateWorkflowFromText(
  userInput: string
): Promise<WorkflowDefinition> {
  try {
    const client = getOpenAIClient();
    const response = await client.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userInput },
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response from AI');
    }

    const workflow = JSON.parse(content) as WorkflowDefinition;
    
    // Validate the generated workflow
    const validationResult = validateWorkflow(workflow);
    if (!validationResult.valid) {
      throw new Error(`Invalid workflow: ${validationResult.errors.join(', ')}`);
    }

    return workflow;
  } catch (error) {
    console.error('AI workflow generation error:', error);
    throw error;
  }
}

export async function improveWorkflow(
  workflow: WorkflowDefinition,
  suggestions: string
): Promise<WorkflowDefinition> {
  try {
    const client = getOpenAIClient();
    const response = await client.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: `Improve this workflow based on the suggestions: ${suggestions}\n\nCurrent workflow:\n${JSON.stringify(workflow, null, 2)}`,
        },
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response from AI');
    }

    const improved = JSON.parse(content) as WorkflowDefinition;
    const validationResult = validateWorkflow(improved);
    if (!validationResult.valid) {
      throw new Error(`Invalid improved workflow: ${validationResult.errors.join(', ')}`);
    }

    return improved;
  } catch (error) {
    console.error('AI workflow improvement error:', error);
    throw error;
  }
}

export async function explainWorkflow(workflow: WorkflowDefinition): Promise<string> {
  try {
    const client = getOpenAIClient();
    const response = await client.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant that explains workflows in plain, easy-to-understand language.',
        },
        {
          role: 'user',
          content: `Explain what this workflow does:\n${JSON.stringify(workflow, null, 2)}`,
        },
      ],
      temperature: 0.7,
    });

    return response.choices[0]?.message?.content || 'Unable to generate explanation';
  } catch (error) {
    console.error('AI workflow explanation error:', error);
    throw error;
  }
}
