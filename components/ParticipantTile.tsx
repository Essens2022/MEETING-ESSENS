import React, { useState, useEffect } from 'react';
import { Participant, Track, ParticipantEvent, TrackPublication, LocalParticipant } from 'livekit-client';
import { VideoTrack, AudioTrack } from '@livekit/components-react';
import { MicOff, User } from 'lucide-react';
import { UserRole, AppConfig } from '../types';
import { adminMuteParticipant } from '../services/api';

interface ParticipantTileProps {
  participant: Participant;
  localRole: UserRole;
  roomName: string;
  config: AppConfig;
}

export const ParticipantTile: React.FC<ParticipantTileProps> = ({ participant, localRole, roomName, config }) => {
  // Manual state management to replace useParticipant hook
  const [videoPub, setVideoPub] = useState<TrackPublication | undefined>(
    participant.getTrackPublication(Track.Source.Camera)
  );
  const [audioPub, setAudioPub] = useState<TrackPublication | undefined>(
    participant.getTrackPublication(Track.Source.Microphone)
  );
  const [isSpeaking, setIsSpeaking] = useState(participant.isSpeaking);

  const isLocal = participant instanceof LocalParticipant;

  useEffect(() => {
    const updateState = () => {
      setVideoPub(participant.getTrackPublication(Track.Source.Camera));
      setAudioPub(participant.getTrackPublication(Track.Source.Microphone));
      setIsSpeaking(participant.isSpeaking);
    };

    const onTrackMuted = (pub: TrackPublication) => {
        if(pub.source === Track.Source.Camera || pub.source === Track.Source.Microphone) updateState();
    };
    const onTrackUnmuted = (pub: TrackPublication) => {
        if(pub.source === Track.Source.Camera || pub.source === Track.Source.Microphone) updateState();
    };

    // Subscribe to events
    participant
      .on(ParticipantEvent.TrackPublished, updateState)
      .on(ParticipantEvent.TrackUnpublished, updateState)
      .on(ParticipantEvent.TrackSubscribed, updateState)
      .on(ParticipantEvent.TrackUnsubscribed, updateState)
      .on(ParticipantEvent.TrackMuted, onTrackMuted)
      .on(ParticipantEvent.TrackUnmuted, onTrackUnmuted)
      .on(ParticipantEvent.IsSpeakingChanged, updateState);

    return () => {
      participant
        .off(ParticipantEvent.TrackPublished, updateState)
        .off(ParticipantEvent.TrackUnpublished, updateState)
        .off(ParticipantEvent.TrackSubscribed, updateState)
        .off(ParticipantEvent.TrackUnsubscribed, updateState)
        .off(ParticipantEvent.TrackMuted, onTrackMuted)
        .off(ParticipantEvent.TrackUnmuted, onTrackUnmuted)
        .off(ParticipantEvent.IsSpeakingChanged, updateState);
    };
  }, [participant]);

  const isMicEnabled = audioPub && !audioPub.isMuted;
  const isCamEnabled = videoPub && !videoPub.isMuted;

  const handleAdminMute = async () => {
    if (confirm(`Sigur vrei să oprești microfonul pentru ${participant.name || participant.identity}?`)) {
        try {
             await adminMuteParticipant({
                 roomName,
                 identityToMute: participant.identity,
                 mute: true
             }, config);
             alert('Comandă trimisă (Simulare).');
        } catch (e) {
            console.error(e);
        }
    }
  };

  return (
    <div className="relative bg-slate-800 rounded-xl overflow-hidden aspect-video shadow-lg border border-slate-700/50 group">
      {/* Video Track */}
      {isCamEnabled ? (
        <VideoTrack 
          trackRef={{
            participant,
            source: Track.Source.Camera,
            publication: videoPub
          }} 
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-slate-700">
          <div className="h-20 w-20 rounded-full bg-slate-600 flex items-center justify-center">
             <User size={40} className="text-slate-400" />
          </div>
        </div>
      )}
      
      {/* Audio Track (Invisible, for hearing audio) */}
      {audioPub && (
         <AudioTrack 
            trackRef={{
                participant,
                source: Track.Source.Microphone,
                publication: audioPub
            }}
         />
      )}

      {/* Overlays */}
      <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur px-2 py-1 rounded-md text-white text-sm font-medium flex items-center gap-2">
         {/* Mic Status Icon */}
         {isMicEnabled ? (
             <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
         ) : (
             <MicOff size={12} className="text-red-400" />
         )}
         
         <span className="truncate max-w-[120px]">
            {participant.name || participant.identity} {isLocal && '(Eu)'}
         </span>
      </div>

      {/* Speaking Indicator Border */}
      <div className={`absolute inset-0 border-2 pointer-events-none rounded-xl transition-colors duration-200 ${
          isSpeaking ? 'border-cyan-500' : 'border-transparent'
      }`} />

      {/* Admin Controls (Hover) */}
      {localRole === UserRole.MODERATOR && !isLocal && (
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button 
                onClick={handleAdminMute}
                className="bg-red-600/90 hover:bg-red-700 text-white p-1.5 rounded shadow-lg text-xs flex items-center gap-1"
                title="Force Mute"
            >
                <MicOff size={14} />
                <span>Mute</span>
            </button>
        </div>
      )}
    </div>
  );
};