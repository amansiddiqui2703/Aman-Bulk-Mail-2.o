
export interface ApiKey {
  id: string;
  key: string;
  label: string;
  status: 'active' | 'rate-limited' | 'invalid';
  lastUsed?: number;
}

export interface EmailAccount {
  id: string;
  email: string;
  provider: 'gmail' | 'smtp' | 'emailjs' | 'gas' | 'local-node' | 'simulation';
  name: string;
  apiKey?: string; 
  serviceId?: string;
  templateId?: string;
  relayUrl?: string; 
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
  condition: 'always' | 'not_opened';
}

export interface EmailSettings {
  delay: number;
  subject: string;
  subjectB?: string;
  abTestEnabled: boolean;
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
  clickCount?: number;
}

export interface DiscoveryResult {
  website: string;
  emails: string[];
  status: 'pending' | 'processing' | 'completed' | 'failed';
  error?: string;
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
