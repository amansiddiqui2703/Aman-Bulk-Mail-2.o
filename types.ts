
export interface EmailAccount {
  id: string;
  email: string;
  provider: 'gmail' | 'smtp' | 'emailjs' | 'gas' | 'local-node' | 'simulation';
  name: string;
  apiKey?: string; 
  serviceId?: string;
  templateId?: string;
  relayUrl?: string; // For GAS or Local Node
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPass?: string;
}

export interface FollowUpStep {
  id: string;
  delayDays: number;
  subject: string;
  body: string;
}

export interface EmailSettings {
  delay: number;
  subject: string;
  cc: string;
  bcc: string;
  scheduledTime?: Date;
  followUps: FollowUpStep[];
  rotationMode?: 'single' | 'round-robin';
  campaignType: 'new' | 'reply';
  unsubscribeLink?: string;
  includeUnsubscribe: boolean;
  trackingEnabled: boolean;
}

export interface Contact {
  id: string; 
  email: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  company?: string;
  website?: string;
  icebreaker?: string; 
  country?: string;
  timezone?: string;
  bounceCount?: number;
  status?: 'pending' | 'sent' | 'failed' | 'suppressed' | 'unsubscribed';
  lastSent?: number;
  threadId?: string; 
  lastMessageId?: string; 
  sequenceStep?: number;
  isReplied?: boolean;
  isBounced?: boolean;
  bounceType?: 'hard' | 'soft' | 'none';
  openCount?: number;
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

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  content: string;
}

export type EditorMode = 'manual' | 'html';
