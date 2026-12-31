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
  const safeDuration=Number.isFinite(duration)&&duration>=0?duration:0;
  const [totalDuration,setTotalDuration] = useState(safeDuration);
  const [playbackRate,setPlaybackRate] = useState<1 | 1.5 | 2>(1);
  const [hasError,setHasError] = useState(false);
  const [attempt,setAttempt] = useState(0);
  const [playableUrl,setPlayableUrl]=useState(audioUrl.startsWith('data:')?'':audioUrl);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    setIsPlaying(false);setCurrentTime(0);setTotalDuration(safeDuration);
    let generated:string|null=null;
    try{
      if(audioUrl.startsWith('data:')){
        // Existing inline recordings may predate the site's media CSP. Convert
        // only bounded audio data to a local blob, not a remote/public URL.
        const match=/^data:(audio\/[a-z0-9.+-]+)(?:;[a-z0-9._-]+=[a-z0-9.,+_-]+)*;base64,([a-z0-9+/=]+)$/i.exec(audioUrl);
        if(!match||match[2].length>14_000_000)throw Error('Invalid audio data');
        const decoded=atob(match[2]);const bytes=Uint8Array.from(decoded,c=>c.charCodeAt(0));
        generated=URL.createObjectURL(new Blob([bytes],{type:match[1]}));setPlayableUrl(generated);setHasError(false);
      }else{
        const valid=/^(https?:\/\/|blob:)/.test(audioUrl);
        setPlayableUrl(valid?audioUrl:'');setHasError(!valid);
      }
    }catch{setPlayableUrl('');setHasError(true)}
    return()=>{if(generated)URL.revokeObjectURL(generated)};
  }, [audioUrl, safeDuration, attempt]);

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || hasError) return;
    if (audio.paused) {
      try { document.querySelectorAll<HTMLAudioElement>('.msp-audio audio').forEach(other=>{if(other!==audio)other.pause()});audio.playbackRate = playbackRate; await audio.play(); }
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
      <audio ref={audioRef} key={`${playableUrl}-${attempt}`} src={playableUrl||undefined} preload="none"
        onLoadedMetadata={event=>{const d=event.currentTarget.duration;if(Number.isFinite(d))setTotalDuration(d);}}
        onTimeUpdate={event=>setCurrentTime(event.currentTarget.currentTime)}
        onPlay={()=>setIsPlaying(true)} onPause={()=>setIsPlaying(false)}
        onEnded={()=>setIsPlaying(false)} onError={()=>{setHasError(true);setIsPlaying(false);}}/>
      <button type="button" className="msp-icon-button" disabled={!playableUrl} onClick={()=>void togglePlay()}
        aria-label={isPlaying ? t('Sesli mesajı duraklat','Pause voice message') : t('Sesli mesajı oynat','Play voice message')}>
        {isPlaying?<Pause size={18} aria-hidden="true"/>:<Play size={18} aria-hidden="true"/>}
      </button>
      <div className="msp-audio-track">
        <input type="range" min={0} max={totalDuration||1} step={0.1}
          disabled={!totalDuration} value={Math.min(currentTime,totalDuration||1)} aria-label={t('Sesli mesaj ilerleme çubuğu','Voice message position')}
          aria-valuetext={`${time(currentTime)} / ${time(totalDuration)}`}
          onChange={event=>{const v=Number(event.target.value);if(audioRef.current&&Number.isFinite(v)&&v>=0){try{audioRef.current.currentTime=v;setCurrentTime(v)}catch{/* metadata not available yet */}}}}/>
        <small>{time(currentTime)} / {time(totalDuration)}</small>
      </div>
      <button type="button" className="msp-icon-button" aria-label={t(`Oynatma hızı: ${playbackRate} katı`,`Playback speed: ${playbackRate} times`)}
        onClick={()=>{const next=playbackRate===1?1.5:playbackRate===1.5?2:1;setPlaybackRate(next);if(audioRef.current)audioRef.current.playbackRate=next;}}>
        {playbackRate}×
      </button>
    </>}
  </div>;
}
