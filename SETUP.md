# Setup Guide

## Prerequisites

- Node.js 18+ installed
- PostgreSQL 14+ installed and running
- Redis 7+ installed and running
- OpenAI API key (for AI workflow generation)

## Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up the database:**
   - Create a PostgreSQL database named `workflow_automation`
   - Or update the connection string in `.env` files

3. **Configure environment variables:**
   
   **Backend** (`backend/.env`):
   ```env
   PORT=3001
   NODE_ENV=development
   DATABASE_URL=postgresql://user:password@localhost:5432/workflow_automation
   REDIS_URL=redis://localhost:6379
   JWT_SECRET=your-secret-key-change-in-production
   JWT_EXPIRES_IN=7d
   OPENAI_API_KEY=your-openai-api-key
   
   # OAuth credentials for each app (get these from respective developer portals)
   GMAIL_CLIENT_ID=your-gmail-client-id
   GMAIL_CLIENT_SECRET=your-gmail-client-secret
   GMAIL_REDIRECT_URI=http://localhost:3001/api/connections/gmail/callback
   
   SLACK_CLIENT_ID=your-slack-client-id
   SLACK_CLIENT_SECRET=your-slack-client-secret
   SLACK_REDIRECT_URI=http://localhost:3001/api/connections/slack/callback
   
   JIRA_CLIENT_ID=your-jira-client-id
   JIRA_CLIENT_SECRET=your-jira-client-secret
   JIRA_REDIRECT_URI=http://localhost:3001/api/connections/jira/callback
   JIRA_INSTANCE_URL=https://your-instance.atlassian.net
   
   SALESFORCE_CLIENT_ID=your-salesforce-client-id
   SALESFORCE_CLIENT_SECRET=your-salesforce-client-secret
   SALESFORCE_REDIRECT_URI=http://localhost:3001/api/connections/salesforce/callback
   
   DISCORD_CLIENT_ID=your-discord-client-id
   DISCORD_CLIENT_SECRET=your-discord-client-secret
   DISCORD_REDIRECT_URI=http://localhost:3001/api/connections/discord/callback
   ```

   **Frontend** (`frontend/.env`):
   ```env
   VITE_API_URL=http://localhost:3001
   ```

4. **Build shared types:**
   ```bash
   cd shared && npm install && npm run build
   ```

5. **Start the development servers:**
   ```bash
   npm run dev
   ```

   This starts both backend (port 3001) and frontend (port 3000) concurrently.

## Initial Setup

1. **Database will auto-initialize** when the backend starts (first run)
2. **Register a user** via the frontend at http://localhost:3000
3. **Connect apps** via the Connections page
4. **Create workflows** using natural language descriptions

## OAuth Setup for Each App

### Gmail
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a project and enable Gmail API
3. Create OAuth 2.0 credentials
4. Add authorized redirect URI: `http://localhost:3001/api/connections/gmail/callback`

### Slack
1. Go to [Slack API](https://api.slack.com/apps)
2. Create a new app
3. Add OAuth redirect URL: `http://localhost:3001/api/connections/slack/callback`
4. Request `chat:write` scope

### Jira
1. Go to [Atlassian Developer](https://developer.atlassian.com/)
2. Create a new app
3. Configure OAuth 2.0 with redirect URI: `http://localhost:3001/api/connections/jira/callback`

### Salesforce
1. Go to [Salesforce Setup](https://setup.salesforce.com/)
2. Create a Connected App
3. Enable OAuth with callback URL: `http://localhost:3001/api/connections/salesforce/callback`

### Discord
1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Create a new application
3. Add OAuth2 redirect URI: `http://localhost:3001/api/connections/discord/callback`

## Testing

Run tests:
```bash
npm test
```

## Production Deployment

1. Build all packages:
   ```bash
   npm run build
   ```

2. Set production environment variables

3. Start the backend:
   ```bash
   cd backend && npm start
   ```

4. Serve the frontend (use a static file server or integrate with backend)

## Troubleshooting

- **Database connection errors**: Ensure PostgreSQL is running and credentials are correct
- **Redis connection errors**: Ensure Redis is running on the configured port
- **AI generation fails**: Verify OpenAI API key is valid and has credits
- **OAuth flows fail**: Check redirect URIs match exactly in app settings
