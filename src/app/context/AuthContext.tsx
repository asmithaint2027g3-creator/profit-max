import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService, UserProfile, RegisterPayload } from '../services/authService';

export interface AppEntitlements {
  adminAccess: boolean;
  toolsAccess: boolean;
  analyticsAccess: boolean;
}

export interface PostLoginDestination {
  targetType: 'external_app' | 'launcher' | 'access_denied';
  clientId: string;
  url: string;
}

interface AuthContextType {
  user: UserProfile | null;
  role: string;
  isAdmin: boolean;
  entitlements: AppEntitlements;
  appUrls: Record<string, string>;
  postLoginDestination: PostLoginDestination | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<UserProfile>;
  register: (payload: RegisterPayload) => Promise<UserProfile>;
  initiateRegistration: (data: RegisterPayload & { honeypot?: string; timeElapsedMs?: number }) => Promise<any>;
  verifyEmailCode: (params: { verificationToken: string; code: string; email: string; registrationData: RegisterPayload }) => Promise<UserProfile>;
  resendVerificationCode: (verificationToken: string, email: string) => Promise<any>;
  checkDuplicate: (userId: string, email: string, mobile?: string) => Promise<{ exists: boolean; field: 'userId' | 'email' | 'mobile' | null; message?: string }>;
  logout: () => void;
  resetPassword: (identifier: string, newPassword: string) => Promise<boolean>;
  logCalculator: (calculatorName: string, activityType?: 'View' | 'Calculate' | 'Export') => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [entitlements, setEntitlements] = useState<AppEntitlements>({
    adminAccess: false,
    toolsAccess: false,
    analyticsAccess: false,
  });
  const [appUrls, setAppUrls] = useState<Record<string, string>>({});
  const [postLoginDestination, setPostLoginDestination] = useState<PostLoginDestination | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const role = (user?.role || 'USER').toUpperCase();
  const isAdmin = [
    'SUPER_ADMIN',
    'ADMIN',
    'OPERATIONS_MANAGER',
    'SALES_MANAGER',
    'CONTENT_MANAGER',
    'ANALYST',
  ].includes(role);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const localUser = authService.getCurrentUser();
        if (active && localUser) setUser(localUser);

        // Verify authoritative backend role/session when serverless API is available
        const res = await fetch('/api/auth/session', { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          if (active && data?.authenticated && data.user) {
            if (data.entitlements) setEntitlements(data.entitlements);
            if (data.appUrls) setAppUrls(data.appUrls);
            if (data.postLoginDestination) setPostLoginDestination(data.postLoginDestination);
            setUser((prev) => ({
              ...(prev || ({} as UserProfile)),
              userId: data.user.userId,
              email: data.user.email || prev?.email || '',
              fullName: prev?.fullName || data.user.userId,
              role: data.user.role || 'USER',
              accountStatus: data.user.accountStatus || 'Active',
            }));
          } else if (active) {
            setUser(null);
            setEntitlements({ adminAccess: false, toolsAccess: false, analyticsAccess: false });
            setPostLoginDestination(null);
          }
        } else if (active && res.status === 401) {
          setUser(null);
          setEntitlements({ adminAccess: false, toolsAccess: false, analyticsAccess: false });
          setPostLoginDestination(null);
        }
      } catch (e) {
        console.warn('Auth initialization error:', e);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const login = async (identifier: string, password: string): Promise<UserProfile> => {
    const loggedInUser = (await authService.login(identifier, password)) as any;
    if (loggedInUser?.entitlements) setEntitlements(loggedInUser.entitlements);
    if (loggedInUser?.appUrls) setAppUrls(loggedInUser.appUrls);
    if (loggedInUser?.postLoginDestination) setPostLoginDestination(loggedInUser.postLoginDestination);
    setUser(loggedInUser);
    return loggedInUser;
  };

  const register = async (payload: RegisterPayload): Promise<UserProfile> => {
    const newUser = await authService.register(payload);
    setUser(newUser);
    return newUser;
  };

  const initiateRegistration = async (data: RegisterPayload & { honeypot?: string; timeElapsedMs?: number }): Promise<any> => {
    return authService.initiateRegistration(data);
  };

  const verifyEmailCode = async (params: { verificationToken: string; code: string; email: string; registrationData: RegisterPayload }): Promise<UserProfile> => {
    const newUser = await authService.verifyEmailCode(params);
    setUser(newUser);
    return newUser;
  };

  const resendVerificationCode = async (verificationToken: string, email: string): Promise<any> => {
    return authService.resendVerificationCode(verificationToken, email);
  };

  const checkDuplicate = async (userId: string, email: string, mobile?: string) => {
    return authService.checkDuplicate(userId, email, mobile);
  };

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  const resetPassword = async (identifier: string, newPassword: string): Promise<boolean> => {
    return authService.resetPassword(identifier, newPassword);
  };

  const logCalculator = (calculatorName: string, activityType: 'View' | 'Calculate' | 'Export' = 'View') => {
    authService.logCalculatorActivity(calculatorName, activityType);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAdmin,
        entitlements,
        appUrls,
        postLoginDestination,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        initiateRegistration,
        verifyEmailCode,
        resendVerificationCode,
        checkDuplicate,
        logout,
        resetPassword,
        logCalculator
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
