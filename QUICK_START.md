# Quick Start Guide

## Current Status

✅ **Backend**: Running on http://localhost:3001  
✅ **Frontend**: Running on http://localhost:3000  
⚠️ **Database**: PostgreSQL required for full functionality

## Database Setup

To use the application, you need PostgreSQL running. Here are quick setup options:

### Option 1: Install and Start PostgreSQL (Recommended)

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

**Create Database:**
```bash
sudo -u postgres psql
CREATE DATABASE workflow_automation;
CREATE USER workflow_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE workflow_automation TO workflow_user;
\q
```

**Update `.env` file:**
```bash
cd backend
echo "DATABASE_URL=postgresql://workflow_user:your_password@localhost:5432/workflow_automation" >> .env
```

### Option 2: Use Docker (Easiest)

```bash
docker run --name workflow-postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=workflow_automation \
  -p 5432:5432 \
  -d postgres:14
```

Update `backend/.env`:
```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/workflow_automation
```

### Option 3: Use SQLite (Quick Testing)

For development/testing, you could modify the backend to use SQLite instead, but PostgreSQL is recommended for production.

## Redis Setup

For workflow execution queue:

**Ubuntu/Debian:**
```bash
sudo apt install redis-server
sudo systemctl start redis-server
```

**Docker:**
```bash
docker run --name workflow-redis -p 6379:6379 -d redis:7
```

## After Setup

1. **Restart the backend:**
   ```bash
   # Stop current servers (Ctrl+C in terminal or)
   pkill -f "npm run dev"
   
   # Start again
   npm run dev
   ```

2. **Open http://localhost:3000** in your browser

3. **Register a new account** - the database will auto-initialize on first run

## Verify Installation

```bash
# Check PostgreSQL
psql -U postgres -c "SELECT version();"

# Check Redis
redis-cli ping  # Should return "PONG"
```

## Current Error

If you see "Database connection failed" in the UI, it means PostgreSQL is not running. Follow the setup steps above.

The servers are already running - once you start PostgreSQL and Redis, the application will be fully functional!
