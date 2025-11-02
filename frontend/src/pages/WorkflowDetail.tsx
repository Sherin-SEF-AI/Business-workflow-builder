import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '../services/api';
import './WorkflowDetail.css';

function WorkflowDetail() {
  const { id } = useParams<{ id: string }>();

  const { data: workflow, isLoading } = useQuery({
    queryKey: ['workflow', id],
    queryFn: async () => {
      const response = await api.get(`/workflows/${id}`);
      return response.data;
    },
  });

  const activateMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post(`/workflows/${id}/activate`);
      return response.data;
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post(`/workflows/${id}/deactivate`);
      return response.data;
    },
  });

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!workflow) {
    return <div>Workflow not found</div>;
  }

  return (
    <div className="workflow-detail">
      <div className="detail-header">
        <div>
          <Link to="/workflows" className="back-link">← Back to Workflows</Link>
          <h1>{workflow.name}</h1>
          {workflow.description && <p className="description">{workflow.description}</p>}
        </div>
        <div className="action-buttons">
          {workflow.is_active ? (
            <button
              onClick={() => deactivateMutation.mutate()}
              className="deactivate-btn"
            >
              Deactivate
            </button>
          ) : (
            <button
              onClick={() => activateMutation.mutate()}
              className="activate-btn"
            >
              Activate
            </button>
          )}
        </div>
      </div>

      <div className="workflow-info">
        <div className="info-card">
          <h2>Trigger</h2>
          <div className="info-item">
            <strong>Type:</strong> {workflow.workflow?.trigger?.type}
          </div>
          <div className="info-item">
            <strong>App:</strong> {workflow.workflow?.trigger?.app}
          </div>
          <div className="info-item">
            <strong>Event:</strong> {workflow.workflow?.trigger?.event}
          </div>
        </div>

        <div className="info-card">
          <h2>Steps ({workflow.workflow?.steps?.length || 0})</h2>
          <div className="steps-list">
            {workflow.workflow?.steps?.map((step: any, index: number) => (
              <div key={step.id} className="step-item">
                <div className="step-number">{index + 1}</div>
                <div className="step-content">
                  <div className="step-type">{step.type}</div>
                  {step.type === 'action' && (
                    <div className="step-details">
                      {step.app} - {step.action}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="info-card">
          <h2>JSON</h2>
          <pre className="json-display">
            {JSON.stringify(workflow.workflow, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}

export default WorkflowDetail;
