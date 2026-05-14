import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi, employeeApi, apiClient, type UserPayload, type Employee, UserRole } from '../lib/api';

interface AuthContextType {
  user: UserPayload | null;
  employee: Employee | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  hasRole: (...roles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserPayload | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  const clearAuth = useCallback(() => {
    setUser(null);
    setEmployee(null);
    apiClient.clearTokens();
  }, []);

  const loadProfile = useCallback(async () => {
    try {
      const [userInfo, employeeInfo] = await Promise.all([
        authApi.me(),
        employeeApi.getMyProfile().catch(() => null),
      ]);
      setUser(userInfo);
      setEmployee(employeeInfo);
    } catch {
      clearAuth();
    }
  }, [clearAuth]);

  useEffect(() => {
    apiClient.setUnauthorizedHandler(() => {
      clearAuth();
      navigate('/login');
    });

    const token = apiClient.getAccessToken();
    if (token) {
      loadProfile().finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, [clearAuth, loadProfile, navigate]);

  const login = async (email: string, password: string) => {
    const tokens = await authApi.login({ email, password });
    apiClient.setTokens(tokens.accessToken, tokens.refreshToken);
    await loadProfile();
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Ignore logout errors
    }
    clearAuth();
    navigate('/login');
  };

  const refreshProfile = async () => {
    await loadProfile();
  };

  const hasRole = (...roles: UserRole[]) => {
    return user ? roles.includes(user.role) : false;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        employee,
        isLoading,
        isAuthenticated: !!user,
        login,
        logout,
        refreshProfile,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
