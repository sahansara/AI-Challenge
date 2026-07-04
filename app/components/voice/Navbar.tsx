'use client';
import Image from 'next/image';
import { AppLanguage, LANGUAGES } from './types';

interface Props {
  sidebarOpen:      boolean;
  onToggleSidebar:  () => void;
  turnCount:        number;
  language:         AppLanguage;
  onLanguageChange: (lang: AppLanguage) => void;
}

export default function Navbar({ sidebarOpen, onToggleSidebar, turnCount, language, onLanguageChange }: Props) {
  return (
    <header className="h-16 shrink-0 flex items-center justify-between px-5 w-full relative z-10"
      style={{
        background: 'rgba(6,11,21,0.95)',
        borderBottom: '1px solid rgba(255,255,255,0.07)',
        backdropFilter: 'blur(16px)',
      }}>

      {/* left — sidebar toggle + logo + title */}
      <div className="flex items-center gap-15">
        <button onClick={onToggleSidebar}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-white/40 hover:text-white hover:bg-white/08 transition shrink-0">
          {sidebarOpen ? '✕' : '☰'}
        </button>

        <Image src="/logo.png" alt="SLT Mobitel" width={80} height={80} className="object-contain" priority />

        {/* accent bar + title */}
        <div className="hidden sm:flex items-center gap-8 ml-1">
          {/* SLT brand accent — 3-color vertical bar */}
          <div className="flex flex-col gap-[3px]">
            <span className="w-[4px] h-3 rounded-full" style={{ background: '#0070B8' }} />
            <span className="w-[4px] h-3 rounded-full" style={{ background: '#00A651' }} />
            <span className="w-[4px] h-3 rounded-full" style={{ background: '#F5A623' }} />
          </div>
          <span className="text-white/85 text-[15px] font-semibold tracking-[0.12em] uppercase gap-2">
            Voice AI Agent
          </span>
        </div>
      </div>

      {/* right — language pills + live badge */}
      <div className="flex items-center gap-2">

        {/* turn counter — subtle */}
        {turnCount > 0 && (
          <span className="hidden sm:block text-[11px] text-white/30 font-medium px-2 py-0.5 rounded-full"
            style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
            {turnCount} turns
          </span>
        )}

        
        

        {/* live indicator */}
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full"
          style={{
            background: 'linear-gradient(135deg, rgba(0,112,184,0.18) 0%, rgba(0,166,81,0.18) 100%)',
            border: '1px solid rgba(0,166,81,0.35)',
          }}>
          <span className="w-1.5 h-1.5 rounded-full bg-[#00A651] animate-pulse" />
          <span className="text-[11px] font-bold text-white/90 tracking-wide">
            {LANGUAGES[language].flag} Live
          </span>
        </div>

      </div>

      {/* bottom accent line — SLT 3-color gradient */}
      <div className="absolute bottom-0 left-0 right-0 h-[2px]"
        style={{ background: 'linear-gradient(90deg, #0070B8 0%, #00A651 50%, #F5A623 100%)' }} />
    </header>
  );
}