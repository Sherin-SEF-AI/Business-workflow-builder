import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import './Connections.css';

function Connections() {
  const { data: apps } = useQuery({
    queryKey: ['apps'],
    queryFn: async () => {
      const response = await api.get('/connections/apps');
      return response.data.apps;
    },
  });

  const { data: connections } = useQuery({
    queryKey: ['connections'],
    queryFn: async () => {
      const response = await api.get('/connections');
      return response.data;
    },
  });

  const getConnectionStatus = (appName: string) => {
    return connections?.find((c: any) => c.app_name === appName && c.is_active);
  };

  return (
    <div className="connections-page">
      <h1>App Connections</h1>
      <p className="subtitle">Connect your apps to enable workflow automation</p>

      <div className="apps-grid">
        {apps?.map((app: any) => {
          const connected = getConnectionStatus(app.name);
          return (
            <div key={app.name} className="app-card">
              <div className="app-header">
                <span className="app-icon">{app.icon}</span>
                <div>
                  <h3>{app.display_name}</h3>
                  <span className={`connection-status ${connected ? 'connected' : 'disconnected'}`}>
                    {connected ? 'Connected' : 'Not Connected'}
                  </span>
                </div>
              </div>
              <button className="connect-btn">
                {connected ? 'Disconnect' : 'Connect'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Connections;
