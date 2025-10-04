import { useEffect } from 'react';
import { toast } from 'sonner';
import { isDemoMode } from '../demo/config';
import { demoHighlights } from '../demo/data';

export function DemoHotkeys() {
  useEffect(() => {
    if (!isDemoMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1') {
        toast('Package delivered!', {
          description: `${demoHighlights.packageSubject}\nTracking ${demoHighlights.packageTracking}`,
          action: { label: 'View', onClick: () => {} },
        });
      } else if (e.key === '2') {
        toast('Meeting starting in 10m', {
          description: `${demoHighlights.meetingTitle} · ${demoHighlights.meetingTime}`,
          action: { label: 'Open Calendar', onClick: () => {} },
        });
      } else if (e.key === '3') {
        toast('New itinerary available', {
          description: `${demoHighlights.travelSubject} · ${demoHighlights.travelDates}`,
          action: { label: 'Open', onClick: () => {} },
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return null;
}
