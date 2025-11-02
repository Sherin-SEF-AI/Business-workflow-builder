import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import './Workflows.css';

function Workflows() {
  const { data: workflows, isLoading } = useQuery({
    queryKey: ['workflows'],
    queryFn: async () => {
      const response = await api.get('/workflows');
      return response.data;
    },
  });

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="workflows-page">
      <div className="page-header">
        <h1>Workflows</h1>
        <Link to="/workflows/new" className="create-btn">
          Create Workflow
        </Link>
      </div>

      {!workflows || workflows.length === 0 ? (
        <div className="empty-state">
          <p>No workflows yet</p>
          <Link to="/workflows/new" className="create-link">
            Create your first workflow
          </Link>
        </div>
      ) : (
        <div className="workflows-grid">
          {workflows.map((workflow: any) => (
            <Link
              key={workflow.id}
              to={`/workflows/${workflow.id}`}
              className="workflow-card"
            >
              <div className="workflow-header">
                <h3>{workflow.name}</h3>
                <span className={`status-badge ${workflow.is_active ? 'active' : 'inactive'}`}>
                  {workflow.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              {workflow.description && (
                <p className="workflow-description">{workflow.description}</p>
              )}
              <div className="workflow-footer">
                <div className="workflow-meta">
                  <span>Trigger: {workflow.workflow?.trigger?.app}</span>
                  <span>Steps: {workflow.workflow?.steps?.length || 0}</span>
                </div>
                <div className="workflow-stats">
                  <span>{workflow.execution_count || 0} executions</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default Workflows;
