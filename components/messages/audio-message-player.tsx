'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, AlertCircle, RefreshCw } from 'lucide-react';
import { useUiText } from '@/hooks/use-ui-text';

interface AudioMessagePlayerProps {
  audioUrl: string;
  duration?: number;
  isMe?: boolean;
  onRetry?: () => void;
}

export function AudioMessagePlayer({ audioUrl, duration = 0, isMe = false, onRetry }: AudioMessagePlayerProps) {
  const t = useUiText();
  const [isPlaying,setIsPlaying] = useState(false);
  const [currentTime,setCurrentTime] = useState(0);
  const [totalDuration,setTotalDuration] = useState(duration);
  const [playbackRate,setPlaybackRate] = useState<1 | 1.5 | 2>(1);
  const [hasError,setHasError] = useState(false);
  const [attempt,setAttempt] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    setIsPlaying(false); setCurrentTime(0); setTotalDuration(duration);
    setHasError(!audioUrl || !/^(https?:\/\/|blob:|data:audio\/)/.test(audioUrl));
  }, [audioUrl, duration, attempt]);

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || hasError) return;
    if (audio.paused) {
      try { audio.playbackRate = playbackRate; await audio.play(); }
      catch { setHasError(true); }
    } else audio.pause();
  }, [hasError,playbackRate]);

  const time = (value: number) => {
    const seconds = Math.floor(Number.isFinite(value) ? Math.max(0,value) : 0);
    return `${String(Math.floor(seconds / 60)).padStart(2,'0')}:${String(seconds % 60).padStart(2,'0')}`;
  };
  return <div className={`msp-audio ${isMe ? 'msp-audio-own' : ''}`} role="group" aria-label={t('Sesli mesaj oynatıcı','Voice message player')}>
    {hasError ? <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
      <AlertCircle size={18} aria-hidden="true"/>
      <span>{t('Ses dosyası oynatılamadı.','Could not play the recording.')}</span>
      <button type="button" className="msp-secondary" onClick={() => {onRetry?.();setAttempt(v=>v+1);}}><RefreshCw size={15} aria-hidden="true"/>{t('Tekrar dene','Retry')}</button>
    </div> : <>
      <audio ref={audioRef} key={`${audioUrl}-${attempt}`} src={audioUrl} preload="metadata"
        onLoadedMetadata={event=>{const d=event.currentTarget.duration;if(Number.isFinite(d))setTotalDuration(d);}}
        onTimeUpdate={event=>setCurrentTime(event.currentTarget.currentTime)}
        onPlay={()=>setIsPlaying(true)} onPause={()=>setIsPlaying(false)}
        onEnded={()=>setIsPlaying(false)} onError={()=>{setHasError(true);setIsPlaying(false);}}/>
      <button type="button" className="msp-icon-button" onClick={()=>void togglePlay()}
        aria-label={isPlaying ? t('Sesli mesajı duraklat','Pause voice message') : t('Sesli mesajı oynat','Play voice message')}>
        {isPlaying?<Pause size={18} aria-hidden="true"/>:<Play size={18} aria-hidden="true"/>}
      </button>
      <div className="msp-audio-track">
        <input type="range" min={0} max={totalDuration||1} step={0.1}
          value={Math.min(currentTime,totalDuration||1)} aria-label={t('Sesli mesaj ilerleme çubuğu','Voice message position')}
          aria-valuetext={`${time(currentTime)} / ${time(totalDuration)}`}
          onChange={event=>{const v=Number(event.target.value);if(audioRef.current)audioRef.current.currentTime=v;setCurrentTime(v);}}/>
        <small>{time(currentTime)} / {time(totalDuration)}</small>
      </div>
      <button type="button" className="msp-icon-button" aria-label={t(`Oynatma hızı: ${playbackRate} katı`,`Playback speed: ${playbackRate} times`)}
        onClick={()=>{const next=playbackRate===1?1.5:playbackRate===1.5?2:1;setPlaybackRate(next);if(audioRef.current)audioRef.current.playbackRate=next;}}>
        {playbackRate}×
      </button>
    </>}
  </div>;
}
