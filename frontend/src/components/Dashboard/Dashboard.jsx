import { useAuth } from '../../context/AuthContext';
import TaskList from './TaskList';

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="dashboard">
      <div className="container">
        <div className="dashboard-header">
          <div>
            <h1>My Tasks</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '.3rem' }}>
              Welcome back, <strong>{user?.name}</strong> —{' '}
              <span className={`badge badge-${user?.role}`}>{user?.role}</span>
            </p>
          </div>
          {user?.role === 'admin' && (
            <div style={{
              background: 'rgba(99,102,241,.1)', border: '1px solid rgba(99,102,241,.3)',
              padding: '.75rem 1.2rem', borderRadius: 'var(--radius)', fontSize: '.875rem',
              color: 'var(--text-muted)'
            }}>
              Admin mode — viewing all users' tasks
            </div>
          )}
        </div>
        <TaskList isAdmin={user?.role === 'admin'} />
      </div>
    </div>
  );
}
