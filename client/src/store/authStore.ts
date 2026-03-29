import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api } from '../lib/axios';
import { jwtDecode } from 'jwt-decode';

interface User {
  id: number;
  name: string;
  email: string;
  role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE';
  companyId: number;
  company?: {
    name: string;
    country: string;
    currency: string;
  };
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

interface AuthActions {
  login: (email: string, password: string) => Promise<void>;
  signup: (data: {
    name: string;
    email: string;
    password: string;
    companyName: string;
    country: string;
  }) => Promise<void>;
  logout: () => void;
  initFromStorage: () => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState & AuthActions>()(
  persist(
    (set, get) => ({
      // Initial state
      user: null,
      token: null,
      isLoading: false,
      isAuthenticated: false,

      // Actions
      login: async (email: string, password: string) => {
        try {
          set({ isLoading: true });
          
          const response = await api.post('/auth/login', { email, password });
          const { token, user } = response.data;
          
          // Save token to localStorage
          localStorage.setItem('rembish_token', token);
          
          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
          });
          
          // Redirect based on role
          const redirectMap = {
            ADMIN: '/admin/dashboard',
            MANAGER: '/manager/queue',
            EMPLOYEE: '/employee/expenses',
          };
          
          window.location.href = redirectMap[user.role] || '/employee/expenses';
          
        } catch (error: any) {
          set({ isLoading: false });
          throw error;
        }
      },

      signup: async (data) => {
        try {
          set({ isLoading: true });
          
          const response = await api.post('/auth/signup', data);
          const { token, user } = response.data;
          
          // Save token to localStorage
          localStorage.setItem('rembish_token', token);
          
          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
          });
          
          // Redirect to admin dashboard for new signup
          window.location.href = '/admin/dashboard';
          
        } catch (error: any) {
          set({ isLoading: false });
          throw error;
        }
      },

      logout: () => {
        // Clear localStorage
        localStorage.removeItem('rembish_token');
        
        // Reset store
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
        });
        
        // Redirect to login
        window.location.href = '/login';
      },

      initFromStorage: () => {
        try {
          const token = localStorage.getItem('rembish_token');
          
          if (!token) {
            set({ isAuthenticated: false });
            return;
          }
          
          // Decode token to check if it's expired
          const decoded: any = jwtDecode(token);
          const currentTime = Date.now() / 1000;
          
          if (decoded.exp < currentTime) {
            // Token expired
            localStorage.removeItem('rembish_token');
            set({ 
              token: null, 
              user: null, 
              isAuthenticated: false 
            });
            return;
          }
          
          // Token is valid, set user from decoded payload
          const user: User = {
            id: decoded.userId,
            name: decoded.name,
            email: '', // Will be fetched from API if needed
            role: decoded.role,
            companyId: decoded.companyId,
          };
          
          set({
            token,
            user,
            isAuthenticated: true,
          });
          
        } catch (error) {
          console.error('Error initializing auth from storage:', error);
          localStorage.removeItem('rembish_token');
          set({ 
            token: null, 
            user: null, 
            isAuthenticated: false 
          });
        }
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading });
      },
    }),
    {
      name: 'rembish-auth',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);