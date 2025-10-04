import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Alert, AlertDescription } from './ui/alert';
import { 
  BarChart3, 
  Clock, 
  TrendingUp, 
  Mail, 
  Package, 
  Calendar, 
  Users, 
  AlertCircle,
  CheckCircle,
  ArrowRight,
  Loader2
} from 'lucide-react';
import { useEmails, EmailSummary } from '../hooks/useEmails';

interface EmailSummaryViewProps {
  timeframe: '12h' | '24h';
}

export function EmailSummaryView({ timeframe }: EmailSummaryViewProps) {
  const [summaryData, setSummaryData] = useState<EmailSummary | null>(null);
  const { getEmailSummary, isLoading, error } = useEmails();
  const isLast24Hours = timeframe === '24h';

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const summary = await getEmailSummary(timeframe);
        setSummaryData(summary);
      } catch (err) {
        console.error('Failed to fetch email summary:', err);
      }
    };

    fetchSummary();
  }, [timeframe, getEmailSummary]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <span className="ml-2 text-muted-foreground">Generating email summary...</span>
      </div>
    );
  }

  if (error) {
    return (
      <Alert className="border-red-200 bg-red-50">
        <AlertCircle className="h-4 w-4 text-red-600" />
        <AlertDescription className="text-red-700">{error}</AlertDescription>
      </Alert>
    );
  }

  if (!summaryData) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No summary data available.</p>
      </div>
    );
  }

  // Map icon names to actual icon components
  const getIconComponent = (iconName: string) => {
    const iconMap: Record<string, React.ComponentType<any>> = {
      Package,
      Calendar,
      Users,
      AlertCircle,
      Mail,
      CheckCircle,
      BarChart3,
      TrendingUp,
    };
    return iconMap[iconName] || Mail;
  };

  const categoryBreakdown = isLast24Hours ? [
    { name: 'Work & Business', count: 15, percentage: 32 },
    { name: 'Shopping & Orders', count: 8, percentage: 17 },
    { name: 'Personal', count: 7, percentage: 15 },
    { name: 'Newsletters', count: 6, percentage: 13 },
    { name: 'Social & Updates', count: 5, percentage: 11 },
    { name: 'Bills & Finance', count: 4, percentage: 8 },
    { name: 'Other', count: 2, percentage: 4 }
  ] : [
    { name: 'Work & Business', count: 8, percentage: 35 },
    { name: 'Shopping & Orders', count: 4, percentage: 17 },
    { name: 'Personal', count: 3, percentage: 13 },
    { name: 'Newsletters', count: 3, percentage: 13 },
    { name: 'Social & Updates', count: 3, percentage: 13 },
    { name: 'Bills & Finance', count: 2, percentage: 9 }
  ];

  return (
    <div className="space-y-6">
      {/* Overview Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <Mail className="h-6 w-6 text-blue-600 mx-auto mb-2" />
            <p className="text-2xl font-semibold">{summaryData.totalEmails}</p>
            <p className="text-sm text-muted-foreground">Total Emails</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <AlertCircle className="h-6 w-6 text-red-600 mx-auto mb-2" />
            <p className="text-2xl font-semibold">{summaryData.importantEmails}</p>
            <p className="text-sm text-muted-foreground">Important</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Package className="h-6 w-6 text-orange-600 mx-auto mb-2" />
            <p className="text-2xl font-semibold">{summaryData.packagesTracked}</p>
            <p className="text-sm text-muted-foreground">Packages</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Calendar className="h-6 w-6 text-green-600 mx-auto mb-2" />
            <p className="text-2xl font-semibold">{summaryData.eventsFound}</p>
            <p className="text-sm text-muted-foreground">Events</p>
          </CardContent>
        </Card>
      </div>

      {/* Summary Text */}
      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground leading-relaxed">
            {summaryData.summary}
          </p>
        </CardContent>
      </Card>

      {/* Key Highlights */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-blue-600" />
            Key Highlights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            {summaryData.highlights.map((highlight) => {
              const Icon = getIconComponent(highlight.icon);
              return (
                <div 
                  key={highlight.type}
                  className={`p-4 rounded-lg ${highlight.bgColor} border-l-4 border-l-current ${highlight.color}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <Icon className={`h-5 w-5 ${highlight.color} mt-0.5`} />
                      <div>
                        <h4 className="font-medium">{highlight.title}</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          {highlight.description}
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm">
                      {highlight.action}
                      <ArrowRight className="h-3 w-3 ml-1" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Category Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-blue-600" />
            Email Categories
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {categoryBreakdown.map((category) => (
              <div key={category.name} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-32">
                    <p className="text-sm font-medium">{category.name}</p>
                  </div>
                  <div className="flex-1 bg-gray-200 rounded-full h-2 min-w-0">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${category.percentage}%` }}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground">{category.count}</span>
                  <Badge variant="secondary" className="text-xs">
                    {category.percentage}%
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Top Senders */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-blue-600" />
            Top Senders
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {summaryData.topSenders.map((sender, index) => (
              <Badge key={sender} variant="outline" className="text-sm">
                #{index + 1} {sender}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <Button variant="outline" className="h-auto p-3 justify-start">
              <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
              <span className="text-sm">Mark All Read</span>
            </Button>
            <Button variant="outline" className="h-auto p-3 justify-start">
              <Package className="h-4 w-4 mr-2 text-orange-600" />
              <span className="text-sm">Track Packages</span>
            </Button>
            <Button variant="outline" className="h-auto p-3 justify-start">
              <Calendar className="h-4 w-4 mr-2 text-blue-600" />
              <span className="text-sm">View Calendar</span>
            </Button>
            <Button variant="outline" className="h-auto p-3 justify-start">
              <AlertCircle className="h-4 w-4 mr-2 text-red-600" />
              <span className="text-sm">Review Important</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}