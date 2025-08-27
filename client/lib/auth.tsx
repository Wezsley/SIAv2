import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  avatarColor: string;
}

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  register: (userData: RegisterData) => Promise<boolean>;
  logout: () => void;
  loading: boolean;
}

interface RegisterData {
  username: string;
  email: string;
  password: string;
  fullName: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in on app start
    const token = localStorage.getItem('auth_token');
    if (token) {
      fetchProfile(token);
    } else {
      setLoading(false);
    }
  }, []);

  const fetchProfile = async (token: string) => {
    // Check if in demo mode
    const isDemoMode = localStorage.getItem('demo_mode') === 'true';

    if (isDemoMode) {
      // Set demo user based on token
      if (token === 'demo-token-belmonte') {
        setUser({
          id: 1,
          username: 'belmonte',
          email: 'belmonte@sia.com',
          fullName: 'Belmonte',
          avatarColor: '#8b5cf6'
        });
      } else {
        setUser({
          id: 1,
          username: 'demo',
          email: 'demo@demo.com',
          fullName: 'Demo User',
          avatarColor: '#3b82f6'
        });
      }
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/auth/profile', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
      } else {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('demo_mode');
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      localStorage.removeItem('auth_token');
      localStorage.removeItem('demo_mode');
    } finally {
      setLoading(false);
    }
  };

  const login = async (username: string, password: string): Promise<boolean> => {
    // Demo login for immediate access
    if (username === 'demo' && password === 'demo') {
      const demoUser = {
        id: 1,
        username: 'demo',
        email: 'demo@demo.com',
        fullName: 'Demo User',
        avatarColor: '#3b82f6'
      };
      localStorage.setItem('auth_token', 'demo-token-123');
      localStorage.setItem('demo_mode', 'true');
      setUser(demoUser);
      return true;
    }

    // SIA Group 7 demo login
    if (username === 'belmonte' && password === 'sia2024') {
      const demoUser = {
        id: 1,
        username: 'belmonte',
        email: 'belmonte@sia.com',
        fullName: 'Belmonte',
        avatarColor: '#8b5cf6'
      };
      localStorage.setItem('auth_token', 'demo-token-belmonte');
      localStorage.setItem('demo_mode', 'true');
      setUser(demoUser);
      return true;
    }

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username, password })
      });

      // Always parse the response body once, regardless of success/failure
      let data;
      try {
        data = await response.json();
      } catch (parseError) {
        console.error('Failed to parse response:', parseError);
        return false;
      }

      if (response.ok) {
        localStorage.setItem('auth_token', data.token);
        localStorage.removeItem('demo_mode');
        setUser(data.user);
        return true;
      } else {
        console.error('Login failed:', data.error || 'Unknown error');
        return false;
      }
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const register = async (userData: RegisterData): Promise<boolean> => {
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(userData)
      });

      // Always parse the response body once, regardless of success/failure
      let data;
      try {
        data = await response.json();
      } catch (parseError) {
        console.error('Failed to parse response:', parseError);
        return false;
      }

      if (response.ok) {
        localStorage.setItem('auth_token', data.token);
        setUser(data.user);
        return true;
      } else {
        console.error('Registration failed:', data.error || 'Unknown error');
        return false;
      }
    } catch (error) {
      console.error('Registration error:', error);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('demo_mode');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

// API utility functions
export const getAuthToken = () => {
  return localStorage.getItem('auth_token');
};

export const apiRequest = async (url: string, options: RequestInit = {}) => {
  const token = getAuthToken();
  const isDemoMode = localStorage.getItem('demo_mode') === 'true';

  // Handle demo mode - return mock responses
  if (isDemoMode) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        }));
      }, 300); // Simulate network delay
    });
  }

  const defaultHeaders: HeadersInit = {
    'Content-Type': 'application/json',
  };

  if (token) {
    defaultHeaders['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  });

  if (response.status === 401) {
    // Token expired or invalid
    localStorage.removeItem('auth_token');
    localStorage.removeItem('demo_mode');
    window.location.reload();
  }

  return response;
};
