import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './routes/auth';
import { workflowRouter } from './routes/workflows';
import { executionRouter } from './routes/executions';
import { connectionRouter } from './routes/connections';
import { webhookRouter } from './routes/webhooks';
import { aiRouter } from './routes/ai';
import { initializeDatabase } from './db/init';
import { initializeQueue } from './queue/queue';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRouter);
app.use('/api/workflows', workflowRouter);
app.use('/api/executions', executionRouter);
app.use('/api/connections', connectionRouter);
app.use('/api/webhooks', webhookRouter);
app.use('/api/ai', aiRouter);

// Error handler
app.use(errorHandler);

// Initialize database and start server
async function start() {
  // Start server even if database/queue fail (for development)
  try {
    await initializeDatabase();
  } catch (error: any) {
    console.warn('⚠️  Database initialization failed:', error.message);
    console.warn('⚠️  Server will start but database operations will fail');
  }

  try {
    await initializeQueue();
  } catch (error: any) {
    console.warn('⚠️  Queue initialization failed:', error.message);
    console.warn('⚠️  Server will start but workflow execution will fail');
  }

  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📝 API available at http://localhost:${PORT}/api`);
  });
}

start();
