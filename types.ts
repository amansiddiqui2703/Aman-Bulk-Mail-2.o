
export interface EmailAccount {
  id: string;
  email: string;
  provider: 'gmail' | 'smtp' | 'emailjs' | 'gas';
  name: string;
  apiKey?: string; 
  serviceId?: string;
  templateId?: string;
  relayUrl?: string; // For Google Apps Script
}

export interface FollowUpStep {
  id: string;
  delayDays: number;
  preferredTime?: string; 
  subject: string;
  body: string;
}

// Added EmailSettings interface to fix missing export error
export interface EmailSettings {
  delay: number;
  subject: string;
  cc: string;
  bcc: string;
  scheduledTime?: Date;
  followUps: FollowUpStep[];
}

// Added EmailTemplate interface to fix missing export error
export interface EmailTemplate {
  id: string;
  name: string;
  content: string;
  timestamp: number;
}

export interface Contact {
  email: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  company?: string;
  website?: string;
  country?: string;
  timezone?: string;
  status?: 'pending' | 'sent' | 'failed' | 'suppressed';
  lastSent?: number;
  threadId?: string; 
  sequenceStep?: number;
  isReplied?: boolean;
  repliedAt?: number;
  isBounced?: boolean;
  bounceType?: 'hard' | 'soft' | 'none';
  bounceCount?: number;
  isUnsubscribed?: boolean;
  openCount?: number;
  firstOpenedAt?: number;
  lastOpenedAt?: number;
  ipAddress?: string;
  deviceType?: string;
  emailClient?: string;
  isSuppressed?: boolean;
}

export interface CampaignStats {
  id: string;
  name: string;
  sent: number;
  opens: number;
  clicks: number;
  replies: number;
  bounces: number;
  timestamp: number;
}

export type EditorMode = 'manual' | 'html';