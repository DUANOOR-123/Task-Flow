import { useAuthContext } from "../context/AuthContext";

export function useAuth() {
  const { user, token, isLoading, login, register, logout } = useAuthContext();
  return { user, token, isLoading, login, register, logout };
}
