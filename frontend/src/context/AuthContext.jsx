import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { authAPI } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const token = localStorage.getItem("krikbuzz_token");

        if (token) {
          const response = await authAPI.me();

          if (active) setUser(response.data);
        }
      } catch (error) {
        if (error.response?.status === 401) {
          localStorage.removeItem("krikbuzz_token");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  async function authenticate(data, signup = false) {
    const response = signup
      ? await authAPI.signup(data)
      : await authAPI.login(data);

    localStorage.setItem(
      "krikbuzz_token",
      response.data.token
    );

    setUser(response.data.user);

    return response.data.user;
  }

  function logout() {
    localStorage.removeItem("krikbuzz_token");
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, authenticate, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
