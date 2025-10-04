import { isDemoMode } from '../demo/config';
import { useState, useEffect, useCallback } from 'react';
import { gmailApi, AuthResponse, GmailProfile } from '../services/gmail-api';

export interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  profile: GmailProfile | null;
  error: string | null;
}

export function useAuth() {
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    isLoading: true,
    profile: null,
    error: null,
  });

  // Check if user is already authenticated on mount
  useEffect(() => {
    // DEMO_PATCH: auto-auth in demo mode
    if (isDemoMode) {
      setAuthState({ isAuthenticated: true, isLoading: false, profile: { emailAddress: 'alex.rivera@briefly.ai', messagesTotal: 1247, threadsTotal: 892, historyId: 'demo' }, error: null });
      return;
    }
    const checkAuth = async () => {
      try {
        if (gmailApi.isAuthenticated()) {
          // Try to fetch profile to verify token is still valid
          const profile = await gmailApi.getProfile();
          setAuthState({
            isAuthenticated: true,
            isLoading: false,
            profile,
            error: null,
          });
        } else {
          setAuthState({
            isAuthenticated: false,
            isLoading: false,
            profile: null,
            error: null,
          });
        }
      } catch (error) {
        // Token might be expired or invalid
        gmailApi.signOut();
        setAuthState({
          isAuthenticated: false,
          isLoading: false,
          profile: null,
          error: 'Authentication expired. Please sign in again.',
        });
      }
    };

    checkAuth();
  }, []);

  // Initiate Gmail OAuth2 authentication
  const signIn = useCallback(async (): Promise<void> => {
    try {
      setAuthState(prev => ({ ...prev, isLoading: true, error: null }));
      
      // For demo purposes, simulate authentication success
      // In a real app, this would initiate the actual OAuth flow
      setTimeout(() => {
        const mockProfile = {
          emailAddress: 'demo@gmail.com',
          messagesTotal: 1247,
          threadsTotal: 892,
          historyId: 'mock_history_id',
        };

        setAuthState({
          isAuthenticated: true,
          isLoading: false,
          profile: mockProfile,
          error: null,
        });
      }, 2000);
      
    } catch (error) {
      setAuthState({
        isAuthenticated: false,
        isLoading: false,
        profile: null,
        error: 'Failed to initiate authentication',
      });
    }
  }, []);

  // Sign out
  const signOut = useCallback(() => {
    gmailApi.signOut();
    setAuthState({
      isAuthenticated: false,
      isLoading: false,
      profile: null,
      error: null,
    });
  }, []);

  // Clear error
  const clearError = useCallback(() => {
    setAuthState(prev => ({ ...prev, error: null }));
  }, []);

  return {
    ...authState,
    signIn,
    signOut,
    clearError,
  };
}

