import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { Link } from 'react-router-dom';
import './Dashboard.css';

function Dashboard() {
  const { data: workflows } = useQuery({
    queryKey: ['workflows'],
    queryFn: async () => {
      const response = await api.get('/workflows');
      return response.data;
    },
  });

  const { data: executions } = useQuery({
    queryKey: ['executions'],
    queryFn: async () => {
      const response = await api.get('/executions?limit=10');
      return response.data;
    },
  });

  const activeWorkflows = workflows?.filter((w: any) => w.is_active).length || 0;
  const totalWorkflows = workflows?.length || 0;
  const recentExecutions = executions?.slice(0, 5) || [];

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Dashboard</h1>
        <Link to="/workflows/new" className="create-btn">
          Create Workflow
        </Link>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{totalWorkflows}</div>
          <div className="stat-label">Total Workflows</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{activeWorkflows}</div>
          <div className="stat-label">Active Workflows</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{executions?.length || 0}</div>
          <div className="stat-label">Recent Executions</div>
        </div>
      </div>

      <div className="dashboard-section">
        <h2>Recent Executions</h2>
        <div className="executions-list">
          {recentExecutions.length === 0 ? (
            <p className="empty-state">No executions yet</p>
          ) : (
            recentExecutions.map((execution: any) => (
              <div key={execution.id} className="execution-item">
                <div className="execution-info">
                  <span className="execution-id">{execution.id.slice(0, 8)}...</span>
                  <span className={`execution-status ${execution.status}`}>
                    {execution.status}
                  </span>
                </div>
                <div className="execution-time">
                  {new Date(execution.started_at).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
