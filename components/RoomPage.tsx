import React, { useState } from 'react';
import { LiveKitRoom, useParticipants, RoomAudioRenderer, useRoomContext } from '@livekit/components-react';
import { ParticipantTile } from './ParticipantTile';
import { Chat } from './Chat';
import { MeetingCredentials, UserRole, AppConfig } from '../types';
import { 
    Mic, MicOff, Video, VideoOff, Phone, 
    MessageSquare, Share2, Grid, Link as LinkIcon, Check
} from 'lucide-react';

interface RoomPageProps {
  credentials: MeetingCredentials;
  config: AppConfig;
  onLeave: () => void;
}

// Inner component to access RoomContext
const RoomContent: React.FC<{ 
    localRole: UserRole, 
    roomName: string, 
    onLeave: () => void,
    config: AppConfig 
}> = ({ localRole, roomName, onLeave, config }) => {
    const room = useRoomContext();
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [linkCopied, setLinkCopied] = useState(false);

    // Get all participants for the list
    const participants = useParticipants();

    // Local media states
    const [micEnabled, setMicEnabled] = useState(true);
    const [camEnabled, setCamEnabled] = useState(true);
    const [screenShareEnabled, setScreenShareEnabled] = useState(false);

    const toggleMic = async () => {
        if (room.localParticipant) {
            const newState = !micEnabled;
            await room.localParticipant.setMicrophoneEnabled(newState);
            setMicEnabled(newState);
        }
    };

    const toggleCam = async () => {
        if (room.localParticipant) {
            const newState = !camEnabled;
            await room.localParticipant.setCameraEnabled(newState);
            setCamEnabled(newState);
        }
    };

    const toggleScreenShare = async () => {
        if (room.localParticipant) {
            try {
                const newState = !screenShareEnabled;
                await room.localParticipant.setScreenShareEnabled(newState);
                setScreenShareEnabled(newState);
            } catch (e) {
                // Silently ignore permission denied
                if (e instanceof Error && (e.name === 'NotAllowedError' || e.message.includes('Permission denied'))) {
                    return;
                }
                console.error("Error sharing screen", e);
                alert("Nu am putut partaja ecranul. Verifică permisiunile browserului.");
            }
        }
    };

    const handleCopyInvite = () => {
        try {
            // 1. Create JSON string
            const configData = JSON.stringify({
                apiKey: config.apiKey,
                apiSecret: config.apiSecret,
                livekitUrl: config.livekitUrl
            });

            // 2. Safe encoding for URL (Base64 URL Safe)
            // We use encodeURIComponent to handle special chars, then btoa
            const base64 = btoa(encodeURIComponent(configData));
            // Replace characters that break URLs
            const urlSafeBase64 = base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
            
            // FIX: Use URL object to reliably construct the current location
            // This avoids issues where manual concatenation creates invalid URLs like https://hosthttps://host
            const currentUrl = new URL(window.location.href);
            
            // Set the invite parameter
            currentUrl.searchParams.set('invite', urlSafeBase64);
            
            const magicLink = currentUrl.toString();
            
            navigator.clipboard.writeText(magicLink).then(() => {
                setLinkCopied(true);
                setTimeout(() => setLinkCopied(false), 3000);
            }).catch(err => {
                console.error("Clipboard failed", err);
                // Fallback
                prompt("Copiază acest link manual:", magicLink);
            });
        } catch (e) {
            console.error("Error generating link", e);
            alert("Eroare la generarea link-ului.");
        }
    };

    return (
        <div className="h-screen flex flex-col bg-slate-900 text-white overflow-hidden">
            {/* Header / Toolbar Top */}
            <div className="h-14 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-4 z-20">
                <div className="flex items-center gap-2">
                   <span className="font-bold text-lg tracking-tight hidden sm:inline">MEETING <span className="text-cyan-500">ESSENS</span></span>
                </div>

                <div className="flex items-center gap-2">
                     <button 
                        onClick={handleCopyInvite}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded text-sm font-medium transition-all ${
                            linkCopied ? 'bg-green-600 text-white' : 'bg-cyan-600 hover:bg-cyan-700 text-white'
                        }`}
                        title="Copiază link-ul magic pentru invitați"
                     >
                        {linkCopied ? <Check size={14} /> : <LinkIcon size={14} />}
                        <span className="hidden sm:inline">{linkCopied ? 'Link Copiat!' : 'Copy Invite Link'}</span>
                        <span className="sm:hidden">{linkCopied ? 'Copiat!' : 'Invite'}</span>
                     </button>
                     <div className="bg-slate-800 p-1.5 rounded text-slate-300 text-sm flex items-center gap-1">
                        <Grid size={16} />
                        <span>{participants.length}</span>
                     </div>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 flex relative overflow-hidden">
                {/* Video Grid */}
                <div className={`flex-1 p-4 overflow-y-auto transition-all duration-300 ${isChatOpen ? 'mr-80 md:mr-0' : ''}`}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 justify-center">
                        {participants.map((p) => (
                            <ParticipantTile 
                                key={p.identity} 
                                participant={p} 
                                localRole={localRole}
                                roomName={roomName}
                                config={config}
                            />
                        ))}
                    </div>
                </div>

                {/* Chat Sidebar */}
                <Chat isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
            </div>

            {/* Control Bar Bottom */}
            <div className="h-20 bg-slate-900 border-t border-slate-800 flex items-center justify-center gap-4 z-50">
                <button 
                    onClick={toggleMic}
                    className={`p-4 rounded-full transition-all ${micEnabled ? 'bg-slate-700 hover:bg-slate-600 text-white' : 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/20'}`}
                    title={micEnabled ? "Mute Mic" : "Unmute Mic"}
                >
                    {micEnabled ? <Mic size={24} /> : <MicOff size={24} />}
                </button>

                <button 
                    onClick={toggleCam}
                    className={`p-4 rounded-full transition-all ${camEnabled ? 'bg-slate-700 hover:bg-slate-600 text-white' : 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/20'}`}
                    title={camEnabled ? "Stop Camera" : "Start Camera"}
                >
                    {camEnabled ? <Video size={24} /> : <VideoOff size={24} />}
                </button>

                {localRole === UserRole.MODERATOR && (
                    <button 
                        onClick={toggleScreenShare}
                        className={`p-4 rounded-full transition-all ${screenShareEnabled ? 'bg-green-600 text-white' : 'bg-slate-700 hover:bg-slate-600 text-white'}`}
                        title="Share Screen"
                    >
                        <Share2 size={24} />
                    </button>
                )}

                <button 
                    onClick={() => setIsChatOpen(!isChatOpen)}
                    className={`p-4 rounded-full transition-all relative ${isChatOpen ? 'bg-cyan-600 text-white' : 'bg-slate-700 hover:bg-slate-600 text-white'}`}
                    title="Chat"
                >
                    <MessageSquare size={24} />
                </button>

                <div className="w-px h-10 bg-slate-700 mx-2"></div>

                <button 
                    onClick={() => { room.disconnect(); onLeave(); }}
                    className="p-4 rounded-full bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-900/20"
                    title="Leave Meeting"
                >
                    <Phone size={24} className="rotate-[135deg]" />
                </button>
            </div>
        </div>
    );
};

export const RoomPage: React.FC<RoomPageProps> = ({ credentials, config, onLeave }) => {
  return (
    <LiveKitRoom
      video={true}
      audio={true}
      token={credentials.token}
      serverUrl={credentials.serverUrl}
      connect={true}
      onDisconnected={onLeave}
      onError={(err) => {
          if (err.message && (err.message.includes('Permission denied') || err.message.includes('device'))) {
              return; 
          }
          console.error("LiveKit Error:", err);
          alert(`Eroare conexiune: ${err.message}`);
          onLeave();
      }}
      data-lk-theme="default"
    >
        <RoomContent 
            localRole={credentials.role} 
            roomName={credentials.roomName} 
            onLeave={onLeave}
            config={config}
        />
        <RoomAudioRenderer />
    </LiveKitRoom>
  );
};