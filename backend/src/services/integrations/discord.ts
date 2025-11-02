import { ActionName, AppConnection } from '@workflow-automation/shared';
import axios from 'axios';
import { getAccessToken } from '../appIntegrations';

const DISCORD_API_BASE = 'https://discord.com/api/v10';

interface DiscordActions {
  [key: string]: (inputs: Record<string, any>, connection: AppConnection) => Promise<Record<string, any>>;
}

export const discordActions: DiscordActions = {
  send_message: async (inputs: Record<string, any>, connection: AppConnection) => {
    const accessToken = getAccessToken(connection);
    const { channel_id, message, thread_id } = inputs;

    if (!channel_id || !message) {
      throw new Error('Missing required fields: channel_id, message');
    }

    try {
      const response = await axios.post(
        `${DISCORD_API_BASE}/channels/${channel_id}/messages`,
        {
          content: message,
          ...(thread_id && { message_reference: { message_id: thread_id } }),
        },
        {
          headers: {
            Authorization: `Bot ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return {
        message_id: response.data.id,
        channel_id: response.data.channel_id,
        success: true,
      };
    } catch (error: any) {
      console.error('Discord send_message error:', error.response?.data || error.message);
      throw new Error(`Failed to send Discord message: ${error.response?.data?.message || error.message}`);
    }
  },
};

export function getDiscordAction(action: ActionName) {
  if (action === 'send_message') {
    return discordActions.send_message;
  }
  throw new Error(`Unsupported Discord action: ${action}`);
}
