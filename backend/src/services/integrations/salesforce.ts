import { ActionName, AppConnection } from '@workflow-automation/shared';
import axios from 'axios';
import { getAccessToken } from '../appIntegrations';

// Note: Salesforce uses instance_url from OAuth token response
// This is a simplified implementation - in production, store instance_url with connection

interface SalesforceActions {
  [key: string]: (inputs: Record<string, any>, connection: AppConnection) => Promise<Record<string, any>>;
}

export const salesforceActions: SalesforceActions = {
  update_record: async (inputs: Record<string, any>, connection: AppConnection) => {
    const accessToken = getAccessToken(connection);
    const { object_type, record_id, fields } = inputs;

    if (!object_type || !record_id || !fields) {
      throw new Error('Missing required fields: object_type, record_id, fields');
    }

    // In production, retrieve instance_url from connection metadata
    const instanceUrl = process.env.SALESFORCE_INSTANCE_URL || 'https://yourinstance.salesforce.com';

    try {
      await axios.patch(
        `${instanceUrl}/services/data/v58.0/sobjects/${object_type}/${record_id}`,
        fields,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return {
        success: true,
        record_id,
        object_type,
      };
    } catch (error: any) {
      console.error('Salesforce update_record error:', error.response?.data || error.message);
      throw new Error(`Failed to update Salesforce record: ${error.response?.data?.[0]?.message || error.message}`);
    }
  },
};

export function getSalesforceAction(action: ActionName) {
  if (action === 'update_record') {
    return salesforceActions.update_record;
  }
  throw new Error(`Unsupported Salesforce action: ${action}`);
}
