import { ActionName, AppConnection } from '@workflow-automation/shared';
import axios from 'axios';
import { getAccessToken } from '../appIntegrations';

const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1';

interface GmailActions {
  [key: string]: (inputs: Record<string, any>, connection: AppConnection) => Promise<Record<string, any>>;
}

export const gmailActions: GmailActions = {
  send_email: async (inputs: Record<string, any>, connection: AppConnection) => {
    const accessToken = getAccessToken(connection);
    const { to, subject, body, cc, bcc } = inputs;

    if (!to || !subject || !body) {
      throw new Error('Missing required fields: to, subject, body');
    }

    // Create email message
    const emailLines: string[] = [];
    emailLines.push(`To: ${to}`);
    if (cc) emailLines.push(`Cc: ${cc}`);
    if (bcc) emailLines.push(`Bcc: ${bcc}`);
    emailLines.push(`Subject: ${subject}`);
    emailLines.push('');
    emailLines.push(body);

    const rawEmail = emailLines.join('\r\n');
    const encodedEmail = Buffer.from(rawEmail)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    try {
      const response = await axios.post(
        `${GMAIL_API_BASE}/users/me/messages/send`,
        { raw: encodedEmail },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return {
        message_id: response.data.id,
        thread_id: response.data.threadId,
        success: true,
      };
    } catch (error: any) {
      console.error('Gmail send_email error:', error.response?.data || error.message);
      throw new Error(`Failed to send email: ${error.response?.data?.error?.message || error.message}`);
    }
  },
};

// Type-safe action getter
export function getGmailAction(action: ActionName) {
  if (action === 'send_email') {
    return gmailActions.send_email;
  }
  throw new Error(`Unsupported Gmail action: ${action}`);
}
