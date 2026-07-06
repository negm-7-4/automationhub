import { Github } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { API_BASE } from '@/lib/api';

const googleEnabled = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);
const githubEnabled = Boolean(import.meta.env.VITE_GITHUB_CLIENT_ID);

export function OAuthButtons() {
  if (!googleEnabled && !githubEnabled) return null;
  return (
    <div className="space-y-2">
      {googleEnabled && (
        <Button variant="outline" className="w-full" asChild>
          <a href={`${API_BASE}/auth/google`}>
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden>
              <path
                fill="currentColor"
                d="M12 11v3.5h4.8c-.2 1.2-1.5 3.6-4.8 3.6-2.9 0-5.2-2.4-5.2-5.3S9.1 7.5 12 7.5c1.6 0 2.7.7 3.3 1.3l2.3-2.2C16.1 5.2 14.3 4.4 12 4.4 7.7 4.4 4.2 7.9 4.2 12.2S7.7 20 12 20c4.6 0 7.6-3.2 7.6-7.7 0-.5 0-.9-.1-1.3H12Z"
              />
            </svg>
            Continue with Google
          </a>
        </Button>
      )}
      {githubEnabled && (
        <Button variant="outline" className="w-full" asChild>
          <a href={`${API_BASE}/auth/github`}>
            <Github className="h-4 w-4" />
            Continue with GitHub
          </a>
        </Button>
      )}
      <div className="relative py-1 text-center">
        <span className="relative z-10 bg-card px-2 text-xs text-muted-foreground">or</span>
        <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
      </div>
    </div>
  );
}
