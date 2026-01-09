import type { AuthUser } from "../types";

interface AuthModalProps {
  open: boolean;
  authMode: "login" | "register";
  setAuthMode: (mode: "login" | "register") => void;
  email: string;
  password: string;
  setEmail: (v: string) => void;
  setPassword: (v: string) => void;
  authLoading: boolean;
  authError: string | null;
  onSubmit: () => void;
  onLogout: () => void;
  onClose: () => void;
  user: AuthUser | null;
}

export function AuthModal({
  open,
  authMode,
  setAuthMode,
  email,
  password,
  setEmail,
  setPassword,
  authLoading,
  authError,
  onSubmit,
  onLogout,
  onClose,
  user,
}: AuthModalProps) {
  if (!open) return null;
  return (
    <div className="modal">
      <div className="modal-body stack">
        <div className="row space">
          <div className="panel-title">Account</div>
          <button className="button ghost" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="row">
          <button
            className={`button ghost ${authMode === "login" ? "active" : ""}`}
            onClick={() => setAuthMode("login")}
          >
            Login
          </button>
          <button
            className={`button ghost ${authMode === "register" ? "active" : ""}`}
            onClick={() => setAuthMode("register")}
          >
            Register
          </button>
        </div>
        <label className="field">
          <span>Email</span>
          <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <div className="row space">
          <button
            className="button"
            onClick={onSubmit}
            disabled={authLoading || !email.trim() || !password.trim()}
          >
            {authLoading ? "Working..." : authMode === "login" ? "Login" : "Register"}
          </button>
          {user && (
            <button className="button ghost" onClick={onLogout}>
              Logout
            </button>
          )}
        </div>
        {authError && <div className="error">{authError}</div>}
        <div className="muted small">
          We use cookies for refresh tokens; keep your browser signed in to sync bank updates.
        </div>
      </div>
    </div>
  );
}
