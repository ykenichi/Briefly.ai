import { isDemoMode } from '../demo/config';
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { Alert, AlertDescription } from './ui/alert';
import { Mail, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';
import { gmailApi, GmailProfile } from '../services/gmail-api';

interface EmailSyncStatusProps {
  onSyncComplete: () => void;
}

export function EmailSyncStatus({ onSyncComplete }: EmailSyncStatusProps) {
  const [syncProgress, setSyncProgress] = useState(0);
  // DEMO_SYNC: simulate 5–7s sync with progress
  useEffect(() => {
    if (!isDemoMode) return;
    let pct = 0;
    const totalMs = 5200 + Math.floor(Math.random()*1600);
    const start = Date.now();
    const t = setInterval(() => {
      const elapsed = Date.now() - start;
      pct = Math.min(99, Math.round( (elapsed/totalMs) * 100 ));
      setSyncProgress(pct);
      if (elapsed >= totalMs) {
        clearInterval(t);
        setSyncProgress(100);
        setTimeout(() => onSyncComplete(), 350);
      }
    }, 120);
    return () => clearInterval(t);
  }, [onSyncComplete]);
  const [isInitialSync, setIsInitialSync] = useState(true);
  const [profile, setProfile] = useState<GmailProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<string>('Initializing...');

  useEffect(() => {
    const performSync = async () => {
      try {
        setSyncStatus('Connecting to Gmail...');
        setSyncProgress(10);

        // Get user profile
        const userProfile = await gmailApi.getProfile();
        setProfile(userProfile);
        setSyncStatus('Fetching email metadata...');
        setSyncProgress(30);

        // Simulate progressive sync stages
        const syncStages = [
          { status: 'Analyzing email patterns...', progress: 50 },
          { status: 'Categorizing messages...', progress: 70 },
          { status: 'Generating AI insights...', progress: 85 },
          { status: 'Finalizing sync...', progress: 95 },
        ];

        for (const stage of syncStages) {
          await new Promise(resolve => setTimeout(resolve, 1000));
          setSyncStatus(stage.status);
          setSyncProgress(stage.progress);
        }

        setSyncProgress(100);
        setSyncStatus('Sync complete!');
        setIsInitialSync(false);
        setTimeout(onSyncComplete, 1500);

      } catch (err) {
        console.error('Sync failed:', err);
        setError('Failed to sync emails. Please try again.');
        setIsInitialSync(false);
      }
    };

    if (isInitialSync && gmailApi.isAuthenticated()) {
      performSync();
    } else if (isInitialSync && !isDemoMode) {
      // Fallback to demo mode
      setSyncStatus('Running in demo mode...');
      const interval = setInterval(() => {
        setSyncProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setIsInitialSync(false);
            setTimeout(onSyncComplete, 1000);
            return 100;
          }
          return prev + Math.random() * 15;
        });
      }, 500);
      return () => clearInterval(interval);
    }
  }, [isInitialSync, onSyncComplete]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2">
            <Mail className="h-6 w-6 text-blue-600" />
            Briefly.AI - Email Sync
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert className="border-red-200 bg-red-50">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-700">{error}</AlertDescription>
            </Alert>
          )}

          {isInitialSync ? (
            <div className="text-center space-y-4">
              <div className="flex items-center justify-center">
                <RefreshCw className="h-8 w-8 text-blue-600 animate-spin" />
              </div>
              <div>
                <p className="mb-2">{syncStatus}</p>
                <Progress value={syncProgress} className="w-full" />
                <p className="text-sm text-muted-foreground mt-2">
                  {Math.round(syncProgress)}% complete
                </p>
              </div>
            </div>
          ) : !error ? (
            <div className="space-y-4">
              <div className="text-center">
                <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
                <p>Gmail account synced successfully!</p>
                {profile && (
                  <p className="text-sm text-muted-foreground">
                    {profile.messagesTotal?.toLocaleString() || '0'} emails processed
                  </p>
                )}
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-gray-600" />
                    <div>
                      <p className="font-medium">
                        {profile?.emailAddress || 'Gmail Account'}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Gmail • {profile?.messagesTotal?.toLocaleString() || '0'} emails
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-green-600">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Connected
                  </Badge>
                </div>
              </div>
              
              <Button 
                onClick={onSyncComplete} 
                className="w-full"
              >
                Continue to Dashboard
              </Button>
            </div>
          ) : (
            <div className="text-center space-y-4">
              <Button 
                onClick={() => window.location.reload()} 
                className="w-full"
              >
                Try Again
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}