import type { Message } from '@/types/database';
import { isSignedVoiceUrl } from '@/lib/dm-voice-url';

/**
 * Resolves a storage path or URL into a fully-qualified browser playable audio URL.
 */
export function resolveAudioUrl(storagePathOrUrl?: string | null): string {
  if (!storagePathOrUrl || typeof storagePathOrUrl !== 'string') return '';
  const trimmed = storagePathOrUrl.trim();
  if (trimmed.startsWith('blob:')) return trimmed;
  if (/^data:audio\/[a-z0-9.+-]+(?:;[a-z0-9._-]+=[a-z0-9.,+_-]+)*;base64,[a-z0-9+/=]+$/i.test(trimmed) && trimmed.length <= 14_000_000) return trimmed;
  if (isSignedVoiceUrl(trimmed, process.env.NEXT_PUBLIC_SUPABASE_URL)) return trimmed;

  // Storage object paths must be resolved and authorized by the server.
  // Never construct an unauthenticated public URL for a private message.
  return '';
}

/**
 * Normalizes message object to guarantee voice metadata presence and correct structure.
 */
export function normalizeChatMessage(rawMsg: any): Message {
  const vm = rawMsg.voice || null;
  let audioUrl = '';
  if (vm) {
    audioUrl = resolveAudioUrl(vm.audio_url);
  } else if (rawMsg.audio_url || (['audio','voice'].includes(rawMsg.message_type) && rawMsg.media_url)) {
    audioUrl = resolveAudioUrl(rawMsg.audio_url || rawMsg.media_url);
  }

  const isVoice = Boolean(
    vm ||
    rawMsg.is_voice_message ||
    rawMsg.message_type === 'audio' ||
    rawMsg.message_type === 'voice' ||
    audioUrl ||
    rawMsg.content === '🎤 Sesli Mesaj' ||
    rawMsg.content === 'Sesli Mesaj'
  );

  const duration = vm?.duration || rawMsg.duration || (isVoice ? 1 : 0);

  return {
    ...rawMsg,
    message_type: isVoice ? 'audio' : (rawMsg.message_type || 'text'),
    audio_url: audioUrl || null,
    media_url: isVoice ? (audioUrl || null) : rawMsg.media_url || null,
    duration,
    is_voice_message: isVoice,
    voice: vm ? {
      ...vm,
      audio_url: audioUrl || '',
    } : (isVoice && audioUrl ? {
      id: rawMsg.id,
      user_id: rawMsg.sender_id,
      conversation_id: rawMsg.conversation_id,
      audio_url: audioUrl,
      duration,
      mime_type: 'audio/webm',
    } : null),
  };
}

/**
 * Canonical merge helper to ensure voice metadata and audio player state are never lost across realtime updates, refetches, or optimistic syncs.
 */
export function mergeMessagePreservingVoice(existingMsg: Message | null, incomingMsg: Message): Message {
  const normalizedIncoming = normalizeChatMessage(incomingMsg);
  if (!existingMsg) return normalizedIncoming;

  const bestVoice = normalizedIncoming.voice || existingMsg.voice || null;
  const bestAudioUrl = normalizedIncoming.audio_url || null;
  const bestMediaUrl = normalizedIncoming.media_url || bestAudioUrl;
  const bestDuration = normalizedIncoming.duration || existingMsg.duration || bestVoice?.duration || 0;
  const isVoice = Boolean(
    bestVoice ||
    normalizedIncoming.is_voice_message ||
    existingMsg.is_voice_message ||
    normalizedIncoming.message_type === 'audio' ||
    existingMsg.message_type === 'audio' ||
    bestAudioUrl ||
    normalizedIncoming.content === '🎤 Sesli Mesaj' ||
    existingMsg.content === '🎤 Sesli Mesaj' ||
    normalizedIncoming.content === 'Sesli Mesaj' ||
    existingMsg.content === 'Sesli Mesaj'
  );

  return {
    ...existingMsg,
    ...normalizedIncoming,
    content: normalizedIncoming.content || existingMsg.content,
    message_type: isVoice ? 'audio' : (normalizedIncoming.message_type || existingMsg.message_type || 'text'),
    audio_url: bestAudioUrl,
    media_url: bestMediaUrl,
    duration: bestDuration,
    is_voice_message: isVoice,
    voice: bestVoice ? {
      ...bestVoice,
      audio_url: bestAudioUrl || '',
    } : null,
  };
}

