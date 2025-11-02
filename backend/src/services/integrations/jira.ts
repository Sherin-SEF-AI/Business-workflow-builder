import { ActionName, AppConnection } from '@workflow-automation/shared';
import axios from 'axios';
import { getAccessToken } from '../appIntegrations';

const JIRA_INSTANCE = process.env.JIRA_INSTANCE_URL || 'https://your-instance.atlassian.net';
const JIRA_API_BASE = `${JIRA_INSTANCE}/rest/api/3`;

interface JiraActions {
  [key: string]: (inputs: Record<string, any>, connection: AppConnection) => Promise<Record<string, any>>;
}

export const jiraActions: JiraActions = {
  create_ticket: async (inputs: Record<string, any>, connection: AppConnection) => {
    const accessToken = getAccessToken(connection);
    const { project, summary, description, issue_type, priority } = inputs;

    if (!project || !summary || !description) {
      throw new Error('Missing required fields: project, summary, description');
    }

    try {
      const response = await axios.post(
        `${JIRA_API_BASE}/issue`,
        {
          fields: {
            project: { key: project },
            summary,
            description: {
              type: 'doc',
              version: 1,
              content: [
                {
                  type: 'paragraph',
                  content: [
                    {
                      type: 'text',
                      text: description,
                    },
                  ],
                },
              ],
            },
            issuetype: { name: issue_type || 'Task' },
            ...(priority && { priority: { name: priority } }),
          },
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return {
        issue_id: response.data.id,
        key: response.data.key,
        self_url: response.data.self,
        success: true,
      };
    } catch (error: any) {
      console.error('Jira create_ticket error:', error.response?.data || error.message);
      throw new Error(`Failed to create Jira ticket: ${error.response?.data?.error || error.message}`);
    }
  },

  update_record: async (inputs: Record<string, any>, connection: AppConnection) => {
    const accessToken = getAccessToken(connection);
    const { issue_id, summary, description, status, priority } = inputs;

    if (!issue_id) {
      throw new Error('Missing required field: issue_id');
    }

    const updateFields: Record<string, any> = {};
    if (summary) updateFields.summary = summary;
    if (description) {
      updateFields.description = {
        type: 'doc',
        version: 1,
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: description }],
          },
        ],
      };
    }
    if (status) updateFields.status = { name: status };
    if (priority) updateFields.priority = { name: priority };

    try {
      await axios.put(
        `${JIRA_API_BASE}/issue/${issue_id}`,
        { fields: updateFields },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return { success: true, issue_id };
    } catch (error: any) {
      console.error('Jira update_record error:', error.response?.data || error.message);
      throw new Error(`Failed to update Jira ticket: ${error.response?.data?.error || error.message}`);
    }
  },

  add_comment: async (inputs: Record<string, any>, connection: AppConnection) => {
    const accessToken = getAccessToken(connection);
    const { issue_id, comment } = inputs;

    if (!issue_id || !comment) {
      throw new Error('Missing required fields: issue_id, comment');
    }

    try {
      const response = await axios.post(
        `${JIRA_API_BASE}/issue/${issue_id}/comment`,
        {
          body: {
            type: 'doc',
            version: 1,
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: comment }],
              },
            ],
          },
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return {
        comment_id: response.data.id,
        success: true,
      };
    } catch (error: any) {
      console.error('Jira add_comment error:', error.response?.data || error.message);
      throw new Error(`Failed to add Jira comment: ${error.response?.data?.error || error.message}`);
    }
  },
};

export function getJiraAction(action: ActionName) {
  if (action === 'create_ticket') return jiraActions.create_ticket;
  if (action === 'update_record') return jiraActions.update_record;
  if (action === 'add_comment') return jiraActions.add_comment;
  throw new Error(`Unsupported Jira action: ${action}`);
}
