// Gmail API service for OAuth2 integration with backend server

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
}

export interface GmailMessage {
  id: string;
  threadId: string;
  labelIds: string[];
  snippet: string;
  payload: {
    headers: Array<{
      name: string;
      value: string;
    }>;
    parts?: Array<{
      mimeType: string;
      body: {
        data?: string;
        size: number;
      };
    }>;
    body: {
      data?: string;
      size: number;
    };
  };
  sizeEstimate: number;
  historyId: string;
  internalDate: string;
}

export interface GmailProfile {
  emailAddress: string;
  messagesTotal: number;
  threadsTotal: number;
  historyId: string;
}

export interface EmailSyncResponse {
  messages: GmailMessage[];
  nextPageToken?: string;
  resultSizeEstimate: number;
}

export interface AuthResponse {
  tokens: AuthTokens;
  profile: GmailProfile;
  success: boolean;
  error?: string;
}

// Configuration for the backend API server
// In a production environment, this would be configured properly
const API_BASE_URL = 'http://localhost:3001/api';

class GmailApiService {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  // Initialize OAuth2 flow
  async initiateAuth(): Promise<{ authUrl: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/gmail/init`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Backend not available, using demo mode:', error);
      // Return mock auth URL for demo
      return { authUrl: 'https://accounts.google.com/oauth2/auth?mock=true' };
    }
  }

  // Handle OAuth2 callback with authorization code
  async handleAuthCallback(authCode: string): Promise<AuthResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/gmail/callback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ code: authCode }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const authData: AuthResponse = await response.json();
      
      if (authData.success && authData.tokens) {
        this.accessToken = authData.tokens.accessToken;
        this.refreshToken = authData.tokens.refreshToken;
        
        // Store tokens in localStorage for persistence
        localStorage.setItem('gmail_access_token', this.accessToken);
        localStorage.setItem('gmail_refresh_token', this.refreshToken);
      }

      return authData;
    } catch (error) {
      console.error('Backend not available, using mock auth:', error);
      // Return mock auth response for demo
      const mockTokens = {
        accessToken: 'mock_access_token',
        refreshToken: 'mock_refresh_token',
        expiresIn: 3600,
        tokenType: 'Bearer',
      };
      
      const mockProfile = {
        emailAddress: 'demo@gmail.com',
        messagesTotal: 1247,
        threadsTotal: 892,
        historyId: 'mock_history_id',
      };

      this.accessToken = mockTokens.accessToken;
      this.refreshToken = mockTokens.refreshToken;
      localStorage.setItem('gmail_access_token', this.accessToken);
      localStorage.setItem('gmail_refresh_token', this.refreshToken);

      return {
        tokens: mockTokens,
        profile: mockProfile,
        success: true,
      };
    }
  }

  // Refresh access token using refresh token
  async refreshAccessToken(): Promise<boolean> {
    if (!this.refreshToken) {
      this.refreshToken = localStorage.getItem('gmail_refresh_token');
    }

    if (!this.refreshToken) {
      throw new Error('No refresh token available');
    }

    try {
      const response = await fetch(`${API_BASE_URL}/auth/gmail/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ refreshToken: this.refreshToken }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const tokenData = await response.json();
      this.accessToken = tokenData.accessToken;
      localStorage.setItem('gmail_access_token', this.accessToken);

