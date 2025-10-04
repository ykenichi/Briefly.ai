import type { GmailProfile } from '../services/gmail-api';
import type { EmailData } from '../hooks/useEmails';

export const demoProfile: GmailProfile = {
  emailAddress: 'alex.rivera@briefly.ai',
  messagesTotal: 1247,
  threadsTotal: 892,
  historyId: 'demo_history',
};

// Lean on existing mock builders in useEmails.ts at runtime for lists.
// Provide a few specific IDs/subjects the script references:
export const demoHighlights = {
  packageSubject: 'Your Lunar Labs order is on the way 🚚',
  packageTracking: '1Z 999 AA1 01 2345 6784',
  packageEta: 'Today by 7:00 PM',
  meetingTitle: 'Team Sync — Roadmap & Metrics',
  meetingTime: '2:00–2:30 PM',
  travelSubject: 'SFO ⇄ JFK itinerary & boarding pass',
  travelDates: 'Oct 10–13',
};

export const scriptedQA = [
  {
    expect: [/24.*hour summary/i, /24h/i, /last.*day/i],
    answer: `Here’s your last 24 hours in ~8 lines:
• Shipping: Lunar Labs package out for delivery (ETA ${demoHighlights.packageEta}, tracking ${demoHighlights.packageTracking}).
• Finance: $128.40 receipt from CloudForge; Stripe payout scheduled Fri.
• Calendar: ${demoHighlights.meetingTitle} at ${demoHighlights.meetingTime}.
• Interviews: Recruiter from Nebula.io confirmed Thursday 10:00 AM.
• Travel: ${demoHighlights.travelSubject} (${demoHighlights.travelDates}).
• Action items: reply to Ops about vendor contract; send slide deck to Avery.`,
  },
  {
    expect: [/where('?s| is).*package/i, /lunar.*package/i, /tracking/i],
    answer: `Your Lunar Labs order is out for delivery. Tracking ${demoHighlights.packageTracking}. Carrier shows “On vehicle for delivery” with an ETA of ${demoHighlights.packageEta}.`,
  },
  {
    expect: [/meeting(s)? (today|this afternoon)/i, /upcoming.*meeting/i],
    answer: `Yes — ${demoHighlights.meetingTitle} at ${demoHighlights.meetingTime}. You also have 1:1 with Priya at 4:00–4:30 PM.`,
  },
  {
    expect: [/travel|itinerary|flight|sf|san francisco|sfo/i],
    answer: `Your ${demoHighlights.travelSubject} for ${demoHighlights.travelDates}: outbound Friday 9:35 AM (SFO→JFK), return Monday 6:40 PM (JFK→SFO). I can forward the boarding pass if you like.`,
  },
  {
    expect: [/inbox zero|anything else/i, /wrap/i],
    answer: `Two low-priority newsletters and a GitHub notification remain unread. Everything else is handled. Want me to archive them?`,
  },
];
