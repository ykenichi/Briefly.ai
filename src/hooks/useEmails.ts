import { useState, useEffect, useCallback } from 'react';
import { gmailApi, GmailMessage, extractEmailContent } from '../services/gmail-api';

export interface EmailData {
  id: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  snippet: string;
  body: string;
  labels: string[];
  isRead: boolean;
}

export interface EmailSummary {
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
    icon: string;
    color: string;
    bgColor: string;
  }>;
}

export interface CategoryResults {
  emails: EmailData[];
  summary: string;
  count: number;
  category: string;
}

export function useEmails() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Convert Gmail message to our EmailData format
  const convertGmailMessage = useCallback((gmailMessage: GmailMessage): EmailData => {
    const { subject, from, to, date, body } = extractEmailContent(gmailMessage);
    
    return {
      id: gmailMessage.id,
      subject,
      from,
      to,
      date,
      snippet: gmailMessage.snippet,
      body,
      labels: gmailMessage.labelIds,
      isRead: !gmailMessage.labelIds.includes('UNREAD'),
    };
  }, []);

  // Get email summary for dashboard
  const getEmailSummary = useCallback(async (timeframe: '12h' | '24h'): Promise<EmailSummary> => {
    setIsLoading(true);
    setError(null);

    try {
      if (gmailApi.isAuthenticated()) {
        // Use real Gmail API
        const summary = await gmailApi.generateEmailSummary(timeframe);
        return {
          ...summary,
          highlights: summary.highlights.map(h => ({
            ...h,
            icon: getIconForHighlightType(h.type),
            color: getColorForHighlightType(h.type),
            bgColor: getBgColorForHighlightType(h.type),
          })),
        };
      } else {
        // Fallback to mock data
        return getMockEmailSummary(timeframe);
      }
    } catch (err) {
      console.error('Error fetching email summary:', err);
      setError('Failed to generate email summary');
      // Return mock data as fallback
      return getMockEmailSummary(timeframe);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Search emails by category
  const searchEmailsByCategory = useCallback(async (category: string, query?: string): Promise<CategoryResults> => {
    setIsLoading(true);
    setError(null);

    try {
      if (gmailApi.isAuthenticated()) {
        // Use real Gmail API
        const results = await gmailApi.searchEmailsByCategory(category);
        const emails = results.emails.map(convertGmailMessage);
        
        return {
          emails,
          summary: results.summary,
          count: results.count,
          category,
        };
      } else {
        // Fallback to mock data
        return getMockCategoryResults(category, query);
      }
    } catch (err) {
      console.error('Error searching emails:', err);
      setError('Failed to search emails');
      // Return mock data as fallback
      return getMockCategoryResults(category, query);
    } finally {
      setIsLoading(false);
    }
  }, [convertGmailMessage]);

  // Get emails with optional query
  const getEmails = useCallback(async (options: {
    query?: string;
    maxResults?: number;
    pageToken?: string;
    labelIds?: string[];
  } = {}): Promise<{ emails: EmailData[]; nextPageToken?: string; total: number }> => {
    setIsLoading(true);
    setError(null);

    try {
      if (gmailApi.isAuthenticated()) {
        const response = await gmailApi.getEmails(options);
        const emails = response.messages.map(convertGmailMessage);
        
        return {
          emails,
          nextPageToken: response.nextPageToken,
          total: response.resultSizeEstimate,
        };
      } else {
        // Return mock data
        return {
          emails: getMockEmails().slice(0, options.maxResults || 50),
          total: getMockEmails().length,
        };
      }
    } catch (err) {
      console.error('Error fetching emails:', err);
      setError('Failed to fetch emails');
      return { emails: [], total: 0 };
    } finally {
      setIsLoading(false);
    }
  }, [convertGmailMessage]);

  return {
    isLoading,
    error,
    getEmailSummary,
    searchEmailsByCategory,
    getEmails,
  };
}

// Helper functions for styling highlights
function getIconForHighlightType(type: string): string {
  const iconMap: Record<string, string> = {
    packages: 'Package',
    events: 'Calendar',
    work: 'Briefcase',
    important: 'AlertCircle',
    social: 'Users',
    newsletter: 'Mail',
    finance: 'DollarSign',
    travel: 'Plane',
  };
  return iconMap[type.toLowerCase()] || 'Mail';
}

function getColorForHighlightType(type: string): string {
  const colorMap: Record<string, string> = {
    packages: 'text-orange-600',
    events: 'text-green-600',
    work: 'text-blue-600',
    important: 'text-red-600',
    social: 'text-purple-600',
    newsletter: 'text-indigo-600',
    finance: 'text-emerald-600',
    travel: 'text-sky-600',
  };
  return colorMap[type.toLowerCase()] || 'text-gray-600';
}

function getBgColorForHighlightType(type: string): string {
  const bgColorMap: Record<string, string> = {
    packages: 'bg-orange-50',
    events: 'bg-green-50',
    work: 'bg-blue-50',
    important: 'bg-red-50',
    social: 'bg-purple-50',
    newsletter: 'bg-indigo-50',
    finance: 'bg-emerald-50',
    travel: 'bg-sky-50',
  };
  return bgColorMap[type.toLowerCase()] || 'bg-gray-50';
}

// Mock data functions for fallback
function getMockEmailSummary(timeframe: '12h' | '24h'): EmailSummary {
  const isLast24Hours = timeframe === '24h';
  
  return {
    totalEmails: isLast24Hours ? 47 : 23,
    importantEmails: isLast24Hours ? 8 : 4,
    packagesTracked: isLast24Hours ? 3 : 2,
    eventsFound: isLast24Hours ? 4 : 2,
    summary: isLast24Hours 
      ? 'In the past 24 hours, you received 47 emails with significant activity across multiple categories. Your MacBook Pro order is out for delivery and should arrive today, while two Amazon packages are currently in transit. You have 4 upcoming events including a team meeting in 2 hours and a dentist appointment tomorrow. Work communications dominated your inbox with 15 emails including project updates, meeting invitations, and team announcements.'
      : 'Over the last 12 hours, you received 23 emails with focused activity in key areas. Your MacBook Pro package is out for delivery and expected to arrive today, with one additional Amazon delivery confirmed. You have 2 important upcoming events: a team meeting scheduled in 2 hours and a doctor appointment reminder.',
    highlights: [
      {
        type: 'packages',
        title: 'Package Deliveries',
        description: isLast24Hours ? '3 packages tracked, 1 arriving today' : '2 packages tracked, 1 arriving today',
        count: isLast24Hours ? 3 : 2,
        icon: 'Package',
        color: 'text-orange-600',
        bgColor: 'bg-orange-50',
      },
      {
        type: 'events',
        title: 'Upcoming Events',
        description: isLast24Hours ? '4 events scheduled this week' : '2 events scheduled today',
        count: isLast24Hours ? 4 : 2,
        icon: 'Calendar',
        color: 'text-green-600',
        bgColor: 'bg-green-50',
      },
      {
        type: 'work',
        title: 'Work Updates',
        description: isLast24Hours ? '15 work-related emails' : '8 work-related emails',
        count: isLast24Hours ? 15 : 8,
        icon: 'Briefcase',
        color: 'text-blue-600',
        bgColor: 'bg-blue-50',
      },
      {
        type: 'important',
        title: 'Urgent Items',
        description: isLast24Hours ? '8 emails need attention' : '4 emails need attention',
        count: isLast24Hours ? 8 : 4,
        icon: 'AlertCircle',
        color: 'text-red-600',
        bgColor: 'bg-red-50',
      },
    ],
  };
}

function getMockCategoryResults(category: string, query?: string): CategoryResults {
  // Mock data based on category
  const mockData: Record<string, { emails: EmailData[]; summary: string; count: number }> = {
    packages: {
      emails: getMockPackageEmails(),
      summary: 'Found 3 package-related emails. Your MacBook Pro is out for delivery and expected today. Two Amazon orders are in transit.',
      count: 3,
    },
    events: {
      emails: getMockEventEmails(),
      summary: 'Found 4 upcoming events. Team meeting in 2 hours, dentist appointment tomorrow, and 2 other scheduled events.',
      count: 4,
    },
    interviews: {
      emails: getMockInterviewEmails(),
      summary: 'Found 2 interview-related emails. One confirmation for Thursday and one follow-up message.',
      count: 2,
    },
  };

  return mockData[category] || { emails: [], summary: 'No emails found for this category.', count: 0, category };
}

function getMockEmails(): EmailData[] {
  return [
    {
      id: '1',
      subject: 'Your MacBook Pro order is out for delivery',
      from: 'Apple Store <orders@apple.com>',
      to: 'user@gmail.com',
      date: '2024-10-04T10:30:00Z',
      snippet: 'Your MacBook Pro 14-inch is out for delivery and will arrive today between 2-6 PM.',
      body: 'Your MacBook Pro 14-inch is out for delivery and will arrive today between 2-6 PM.',
      labels: ['INBOX', 'CATEGORY_PURCHASES'],
      isRead: false,
    },
    // Add more mock emails as needed
  ];
}

function getMockPackageEmails(): EmailData[] {
  return [
    {
      id: '1',
      subject: 'Your MacBook Pro order is out for delivery',
      from: 'Apple Store <orders@apple.com>',
      to: 'user@gmail.com',
      date: '2024-10-04T10:30:00Z',
      snippet: 'Your MacBook Pro 14-inch is out for delivery and will arrive today between 2-6 PM.',
      body: 'Your MacBook Pro 14-inch is out for delivery and will arrive today between 2-6 PM.',
      labels: ['INBOX', 'CATEGORY_PURCHASES'],
      isRead: false,
    },
    {
      id: '2',
      subject: 'Amazon order shipped',
      from: 'Amazon <shipment-tracking@amazon.com>',
      to: 'user@gmail.com',
      date: '2024-10-04T08:15:00Z',
      snippet: 'Your order of Wireless Headphones has shipped and will arrive in 2-3 business days.',
      body: 'Your order of Wireless Headphones has shipped and will arrive in 2-3 business days.',
      labels: ['INBOX', 'CATEGORY_PURCHASES'],
      isRead: true,
    },
  ];
}

function getMockEventEmails(): EmailData[] {
  return [
    {
      id: '3',
      subject: 'Team Meeting - Project Update',
      from: 'Sarah Johnson <sarah@company.com>',
      to: 'user@gmail.com',
      date: '2024-10-04T12:00:00Z',
      snippet: 'Reminder: Team meeting today at 2 PM to discuss project progress.',
      body: 'Reminder: Team meeting today at 2 PM to discuss project progress.',
      labels: ['INBOX', 'CATEGORY_SOCIAL'],
      isRead: false,
    },
  ];
}

function getMockInterviewEmails(): EmailData[] {
  return [
    {
      id: '4',
      subject: 'Interview Confirmation - Software Engineer Position',
      from: 'HR Team <hr@techcorp.com>',
      to: 'user@gmail.com',
      date: '2024-10-04T09:45:00Z',
      snippet: 'Confirming your interview for Thursday, October 10th at 10:00 AM.',
      body: 'Confirming your interview for Thursday, October 10th at 10:00 AM.',
      labels: ['INBOX', 'IMPORTANT'],
      isRead: false,
    },
  ];
}