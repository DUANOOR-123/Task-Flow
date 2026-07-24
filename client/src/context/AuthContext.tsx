import { createContext, useContext, useReducer, useEffect, type ReactNode } from "react";
import { apiClient } from "../api/client";
import { authApi } from "../api/auth";
import type { AuthUser } from "../types";

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
}

type AuthAction =
  | { type: "AUTH_SUCCESS"; payload: { user: AuthUser; token: string } }
  | { type: "LOGOUT" }
  | { type: "SET_LOADING"; payload: boolean };

const initialState: AuthState = {
  user: null,
  token: localStorage.getItem("token"),
  isLoading: true,
};

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case "AUTH_SUCCESS":
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        isLoading: false,
      };
    case "LOGOUT":
      return { user: null, token: null, isLoading: false };
    case "SET_LOADING":
      return { ...state, isLoading: action.payload };
  }
}

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<string | null>;
  register: (name: string, email: string, password: string) => Promise<string | null>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    const token = state.token;
    if (!token) {
      dispatch({ type: "SET_LOADING", payload: false });
      return;
    }

    apiClient.setToken(token);
    authApi
      .me()
      .then((res) => {
        if (res.success && res.data) {
          dispatch({
            type: "AUTH_SUCCESS",
            payload: { user: res.data, token },
          });
        } else {
          localStorage.removeItem("token");
          apiClient.setToken(null);
          dispatch({ type: "LOGOUT" });
        }
      })
      .catch(() => {
        localStorage.removeItem("token");
        apiClient.setToken(null);
        dispatch({ type: "LOGOUT" });
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const login = async (email: string, password: string): Promise<string | null> => {
    const res = await authApi.login({ email, password });
    if (res.success && res.data) {
      localStorage.setItem("token", res.data.token);
      apiClient.setToken(res.data.token);
      dispatch({
        type: "AUTH_SUCCESS",
        payload: { user: res.data.user, token: res.data.token },
      });
      return null;
    }
    return res.message || "Login failed";
  };

  const register = async (
    name: string,
    email: string,
    password: string
  ): Promise<string | null> => {
    const res = await authApi.register({ name, email, password });
    if (res.success && res.data) {
      localStorage.setItem("token", res.data.token);
      apiClient.setToken(res.data.token);
      dispatch({
        type: "AUTH_SUCCESS",
        payload: { user: res.data.user, token: res.data.token },
      });
      return null;
    }
    return res.message || "Registration failed";
  };

  const logout = () => {
    localStorage.removeItem("token");
    apiClient.setToken(null);
    dispatch({ type: "LOGOUT" });
  };

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuthContext must be used within an AuthProvider");
  }
  return ctx;
}
