import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import './Executions.css';

function Executions() {
  const { data: executions, isLoading } = useQuery({
    queryKey: ['executions'],
    queryFn: async () => {
      const response = await api.get('/executions');
      return response.data;
    },
  });

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="executions-page">
      <h1>Executions</h1>

      {!executions || executions.length === 0 ? (
        <div className="empty-state">No executions yet</div>
      ) : (
        <div className="executions-table">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Status</th>
                <th>Started</th>
                <th>Duration</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {executions.map((execution: any) => (
                <tr key={execution.id}>
                  <td className="execution-id">{execution.id.slice(0, 8)}...</td>
                  <td>
                    <span className={`status-badge ${execution.status}`}>
                      {execution.status}
                    </span>
                  </td>
                  <td>{new Date(execution.started_at).toLocaleString()}</td>
                  <td>{execution.duration_ms ? `${execution.duration_ms}ms` : '-'}</td>
                  <td>
                    <a href={`/executions/${execution.id}`}>View</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default Executions;
