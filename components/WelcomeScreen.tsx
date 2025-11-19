import React, { useState, useEffect } from 'react';
import { UserRole, AppConfig } from '../types';
import { Video, Shield, Users, ArrowRight, Settings, Check, Link as LinkIcon } from 'lucide-react';

interface WelcomeScreenProps {
  onJoin: (name: string, role: UserRole, config: AppConfig) => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onJoin }) => {
  const [name, setName] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCode, setAdminCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isGuest, setIsGuest] = useState(false);

  // Config state
  const [config, setConfig] = useState<AppConfig>({
      livekitUrl: '',
      apiKey: '',
      apiSecret: ''
  });

  useEffect(() => {
      const params = new URLSearchParams(window.location.search);
      const inviteData = params.get('invite');

      if (inviteData) {
          try {
            // 1. Restore Base64 chars from URL Safe format
            let base64 = inviteData.replace(/-/g, '+').replace(/_/g, '/');
            // Pad with = if needed
            while (base64.length % 4) {
                base64 += '=';
            }

            // 2. Decode
            const jsonString = decodeURIComponent(atob(base64));
            const decodedConfig = JSON.parse(jsonString);
            
            if(decodedConfig.apiKey && decodedConfig.apiSecret && decodedConfig.livekitUrl) {
                setConfig(decodedConfig);
                setIsGuest(true);
                // Clean URL history so the invite code doesn't stay in the address bar
                const cleanUrl = window.location.origin + window.location.pathname;
                window.history.replaceState({}, document.title, cleanUrl);
            }
          } catch (e) {
              console.error("Invalid invite link", e);
              alert("Link-ul de invitație pare invalid. Cere organizatorului un link nou.");
          }
      } else {
          const saved = localStorage.getItem('me_config');
          if (saved) {
              setConfig(JSON.parse(saved));
          } else {
              setShowSettings(true);
          }
      }
  }, []);

  const handleSaveSettings = () => {
      if (config.apiKey && config.apiSecret && config.livekitUrl) {
          localStorage.setItem('me_config', JSON.stringify(config));
          setShowSettings(false);
      } else {
          alert("Te rog completează toate câmpurile LiveKit.");
      }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    
    // Verificare Configurație
    if (!config.apiKey || !config.apiSecret) {
        alert("Aplicația nu este configurată. Dacă ești Organizator, intră în setări. Dacă ești invitat, link-ul a fost invalid.");
        if (!isGuest) setShowSettings(true);
        return;
    }

    setIsLoading(true);

    // Verificare Strictă ROL
    let role = UserRole.PARTICIPANT;
    
    if (isAdmin) {
        // Logica pentru Moderator (Doar cu parola corectă)
        if (adminCode === 'Essens2022') {
            role = UserRole.MODERATOR;
        } else {
            alert('⛔ Cod secret incorect! Nu poți intra ca Moderator.');
            setIsLoading(false);
            return; // STOP
        }
    } else {
        // Logica pentru Participant
        role = UserRole.PARTICIPANT;
    }

    await onJoin(name, role, config);
    setIsLoading(false);
  };

  const isConfigured = config.apiKey && config.apiSecret;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-cyan-900 p-4 relative overflow-hidden">
      
      <div className="absolute top-20 left-20 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute bottom-20 right-20 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl"></div>

      {/* Settings Toggle - Only for host */}
      {!isGuest && (
        <button 
            onClick={() => setShowSettings(!showSettings)}
            className="absolute top-4 right-4 text-slate-400 hover:text-white z-50 p-2 bg-slate-800/50 rounded-full"
            title="Setări Organizator"
        >
            <Settings size={20} />
        </button>
      )}

      <div className="z-10 w-full max-w-md bg-slate-900/80 backdrop-blur-md p-8 rounded-2xl border border-slate-700 shadow-2xl transition-all">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="h-16 w-16 bg-cyan-500 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/20 relative">
              <Video className="text-white h-8 w-8" />
              {isConfigured && !showSettings && (
                  <div className="absolute -top-1 -right-1 bg-green-500 rounded-full p-0.5 border-2 border-slate-900">
                      <Check size={12} className="text-white" />
                  </div>
              )}
            </div>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">MEETING ESSENS</h1>
          <p className="text-cyan-400 text-sm font-medium tracking-widest uppercase mt-1">International</p>
        </div>

        {/* Guest Banner */}
        {isGuest && (
            <div className="mb-6 bg-green-500/10 border border-green-500/30 rounded-lg p-3 flex items-center gap-3">
                <div className="bg-green-500 rounded-full p-1">
                    <LinkIcon size={14} className="text-white" />
                </div>
                <div className="text-left">
                    <p className="text-green-400 text-sm font-bold">Invitație Validă</p>
                    <p className="text-slate-400 text-xs">Te poți conecta la conferință.</p>
                </div>
            </div>
        )}

        {showSettings ? (
             <div className="space-y-4 animate-in fade-in slide-in-from-top-4">
                <div className="bg-slate-800/50 p-4 rounded-lg border border-yellow-600/30">
                    <p className="text-xs text-yellow-500 mb-2">⚠️ Configurare inițială (doar pentru Organizator)</p>
                    <p className="text-xs text-slate-400">Odată salvate, poți genera link-uri de invitație pentru ceilalți.</p>
                </div>
                <div>
                    <label className="block text-slate-400 text-xs font-bold mb-1">LiveKit WebSocket URL</label>
                    <input 
                        type="text" 
                        value={config.livekitUrl}
                        onChange={e => setConfig({...config, livekitUrl: e.target.value})}
                        placeholder="wss://..."
                        className="w-full bg-slate-950 text-white border border-slate-700 rounded px-3 py-2 text-sm"
                    />
                </div>
                <div>
                    <label className="block text-slate-400 text-xs font-bold mb-1">API Key</label>
                    <input 
                        type="text" 
                        value={config.apiKey}
                        onChange={e => setConfig({...config, apiKey: e.target.value})}
                        placeholder="API key"
                        className="w-full bg-slate-950 text-white border border-slate-700 rounded px-3 py-2 text-sm"
                    />
                </div>
                <div>
                    <label className="block text-slate-400 text-xs font-bold mb-1">API Secret</label>
                    <input 
                        type="password" 
                        value={config.apiSecret}
                        onChange={e => setConfig({...config, apiSecret: e.target.value})}
                        placeholder="Secret key"
                        className="w-full bg-slate-950 text-white border border-slate-700 rounded px-3 py-2 text-sm"
                    />
                </div>
                <button 
                    onClick={handleSaveSettings}
                    className="w-full bg-slate-700 hover:bg-slate-600 text-white py-2 rounded font-medium mt-2"
                >
                    Salvează Configurația
                </button>
             </div>
        ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
            <div>
                <label className="block text-slate-400 text-xs uppercase font-bold mb-2 ml-1">Numele tău</label>
                <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Scrie numele aici..."
                className="w-full bg-slate-800 text-white border border-slate-600 rounded-lg py-3 px-4 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all"
                required
                />
            </div>

            {/* Role Toggle */}
            <div className="flex items-center justify-between bg-slate-800/50 p-3 rounded-lg border border-slate-700">
                <div className="flex items-center gap-2 text-slate-300 text-sm">
                    {isAdmin ? <Shield size={16} className="text-cyan-400" /> : <Users size={16} />}
                    <div className="flex flex-col text-left">
                        <span className="font-medium">{isAdmin ? 'Moderator' : 'Participant'}</span>
                        <span className="text-[10px] text-slate-500">{isAdmin ? 'Necesită cod secret' : 'Intrare liberă'}</span>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => setIsAdmin(!isAdmin)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${isAdmin ? 'bg-cyan-600' : 'bg-slate-600'}`}
                >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition duration-200 ease-in-out ${isAdmin ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
            </div>

            {isAdmin && (
                <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                    <label className="block text-slate-400 text-xs uppercase font-bold mb-2 ml-1">Cod Secret (Essens2022)</label>
                    <input
                        type="password"
                        value={adminCode}
                        onChange={(e) => setAdminCode(e.target.value)}
                        placeholder="Introduce codul..."
                        className="w-full bg-slate-800 text-white border border-slate-600 rounded-lg py-3 px-4 focus:outline-none focus:ring-2 focus:ring-red-500 border-red-900/30"
                    />
                </div>
            )}

            <button
                type="submit"
                disabled={!name || isLoading}
                className="w-full bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-3 px-4 rounded-lg transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed mt-6"
            >
                {isLoading ? 'Se conectează...' : (
                    <>Intră în Meeting <ArrowRight size={18} /></>
                )}
            </button>
            </form>
        )}
      </div>
      
      <div className="absolute bottom-4 text-slate-500 text-xs opacity-50 text-center">
        MEETING ESSENS INTERNATIONAL<br/>Secure Client-Side Encryption
      </div>
    </div>
  );
};