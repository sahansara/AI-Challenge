'use client';
// components/voice/WebcamView.tsx
// small webcam preview in bottom-left corner
// shows presence indicator + detected emotion badge
// the hidden <video> element is what face-api reads from

import { useRef, useEffect, useState } from 'react';
import { useFaceDetection, UserEmotion, Presence } from '../hooks/useFaceDetection';

interface Props {
  onPresenceChange?: (p: Presence) => void;
  onEmotionChange?:  (e: UserEmotion, confidence: number) => void;
  isLive?: boolean; // only run detection when call is active
}

const EMOTION_LABEL: Record<UserEmotion, { label: string; color: string; emoji: string }> = {
  neutral:   { label: 'Neutral',   color: '#ffffff40', emoji: '😐' },
  happy:     { label: 'Happy',     color: '#00A651',   emoji: '😊' },
  surprised: { label: 'Surprised', color: '#F5A623',   emoji: '😮' },
  confused:  { label: 'Confused',  color: '#0070B8',   emoji: '🤔' },
  sad:       { label: 'Sad',       color: '#6366f1',   emoji: '😢' },
  angry:     { label: 'Angry',     color: '#ef4444',   emoji: '😠' },
  fearful:   { label: 'Fearful',   color: '#8b5cf6',   emoji: '😨' },
};

export default function WebcamView({ onPresenceChange, onEmotionChange, isLive = false }: Props) {
  const videoRef   = useRef<HTMLVideoElement>(null);
  const streamRef  = useRef<MediaStream | null>(null);
  const [camReady, setCamReady] = useState(false);
  const [expanded, setExpanded] = useState(false);

  // start/stop webcam based on isLive
  useEffect(() => {
    if (isLive) {
      navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240, facingMode: 'user' } })
        .then(stream => {
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play();
            setCamReady(true);
            console.log('📷 webcam started');
          }
        })
        .catch(err => console.warn('webcam denied:', err));
    } else {
      // stop webcam when call ends
      streamRef.current?.getTracks().forEach(t => t.stop());
      streamRef.current = null;
      setCamReady(false);
    }
    return () => { streamRef.current?.getTracks().forEach(t => t.stop()); };
  }, [isLive]);

  const { result, modelsLoaded } = useFaceDetection(
    videoRef as React.RefObject<HTMLVideoElement>,
    {
      onPresenceChange,
      onEmotionChange,
      intervalMs: 2000, // check every 2 seconds
    }
  );

  const emotionCfg = EMOTION_LABEL[result.emotion];
  const isPresent  = result.presence === 'present';

  // don't render the widget until the call is active
  if (!isLive) return null;

  return (
    <div
      className="absolute bottom-24 left-4 z-30 flex flex-col gap-1.5 transition-all duration-300"
      style={{ width: expanded ? 160 : 56 }}
    >
      {/* webcam preview box */}
      <div
        className="relative rounded-xl overflow-hidden cursor-pointer transition-all duration-300"
        style={{
          width:  expanded ? 160 : 56,
          height: expanded ? 120 : 56,
          border: `2px solid ${isPresent ? '#00A651' : 'rgba(255,255,255,0.15)'}`,
          background: 'rgba(6,11,21,0.8)',
          boxShadow: isPresent ? '0 0 12px rgba(0,166,81,0.3)' : 'none',
          transition: 'all 0.3s ease',
        }}
        onClick={() => setExpanded(e => !e)}
        title={expanded ? 'Collapse' : 'Expand webcam'}
      >
        {/* actual video — face-api reads this */}
        <video
          ref={videoRef}
          muted
          playsInline
          className="w-full h-full object-cover"
          style={{ transform: 'scaleX(-1)' }} // mirror for natural feel
        />

        {/* presence ring */}
        <div
          className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
          style={{
            backgroundColor: isPresent ? '#00A651' : '#ef4444',
            boxShadow: `0 0 4px ${isPresent ? '#00A651' : '#ef4444'}`,
            animation: isPresent ? 'live-pulse 1.4s ease-in-out infinite' : 'none',
          }}
        />

        {/* camera icon when collapsed */}
        {!expanded && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="text-lg opacity-60">📷</span>
          </div>
        )}

        {/* head pose indicator */}
        {expanded && result.headPose !== 'still' && (
          <div className="absolute bottom-1 left-1 text-[10px] font-bold px-1.5 py-0.5 rounded"
            style={{ background: 'rgba(0,0,0,0.7)', color: '#F5A623' }}>
            {result.headPose === 'nodding' ? '↕ Nodding' : '↔ Shaking'}
          </div>
        )}
      </div>

      {/* emotion badge — only when expanded and face detected */}
      {expanded && isPresent && modelsLoaded && (
        <div
          className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold"
          style={{
            background: `${emotionCfg.color}18`,
            border:     `1px solid ${emotionCfg.color}40`,
            color:      emotionCfg.color,
          }}
        >
          <span>{emotionCfg.emoji}</span>
          <span>{emotionCfg.label}</span>
          <span className="ml-auto text-[9px] opacity-60">
            {(result.confidence * 100).toFixed(0)}%
          </span>
        </div>
      )}

      {/* loading indicator */}
      {!modelsLoaded && camReady && expanded && (
        <div className="text-[9px] text-white/30 text-center">loading AI...</div>
      )}

      {/* absent warning */}
      {expanded && !isPresent && camReady && (
        <div className="text-[10px] text-center font-medium px-2 py-1 rounded-lg"
          style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: '#f87171' }}>
          No face detected
        </div>
      )}
    </div>
  );
}