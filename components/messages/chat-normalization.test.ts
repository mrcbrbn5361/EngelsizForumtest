import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { normalizeChatMessage, mergeMessagePreservingVoice, resolveAudioUrl } from './chat-normalization';

const message = {
  id: 'message-id', conversation_id: 'conversation-id', sender_id: 'synthetic-user', created_at: '2026-01-01T00:00:00Z',
  content: 'Synthetic example',
};

describe('DM audio normalization (synthetic messages only)', () => {
  beforeEach(()=>vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','https://example.invalid'));
  afterEach(()=>vi.unstubAllEnvs());
  it('does not invent a public object URL from a private storage path', () => {
    expect(resolveAudioUrl('voice_example.webm')).toBe('');
    const voice = normalizeChatMessage({ ...message, content: '🎤 Sesli Mesaj', voice: {audio_url:'voice_example.webm',duration:4} });
    expect(voice.is_voice_message).toBe(true);
    expect(voice.audio_url).toBeNull();
    expect(voice.voice?.audio_url).toBe('');
  });

  it('preserves a valid server-resolved audio URL and duration', () => {
    const url = 'https://example.invalid/storage/v1/object/sign/voice-messages/voice_00000000-0000-4000-8000-000000000003_123.ogg?token=synthetic';
    const voice = normalizeChatMessage({...message,voice:{audio_url:url,duration:7}});
    expect(voice.message_type).toBe('audio');
    expect(voice.audio_url).toBe(url);
    expect(voice.duration).toBe(7);
  });

  it('rejects public and foreign playback URLs and does not retain a previous signed URL after an unavailable refresh', () => {
    const file='voice_00000000-0000-4000-8000-000000000003_123.ogg';
    const publicUrl='https://example.invalid/storage/v1/object/public/voice-messages/'+file;
    const signed='https://example.invalid/storage/v1/object/sign/voice-messages/'+file+'?token=synthetic';
    expect(resolveAudioUrl(publicUrl)).toBe('');
    expect(resolveAudioUrl(signed.replace('example.invalid','other.invalid'))).toBe('');
    const previous=normalizeChatMessage({...message,voice:{audio_url:signed,duration:7}});
    const unavailable=normalizeChatMessage({...message,voice:{audio_url:null,duration:7}});
    expect(mergeMessagePreservingVoice(previous,unavailable).audio_url).toBeNull();
    expect(mergeMessagePreservingVoice(previous,unavailable).voice?.audio_url).toBe('');
  });

  it('does not treat a non-voice attachment URL as a recording', () => {
    const attachment = normalizeChatMessage({...message,message_type:'image',media_url:'https://example.invalid/image.png'});
    expect(attachment.is_voice_message).toBe(false);
    expect(attachment.message_type).toBe('image');
  });

  it('does not retain revoked temporary blob audio when the authoritative row has no playable URL', () => {
    const optimistic = normalizeChatMessage({...message,message_type:'audio',audio_url:'blob:temporary'});
    const confirmed = normalizeChatMessage({...message,content:'🎤 Sesli Mesaj'});
    const merged = mergeMessagePreservingVoice(optimistic,confirmed);
    expect(merged.audio_url).toBeNull();
    expect(merged.media_url).toBeNull();
  });
});
