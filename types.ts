export enum UserRole {
  PARTICIPANT = 'participant',
  MODERATOR = 'moderator'
}

export interface MeetingCredentials {
  roomName: string;
  participantName: string;
  identity: string;
  token: string;
  serverUrl: string;
  role: UserRole;
}

export interface AppConfig {
    livekitUrl: string;
    apiKey: string;
    apiSecret: string;
}

export interface TokenResponse {
  token: string;
  serverUrl: string;
  error?: string;
}

export interface AdminMuteRequest {
  roomName: string;
  identityToMute: string;
  trackSid?: string; // Optional, if specific track
  mute: boolean;
}