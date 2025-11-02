import { ActionName, AppConnection } from '@workflow-automation/shared';
import axios from 'axios';
import { getAccessToken } from '../appIntegrations';

const SLACK_API_BASE = 'https://slack.com/api';

interface SlackActions {
  [key: string]: (inputs: Record<string, any>, connection: AppConnection) => Promise<Record<string, any>>;
}

export const slackActions: SlackActions = {
  send_message: async (inputs: Record<string, any>, connection: AppConnection) => {
    const accessToken = getAccessToken(connection);
    const { channel, message, thread_ts } = inputs;

    if (!channel || !message) {
      throw new Error('Missing required fields: channel, message');
    }

    try {
      const response = await axios.post(
        `${SLACK_API_BASE}/chat.postMessage`,
        {
          channel,
          text: message,
          thread_ts: thread_ts || undefined,
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.data.ok) {
        throw new Error(response.data.error || 'Slack API error');
      }

      return {
        message_ts: response.data.ts,
        channel: response.data.channel,
        permalink: response.data.message?.permalink,
        success: true,
      };
    } catch (error: any) {
      console.error('Slack send_message error:', error.response?.data || error.message);
      throw new Error(`Failed to send Slack message: ${error.response?.data?.error || error.message}`);
    }
  },
};

export function getSlackAction(action: ActionName) {
  if (action === 'send_message') {
    return slackActions.send_message;
  }
  throw new Error(`Unsupported Slack action: ${action}`);
}
