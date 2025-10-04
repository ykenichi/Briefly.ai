import { isDemoMode } from '../demo/config';
import { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Alert, AlertDescription } from './ui/alert';
import { Mail, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

interface LoginScreenProps {
  onLogin: () => void;
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const { signIn, isLoading, error, clearError } = useAuth();
  const [useDemo, setUseDemo] = useState(false);

  const handleGmailAuth = async () => {
    clearError();
    try {
      await signIn();
      setTimeout(() => {
        onLogin();
      }, 3000);
    } catch (error) {
      console.error('Gmail auth failed:', error);
    }
  };

  const handleDemoLogin = () => {
    setUseDemo(true);
    onLogin();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2">
            <Mail className="h-6 w-6 text-blue-600" />
            Briefly.AI
          </CardTitle>
          <CardDescription>
            Sign in to get intelligent, brief summaries of your emails with AI-powered insights
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert className="border-red-200 bg-red-50">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-700">{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-3">
            <Button 
              onClick={handleGmailAuth} 
              className="w-full bg-blue-600 hover:bg-blue-700"
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Mail className="mr-2 h-4 w-4" />
              )}
              {isLoading ? 'Connecting to Gmail...' : 'Connect with Gmail'}
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Or</span>
              </div>
            </div>

            <Button 
              onClick={handleDemoLogin} 
              variant="outline"
              className="w-full"
              disabled={isLoading}
            >
              Try Demo Version
            </Button>
          </div>

          <div className="mt-6 text-center space-y-2">
            <p className="text-sm text-muted-foreground">
              Connect your Gmail account to get AI-powered email insights
            </p>
            <p className="text-xs text-muted-foreground">
              Your data is secure and only used to generate summaries
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}