      return true;
    } catch (error) {
      console.error('Error refreshing token:', error);
      return false;
    }
  }

  // Get user profile information
  async getProfile(): Promise<GmailProfile> {
    await this.ensureValidToken();

    try {
      const response = await fetch(`${API_BASE_URL}/gmail/profile`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });

      if (!response.ok) {
        if (response.status === 401) {
          await this.refreshAccessToken();
          return this.getProfile(); // Retry with new token
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Backend not available, using mock profile:', error);
      // Return mock profile for demo
      return {
        emailAddress: 'demo@gmail.com',
        messagesTotal: 1247,
        threadsTotal: 892,
        historyId: 'mock_history_id',
      };
    }
  }

  // Fetch emails with optional query parameters
  async getEmails(options: {
    query?: string;
    maxResults?: number;
    pageToken?: string;
    labelIds?: string[];
  } = {}): Promise<EmailSyncResponse> {
    await this.ensureValidToken();

    const params = new URLSearchParams();
    if (options.query) params.append('q', options.query);
    if (options.maxResults) params.append('maxResults', options.maxResults.toString());
    if (options.pageToken) params.append('pageToken', options.pageToken);
    if (options.labelIds) params.append('labelIds', options.labelIds.join(','));

    try {
      const response = await fetch(`${API_BASE_URL}/gmail/messages?${params}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });

      if (!response.ok) {
        if (response.status === 401) {
          await this.refreshAccessToken();
          return this.getEmails(options); // Retry with new token
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching emails:', error);
      throw new Error('Failed to fetch emails');
    }
  }

  // Get a specific email by ID
  async getEmail(messageId: string): Promise<GmailMessage> {
    await this.ensureValidToken();

    try {
      const response = await fetch(`${API_BASE_URL}/gmail/messages/${messageId}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });

      if (!response.ok) {
        if (response.status === 401) {
          await this.refreshAccessToken();
          return this.getEmail(messageId); // Retry with new token
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching email:', error);
      throw new Error('Failed to fetch email');
    }
  }

  // Search emails by category using AI-powered backend analysis
  async searchEmailsByCategory(category: string, timeframe?: string): Promise<{
    emails: GmailMessage[];
    summary: string;
    count: number;
  }> {
    await this.ensureValidToken();

    try {
      const response = await fetch(`${API_BASE_URL}/gmail/search/category`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ category, timeframe }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          await this.refreshAccessToken();
          return this.searchEmailsByCategory(category, timeframe); // Retry with new token
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error searching emails by category:', error);
      throw new Error('Failed to search emails');
    }
  }

  // Generate AI-powered email summary
  async generateEmailSummary(timeframe: '12h' | '24h'): Promise<{
    totalEmails: number;
    importantEmails: number;
    packagesTracked: number;
    eventsFound: number;
    summary: string;
    highlights: Array<{
      type: string;
      title: string;
      description: string;
      count: number;
    }>;
  }> {
    await this.ensureValidToken();

    try {
      const response = await fetch(`${API_BASE_URL}/gmail/summary`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ timeframe }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          await this.refreshAccessToken();
          return this.generateEmailSummary(timeframe); // Retry with new token
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error generating email summary:', error);
      throw new Error('Failed to generate email summary');
    }
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    if (!this.accessToken) {
      this.accessToken = localStorage.getItem('gmail_access_token');
    }
    return !!this.accessToken;
  }

  // Sign out and clear tokens
  signOut(): void {
    this.accessToken = null;
    this.refreshToken = null;
    localStorage.removeItem('gmail_access_token');
    localStorage.removeItem('gmail_refresh_token');
  }

  // Ensure we have a valid access token
  private async ensureValidToken(): Promise<void> {
    if (!this.accessToken) {
      this.accessToken = localStorage.getItem('gmail_access_token');
    }

    if (!this.accessToken) {
      throw new Error('No access token available');
    }

    // Note: In a real implementation, you'd want to check token expiry
    // and refresh if needed. For now, we'll rely on the 401 responses
    // to trigger token refresh.
  }
}

// Export singleton instance
export const gmailApi = new GmailApiService();

// Helper function to extract email content from Gmail message
export function extractEmailContent(message: GmailMessage): {
  subject: string;
  from: string;
  to: string;
  date: string;
  body: string;
} {
  const headers = message.payload.headers;
  
  const subject = headers.find(h => h.name.toLowerCase() === 'subject')?.value || '';
  const from = headers.find(h => h.name.toLowerCase() === 'from')?.value || '';
  const to = headers.find(h => h.name.toLowerCase() === 'to')?.value || '';
  const date = headers.find(h => h.name.toLowerCase() === 'date')?.value || '';

  // Extract body content (simplified - in reality you'd need to handle multipart messages)
  let body = '';
  if (message.payload.body.data) {
    body = atob(message.payload.body.data.replace(/-/g, '+').replace(/_/g, '/'));
  } else if (message.payload.parts) {
    const textPart = message.payload.parts.find(part => 
      part.mimeType === 'text/plain' || part.mimeType === 'text/html'
    );
    if (textPart && textPart.body.data) {
      body = atob(textPart.body.data.replace(/-/g, '+').replace(/_/g, '/'));
    }
  }

  return { subject, from, to, date, body };
}