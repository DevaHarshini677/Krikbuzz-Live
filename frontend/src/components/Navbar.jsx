import {
  Activity,
  LogOut,
  UserCircle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function Navbar({ onLogin, status }) {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="nav-inner">
        <div className="brand">
          <div className="brand-icon">
            <Activity size={25} />
          </div>

          <div>
            <strong>KRIKBUZZ<span> LIVE</span></strong>
            <small>Every ball. Every moment.</small>
          </div>
        </div>

        <div className="nav-actions">
          <div className={`connection ${status}`} role="status">
            <span className="status-dot" />
            {status === "connected"
              ? "Live"
              : "Connecting"}
          </div>

          {user ? (
            <>
              <span className="user-name">
                {user.name}
              </span>

              <button
                className="icon-button"
                onClick={logout}
                aria-label="Log out"
                title="Log out"
              >
                <LogOut size={19} />
              </button>
            </>
          ) : (
            <button
              className="primary-button"
              onClick={onLogin}
            >
              <UserCircle size={18} />
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
