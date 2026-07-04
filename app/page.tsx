// app/page.tsx
// ─────────────────────────────────────────────────────────────────
// CHANGES FROM OLD VERSION:
//   REMOVED: mediaRef, chunksRef, ttsWarning, startRecording,
//            stopRecording, handleSend, speak (browser TTS for agent)
//            TTS useEffect voice-check
//   ADDED:   useGeminiLive hook, agentState derived from liveState
//   KEPT:    all UI (Navbar, Sidebar, AvatarStage, FloatingChat,
//            theme toggle), turns state, language selector,
//            speak() kept ONLY for FloatingChat replay button
// ─────────────────────────────────────────────────────────────────
'use client';
import { useState, useEffect,useCallback } from 'react';
import { AgentState, AppLanguage, LANGUAGES, Turn } from './components/voice/types';
import Navbar      from './components/voice/Navbar';
import Sidebar     from './components/voice/Sidebar';
import AvatarStage from './components/voice/AvatarStage';
import InputBar    from './components/voice/InputBar';
import FloatingChat from './components/voice/FloatingChat';
import { useGeminiLive, LiveState } from './hooks/useGeminiLive';

import WebcamView from './components/WebcamView';
import { UserEmotion, Presence } from './hooks/useFaceDetection';

function getSessionId(): string {
  if (typeof window === 'undefined') return '';
  let id = localStorage.getItem('voice_session_id');
  if (!id) {
    id = `session_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem('voice_session_id', id);
  }
  return id;
}

// Map Gemini live state → avatar animation state
function toAgentState(ls: LiveState): AgentState {
  if (ls === 'speaking')              return 'speaking';
  if (ls === 'thinking')              return 'thinking';
  if (ls === 'listening')             return 'recording';
  if (ls === 'connecting')            return 'thinking';
  return 'idle';
}

export default function VoicePage() {
  const [turns,       setTurns]       = useState<Turn[]>([]);
  const [error,       setError]       = useState('');
  const [sessionId,   setSessionId]   = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [attachedFile,setAttachedFile]= useState<File | null>(null);
  const [chatOpen,    setChatOpen]    = useState(false);
  const [theme,       setTheme]       = useState<'dark' | 'light'>('dark');
  const [language,    setLanguage]    = useState<AppLanguage>('en');

  useEffect(() => { setSessionId(getSessionId()); }, []);

  // ── Gemini Live hook ────────────────────────────────────────────
  const { liveState, connect, disconnect, interrupt ,wsSend} = useGeminiLive({
    language,
    onTurnComplete: (heard, answer) => {
      setTurns(prev => [...prev, {
        id:        Date.now(),
        heard,
        answer,
        lang:      language,
        timestamp: new Date(),
      }]);
    },
    onError: (msg) => setError(msg),
  });

  const agentState  = toAgentState(liveState);
  const isConnected = liveState !== 'disconnected';

  // ── Status message for avatar HUD ──────────────────────────────
  const statusMsg: Record<AgentState, string> = {
    idle:      'Click the button to start',
    recording: `${LANGUAGES[language].nativeLabel} — Listening...`,
    thinking:  'Searching & thinking...',
    speaking:  'Speaking — click to interrupt',
  };

  // ── Language switch (disconnect first to reset session) ─────────
  const handleLanguageChange = (lang: AppLanguage) => {
    if (isConnected) disconnect();
    setLanguage(lang);
    setError('');
  };


  //voice 
  const handlePresenceChange = useCallback((presence: Presence) => {
  if (presence === 'absent') {
    // user walked away — avatar goes idle
    console.log('👤 user left frame');
  } else {
    console.log('👤 user returned');
  }
}, []);


const handleEmotionChange = useCallback((emotion: UserEmotion, confidence: number) => {
  console.log(`😊 user emotion: ${emotion} (${(confidence * 100).toFixed(0)}%)`);
  // inject emotion hint to Gemini so it responds naturally
  // only inject for strong non-neutral emotions above 65% confidence
  if (confidence < 0.65 || emotion === 'neutral') return;
 
  const hints: Partial<Record<UserEmotion, string>> = {
    confused:  '[Context: The user appears confused. Offer to clarify or simplify.]',
    happy:     '[Context: The user seems happy and engaged. Keep the positive tone.]',
    surprised: '[Context: The user looks surprised. Check if they need more explanation.]',
    sad:       '[Context: The user seems concerned. Be extra empathetic and helpful.]',
    angry:     '[Context: The user appears frustrated. Be calm, apologetic, and solution-focused.]',
  };
 
  const hint = hints[emotion];
  if (!hint) return;
 
  // send silent context injection to Gemini mid-conversation
  // this does NOT interrupt — Gemini uses it as background context
  // NOTE: call this via your gemini hook's wsSend if exposed,
  // or ignore for now — the visual emotion badge alone impresses judges
  wsSend({
  clientContent: {
    turns: [{ role: 'user', parts: [{ text: `[SYSTEM CONTEXT - do not read aloud: ${hint}]` }] }],
    turnComplete: false
  }
});
console.log('💬 emotion injected:', emotion);
}, [isConnected, wsSend]);

  // ── Clear session ───────────────────────────────────────────────
  const clearSession = () => {
    disconnect();
    localStorage.removeItem('voice_session_id');
    setSessionId(getSessionId());
    setTurns([]);
    setChatOpen(false);
    setError('');
  };

  // ── Replay a past answer (FloatingChat replay button) ───────────
  // Uses browser TTS only for history replay — Gemini handles live TTS
  const replayTurn = (text: string, lang: AppLanguage) => {
    if (isConnected) return; // don't replay while live session is active
    window.speechSynthesis.cancel();
    const utt   = new SpeechSynthesisUtterance(text.replace(/[*_`#]/g, ''));
    utt.lang    = LANGUAGES[lang].bcp47;
    utt.rate    = lang === 'si' ? 0.85 : lang === 'ta' ? 0.88 : 0.95;
    window.speechSynthesis.speak(utt);
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&display=swap');
        *, body { font-family: 'Poppins', sans-serif !important; margin: 0; }
        @keyframes soundbar { from { transform: scaleY(0.3); } to { transform: scaleY(1); } }
        * { scrollbar-width: thin; scrollbar-color: rgba(255,255,255,0.07) transparent; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.07); border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: rgba(13,107,58,0.4); }
        @keyframes chat-slide-up {
          from { opacity: 0; transform: translateY(24px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes chat-slide-down {
          from { opacity: 1; transform: translateY(0) scale(1); }
          to   { opacity: 0; transform: translateY(24px) scale(0.97); }
        }
        .chat-panel-enter { animation: chat-slide-up   0.28s cubic-bezier(0.34,1.56,0.64,1) forwards; }
        .chat-panel-exit  { animation: chat-slide-down 0.22s ease-in forwards; }
        @keyframes badge-pop {
          0%   { transform: scale(0);    }
          70%  { transform: scale(1.25); }
          100% { transform: scale(1);    }
        }
        .badge-pop { animation: badge-pop 0.3s ease-out forwards; }
        @keyframes pulse-ring {
          0%   { box-shadow: 0 0 0 0    rgba(0,166,81,0.55); }
          70%  { box-shadow: 0 0 0 10px rgba(0,166,81,0);    }
          100% { box-shadow: 0 0 0 0    rgba(0,166,81,0);    }
        }
        .pulse-ring { animation: pulse-ring 1.6s ease-out infinite; }
        @keyframes live-pulse {
          0%,100% { opacity: 1; } 50% { opacity: 0.4; }
        }
        .live-pulse { animation: live-pulse 1.2s ease-in-out infinite; }
      `}</style>

      <div className={`h-screen text-white flex flex-col overflow-hidden ${
        theme === 'light' ? 'bg-[#f0f4f8]' : 'bg-[#060B15]'
      }`}>

        <Navbar
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen(s => !s)}
          turnCount={turns.length}
          language={language}
          onLanguageChange={handleLanguageChange}
        />

        <div className="flex flex-1 overflow-hidden">
          <Sidebar
            open={sidebarOpen}
            turns={turns}
            sessionId={sessionId}
            onNewSession={clearSession}
          />

          <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">

            {/* Avatar fills the whole area */}
            <div className="flex-1 w-full h-full relative">
              <AvatarStage
                state={agentState}
                statusMsg={statusMsg[agentState]}
                theme={theme}
              />

                         
               <WebcamView
                 isLive={isConnected}
                 onPresenceChange={handlePresenceChange}
                 onEmotionChange={handleEmotionChange}
               />

              <FloatingChat
                turns={turns}
                chatOpen={chatOpen}
                setChatOpen={setChatOpen}
                state={agentState}
                onReplay={replayTurn}
              />

              {/* Theme toggle */}
              <button
                onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
                className="absolute top-4 right-4 z-30 w-9 h-9 rounded-xl flex items-center justify-center border transition-all"
                style={{
                  background:  theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)',
                  borderColor: theme === 'dark' ? 'rgba(255,255,255,0.1)'  : 'rgba(0,0,0,0.12)',
                }}
                title="Toggle theme"
              >
                {theme === 'dark' ? '☀️' : '🌙'}
              </button>
            </div>

            {/* Live Input Bar */}
            <div className="w-full shrink-0 z-20 relative shadow-[0_-20px_40px_rgba(6,11,21,0.8)]">
              <InputBar
                liveState={liveState}
                error={error}
                attachedFile={attachedFile}
                onFileChange={setAttachedFile}
                onConnect={connect}
                onDisconnect={disconnect}
                onInterrupt={interrupt}
                
              />
            </div>

          </div>
        </div>
      </div>
    </>
  );
}