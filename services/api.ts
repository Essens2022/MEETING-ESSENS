
import { UserRole, AdminMuteRequest, AppConfig } from '../types';

// Helper for Base64Url encoding needed for JWT
const base64UrlEncode = (str: string): string => {
    return btoa(str)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
};

// Helper to sign JWT using HMAC-SHA256 directly in browser
const sign = async (data: string, secret: string): Promise<string> => {
    const encoder = new TextEncoder();
    const keyData = encoder.encode(secret);
    const cryptoKey = await crypto.subtle.importKey(
        "raw", 
        keyData, 
        { name: "HMAC", hash: "SHA-256" }, 
        false, 
        ["sign"]
    );
    const signature = await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(data));
    // Convert signature (ArrayBuffer) to binary string for btoa
    const binarySignature = String.fromCharCode(...new Uint8Array(signature));
    return base64UrlEncode(binarySignature);
};

export const generateLocalToken = async (
    roomName: string,
    participantName: string,
    role: UserRole,
    apiUrl: string,
    apiKey: string,
    apiSecret: string
): Promise<{ token: string; serverUrl: string }> => {
    
    if (!apiKey || !apiSecret || !apiUrl) {
        throw new Error("Configurația LiveKit lipsește. Introdu cheile în setări.");
    }

    const now = Math.floor(Date.now() / 1000);
    
    // JWT Header
    const header = {
        alg: "HS256",
        typ: "JWT"
    };

    // LiveKit specific JWT Payload
    const isModerator = role === UserRole.MODERATOR;
    const payload = {
        iss: apiKey,
        sub: participantName,
        nbf: now - 60, // Valid from 60s ago to handle clock skew
        exp: now + 3600 * 24, // Valid for 24 hours
        video: {
            room: roomName,
            roomJoin: true,
            canPublish: true,
            canSubscribe: true,
            canPublishData: true,
            roomAdmin: isModerator, // Moderator permissions
        },
        name: participantName
    };

    const encodedHeader = base64UrlEncode(JSON.stringify(header));
    const encodedPayload = base64UrlEncode(JSON.stringify(payload));
    
    const signature = await sign(`${encodedHeader}.${encodedPayload}`, apiSecret);
    const token = `${encodedHeader}.${encodedPayload}.${signature}`;

    return { token, serverUrl: apiUrl };
};

export const adminMuteParticipant = async (
    req: AdminMuteRequest, 
    config: AppConfig
): Promise<void> => {
    // To mute someone server-side without a backend proxy, we call LiveKit HTTP API directly.
    // We need a token with valid permissions.
    const { token } = await generateLocalToken(
        req.roomName, 
        'admin-bot', 
        UserRole.MODERATOR, 
        config.livekitUrl, 
        config.apiKey, 
        config.apiSecret
    );

    // Convert WSS URL to HTTPS for API call
    const httpUrl = config.livekitUrl.replace('wss://', 'https://').replace('ws://', 'http://');
    const endpoint = `${httpUrl}/twirp/livekit.RoomService/MutePublishedTrack`;

    const body = {
        room: req.roomName,
        identity: req.identityToMute,
        muted: req.mute
    };

    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        throw new Error(`Admin action failed: ${response.statusText}`);
    }
};
