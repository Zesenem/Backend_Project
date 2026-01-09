import { useCallback, useEffect, useState } from "react";
import type { AuthUser } from "../types";

interface UseAuthOptions {
  apiBase: string;
  onToast: (message: string) => void;
}

export function useAuth({ apiBase, onToast }: UseAuthOptions) {
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  const loadUserFromToken = useCallback(
    async (token: string) => {
      try {
        const res = await fetch(`${apiBase}/me`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: "include",
        });
        if (!res.ok) throw new Error("Unauthorized");
        const data = await res.json();
        setUser({ userId: data.userId, email: data.email, playerName: data.playerName });
      } catch {
        setUser(null);
      }
    },
    [apiBase]
  );

  const tryRefresh = useCallback(async () => {
    try {
      const res = await fetch(`${apiBase}/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) return false;
      const data = await res.json();
      if (data?.accessToken) {
        setAccessToken(data.accessToken);
        localStorage.setItem("gearsage-access-token", data.accessToken);
        await loadUserFromToken(data.accessToken);
        return true;
      }
    } catch {
      /* ignore */
    }
    return false;
  }, [apiBase, loadUserFromToken]);

  useEffect(() => {
    (async () => {
      const refreshed = await tryRefresh();
      if (!refreshed) {
        setAccessToken(null);
        setUser(null);
        localStorage.removeItem("gearsage-access-token");
      }
    })();
  }, [tryRefresh]);

  const authSubmit = useCallback(async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch(`${apiBase}/auth/${authMode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const text = await res.text();
        let errorMessage = "Auth failed";
        try {
          const json = JSON.parse(text);
          errorMessage = json.message || text;
        } catch {
          errorMessage = text || "Auth failed";
        }
        throw new Error(errorMessage);
      }
      const data = await res.json();
      if (data?.accessToken) {
        setAccessToken(data.accessToken);
        localStorage.setItem("gearsage-access-token", data.accessToken);
        await loadUserFromToken(data.accessToken);
        setEmail("");
        setPassword("");
        setShowAuthModal(false);
        const message =
          authMode === "login" ? "Logged in successfully." : "Account created and logged in.";
        onToast(message);
      }
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Auth failed";
      setAuthError(message);
    } finally {
      setAuthLoading(false);
    }
  }, [apiBase, authMode, email, password, loadUserFromToken, onToast]);

  const logout = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    localStorage.removeItem("gearsage-access-token");
  }, []);

  const savePlayerName = useCallback(
    async (name: string) => {
      if (!accessToken) return;
      try {
        const res = await fetch(`${apiBase}/me`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ playerName: name }),
        });
        if (!res.ok) return;
        const data = await res.json();
        setUser((prev) => (prev ? { ...prev, playerName: data.playerName } : prev));
      } catch {
        /* ignore */
      }
    },
    [apiBase, accessToken]
  );

  return {
    user,
    accessToken,
    showAuthModal,
    setShowAuthModal,
    authMode,
    setAuthMode,
    email,
    setEmail,
    password,
    setPassword,
    authError,
    authLoading,
    authSubmit,
    logout,
    savePlayerName,
  };
}
