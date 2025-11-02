import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { api } from '../services/api';
import './WorkflowBuilder.css';

function WorkflowBuilder() {
  const [description, setDescription] = useState('');
  const [workflow, setWorkflow] = useState<any>(null);
  const [name, setName] = useState('');
  const [showJSON, setShowJSON] = useState(false);
  const navigate = useNavigate();

  const generateMutation = useMutation({
    mutationFn: async (text: string) => {
      const response = await api.post('/workflows/generate', { description: text });
      return response.data;
    },
    onSuccess: (data) => {
      setWorkflow(data.workflow);
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: { name: string; description: string; workflow: any }) => {
      const response = await api.post('/workflows', data);
      return response.data;
    },
    onSuccess: (data) => {
      navigate(`/workflows/${data.id}`);
    },
  });

  const handleGenerate = () => {
    if (!description.trim()) {
      alert('Please enter a workflow description');
      return;
    }
    generateMutation.mutate(description);
  };

  const handleSave = () => {
    if (!name.trim()) {
      alert('Please enter a workflow name');
      return;
    }
    if (!workflow) {
      alert('Please generate a workflow first');
      return;
    }
    saveMutation.mutate({
      name,
      description,
      workflow,
    });
  };

  return (
    <div className="workflow-builder">
      <h1>Create Workflow</h1>
      <p className="subtitle">Describe your workflow in natural language</p>

      <div className="builder-container">
        <div className="input-section">
          <div className="form-group">
            <label htmlFor="workflow-name">Workflow Name</label>
            <input
              id="workflow-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Customer Support Automation"
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Workflow Description</label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., When a new email arrives in Gmail with 'support' in the subject, create a Jira ticket with the email subject as title and body as description, then send a Slack message to #support channel"
              rows={8}
            />
          </div>

          <button
            onClick={handleGenerate}
            disabled={generateMutation.isPending || !description.trim()}
            className="generate-btn"
          >
            {generateMutation.isPending ? 'Generating...' : 'Generate Workflow'}
          </button>

          {generateMutation.isError && (
            <div className="error-message">
              {generateMutation.error?.response?.data?.error || 'Failed to generate workflow'}
            </div>
          )}
        </div>

        {workflow && (
          <div className="result-section">
            <div className="result-header">
              <h2>Generated Workflow</h2>
              <button
                onClick={() => setShowJSON(!showJSON)}
                className="toggle-btn"
              >
                {showJSON ? 'Hide' : 'Show'} JSON
              </button>
            </div>

            {showJSON && (
              <pre className="json-preview">
                {JSON.stringify(workflow, null, 2)}
              </pre>
            )}

            <div className="workflow-preview">
              <div className="preview-item">
                <strong>Trigger:</strong> {workflow.trigger?.app} - {workflow.trigger?.event}
              </div>
              <div className="preview-item">
                <strong>Steps:</strong> {workflow.steps?.length || 0}
              </div>
            </div>

            <button
              onClick={handleSave}
              disabled={saveMutation.isPending || !name.trim()}
              className="save-btn"
            >
              {saveMutation.isPending ? 'Saving...' : 'Save Workflow'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default WorkflowBuilder;
