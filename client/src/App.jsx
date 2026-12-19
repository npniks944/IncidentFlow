import { useEffect, useState } from 'react';
import { checkHealth } from './services/api';

function App() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    checkHealth()
      .then((data) => setHealth(data))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', maxWidth: '720px', margin: '0 auto' }}>
      <h1>IncidentFlow</h1>
      <p>Full-stack operational incident management platform.</p>
      <section style={{ marginTop: '1.5rem', padding: '1rem', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
        <h2>System Status</h2>
        {health ? (
          <p>
            API: <strong>{health.status}</strong> | Database: <strong>{health.database}</strong>
          </p>
        ) : error ? (
          <p style={{ color: '#dc2626' }}>Backend unreachable: {error}</p>
        ) : (
          <p>Checking backend connectivity...</p>
        )}
      </section>
    </main>
  );
}

export default App;
