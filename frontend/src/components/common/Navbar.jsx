import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="container">
        <Link to="/" className="navbar-brand">⚡ PrimeTrade</Link>
        <div className="navbar-links">
          {user ? (
            <>
              <span style={{ color: 'var(--text-muted)', fontSize: '.9rem' }}>
                {user.name}&nbsp;
                <span className={`badge badge-${user.role}`}>{user.role}</span>
              </span>
              <Link to="/dashboard"><button className="btn-ghost">Dashboard</button></Link>
              <button className="btn-ghost" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/login"><button className="btn-ghost">Login</button></Link>
              <Link to="/register"><button className="btn btn-primary btn-sm">Register</button></Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
