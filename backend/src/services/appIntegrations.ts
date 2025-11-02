import { AppName, ActionName, AppConnection } from '@workflow-automation/shared';
import { gmailActions } from './integrations/gmail';
import { slackActions } from './integrations/slack';
import { jiraActions } from './integrations/jira';
import { salesforceActions } from './integrations/salesforce';
import { discordActions } from './integrations/discord';

export async function executeAction(
  app: AppName,
  action: ActionName,
  inputs: Record<string, any>,
  connection: AppConnection
): Promise<Record<string, any>> {
  switch (app) {
    case 'gmail':
      if (action === 'send_email') {
        return await gmailActions.send_email(inputs, connection);
      }
      throw new Error(`Unsupported action for Gmail: ${action}`);
    case 'slack':
      if (action === 'send_message') {
        return await slackActions.send_message(inputs, connection);
      }
      throw new Error(`Unsupported action for Slack: ${action}`);
    case 'jira':
      if (action === 'create_ticket') {
        return await jiraActions.create_ticket(inputs, connection);
      }
      if (action === 'update_record') {
        return await jiraActions.update_record(inputs, connection);
      }
      if (action === 'add_comment') {
        return await jiraActions.add_comment(inputs, connection);
      }
      throw new Error(`Unsupported action for Jira: ${action}`);
    case 'salesforce':
      if (action === 'update_record') {
        return await salesforceActions.update_record(inputs, connection);
      }
      throw new Error(`Unsupported action for Salesforce: ${action}`);
    case 'discord':
      if (action === 'send_message') {
        return await discordActions.send_message(inputs, connection);
      }
      throw new Error(`Unsupported action for Discord: ${action}`);
    default:
      throw new Error(`Unsupported app: ${app}`);
  }
}

// Helper to decrypt connection token (placeholder - implement proper encryption)
function decryptToken(encryptedToken: string): string {
  // TODO: Implement proper decryption
  return encryptedToken;
}

// Export helper for integrations to use
export function getAccessToken(connection: AppConnection): string {
  return decryptToken(connection.access_token);
}
