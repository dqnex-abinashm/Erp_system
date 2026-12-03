import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../services/authApi';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('erp_auth_user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (e) {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem('erp_auth_token') || null);
  const [loading, setLoading] = useState(false);

  // Keep user roles & profile synced with backend on reload
  useEffect(() => {
    if (!token) return;
    let active = true;
    authApi
      .getMe(token)
      .then((res) => {
        if (active && res?.success && res?.data?.user) {
          setUser(res.data.user);
          localStorage.setItem('erp_auth_user', JSON.stringify(res.data.user));
        }
      })
      .catch((err) => {
        if (active && err?.response?.status === 401) {
          setUser(null);
          setToken(null);
          localStorage.removeItem('erp_auth_user');
          localStorage.removeItem('erp_auth_token');
        }
      });
    return () => {
      active = false;
    };
  }, [token]);

  const persistSession = (loggedUser, authToken) => {
    setUser(loggedUser);
    setToken(authToken);
    localStorage.setItem('erp_auth_user', JSON.stringify(loggedUser));
    localStorage.setItem('erp_auth_token', authToken);
  };

  /**
   * Step 1: Validate credentials (direct login for Admin, OTP for other roles)
   */
  const initiateLogin = async (email, password) => {
    setLoading(true);
    try {
      const result = await authApi.login(email, password);
      if (result.success && !result.requiresOtp && result.data?.token && result.data?.user) {
        persistSession(result.data.user, result.data.token);
      }
      return result;
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Invalid email or password',
      };
    } finally {
      setLoading(false);
    }
  };

  /**
   * Step 2: Verify OTP and establish session
   */
  const verifyOtpAndLogin = async (email, otp) => {
    setLoading(true);
    try {
      const result = await authApi.verifyOtp(email, otp);
      if (result.success && result.data) {
        persistSession(result.data.user, result.data.token);
        return { success: true, user: result.data.user };
      }
      return { success: false, message: result.message || 'OTP verification failed' };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Invalid or expired OTP code',
      };
    } finally {
      setLoading(false);
    }
  };

  /**
   * Resend OTP code
   */
  const resendOtpCode = async (email) => {
    try {
      return await authApi.resendOtp(email);
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to resend OTP',
      };
    }
  };

  const logout = () => {
    const currentToken = token || localStorage.getItem('erp_auth_token');
    if (currentToken) {
      authApi.logout(currentToken);
    }
    setUser(null);
    setToken(null);
    localStorage.removeItem('erp_auth_user');
    localStorage.removeItem('erp_auth_token');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        loading,
        initiateLogin,
        verifyOtpAndLogin,
        resendOtpCode,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
