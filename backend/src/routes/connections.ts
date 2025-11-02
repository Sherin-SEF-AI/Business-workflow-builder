import { Router } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { getConnectionsByUserId, deleteConnection } from '../db/connectionRepository';
import { AppName } from '@workflow-automation/shared';

export const connectionRouter = Router();

connectionRouter.use(authenticate);

// List supported apps
connectionRouter.get('/apps', (req, res) => {
  res.json({
    apps: [
      { name: 'gmail', display_name: 'Gmail', icon: '📧' },
      { name: 'slack', display_name: 'Slack', icon: '💬' },
      { name: 'jira', display_name: 'Jira', icon: '🎫' },
      { name: 'salesforce', display_name: 'Salesforce', icon: '💼' },
      { name: 'discord', display_name: 'Discord', icon: '🎮' },
    ],
  });
});

// List user's connections
connectionRouter.get('/', async (req: AuthRequest, res, next) => {
  try {
    const connections = await getConnectionsByUserId(req.user!.id);
    res.json(connections);
  } catch (error) {
    next(error);
  }
});

// Initiate OAuth flow (returns auth URL)
connectionRouter.post('/:app/connect', async (req: AuthRequest, res, next) => {
  try {
    const app = req.params.app as AppName;
    const userId = req.user!.id;

    // Generate OAuth URL based on app
    const authUrl = generateOAuthUrl(app, userId);
    res.json({ auth_url: authUrl });
  } catch (error) {
    next(error);
  }
});

// OAuth callback
connectionRouter.post('/:app/callback', async (req: AuthRequest, res, next) => {
  try {
    const app = req.params.app as AppName;
    const { code, state } = req.body;

    if (!code) {
      throw new AppError('Authorization code is required', 400);
    }

    // Exchange code for token
    const tokens = await exchangeCodeForToken(app, code);
    
    // Store connection (will be handled by OAuth service)
    // This is a simplified version - in production, implement full OAuth flow
    
    res.json({ message: 'Connection established', app });
  } catch (error) {
    next(error);
  }
});

// Disconnect app
connectionRouter.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    const deleted = await deleteConnection(req.params.id, req.user!.id);
    if (!deleted) {
      throw new AppError('Connection not found', 404);
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

// Test connection
connectionRouter.post('/:id/test', async (req: AuthRequest, res, next) => {
  try {
    // TODO: Implement connection testing
    res.json({ message: 'Connection test not yet implemented' });
  } catch (error) {
    next(error);
  }
});

function generateOAuthUrl(app: AppName, userId: string): string {
  const baseUrls: Record<AppName, string> = {
    gmail: `https://accounts.google.com/o/oauth2/v2/auth?client_id=${process.env.GMAIL_CLIENT_ID}&redirect_uri=${process.env.GMAIL_REDIRECT_URI}&response_type=code&scope=email%20send&state=${userId}`,
    slack: `https://slack.com/oauth/v2/authorize?client_id=${process.env.SLACK_CLIENT_ID}&redirect_uri=${process.env.SLACK_REDIRECT_URI}&scope=chat:write&state=${userId}`,
    jira: '', // Implement Jira OAuth
    salesforce: '', // Implement Salesforce OAuth
    discord: '', // Implement Discord OAuth
    webhook: '',
    schedule: '',
  };
  return baseUrls[app] || '';
}

async function exchangeCodeForToken(app: AppName, code: string): Promise<{ access_token: string; refresh_token?: string }> {
  // TODO: Implement token exchange for each app
  return { access_token: code };
}
