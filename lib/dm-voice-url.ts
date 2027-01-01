const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FILE = /^voice_([0-9a-f-]{36})_(\d{1,16})\.(webm|ogg|mp4|mpeg|wav|mp3|m4a)$/i;
const PUBLIC_PATH = '/storage/v1/object/public/voice-messages/';
const SIGNED_PATH = '/storage/v1/object/sign/voice-messages/';
export const VOICE_SIGNED_TTL_SECONDS = 600;

function projectOrigin(configuredUrl: string | undefined): string | null {
  if (!configuredUrl) return null;
  try {
    const url = new URL(configuredUrl.trim());
    return url.protocol === 'https:' && !url.username && !url.password && !url.search && !url.hash && url.pathname === '/' ? url.origin : null;
  } catch { return null; }
}

function isVoiceFile(file: string, conversationId?: string): boolean {
  const match = FILE.exec(file);
  if (!match || !UUID.test(match[1])) return false;
  return conversationId === undefined || (UUID.test(conversationId) && match[1] === conversationId);
}

/** Accept only the exact known bucket filename or canonical historical public URL; never decode, normalize, or fetch an input URL. */
export function voiceObjectPath(stored: unknown, conversationId: string, configuredUrl: string | undefined): string | null {
  if (typeof stored !== 'string' || !UUID.test(conversationId)) return null;
  const raw = stored.trim();
  const origin = projectOrigin(configuredUrl);
  const prefix = origin ? origin + PUBLIC_PATH : null;
  const file = prefix && raw.startsWith(prefix) ? raw.slice(prefix.length) : raw.startsWith('/') ? raw.slice(1) : raw;
  return isVoiceFile(file, conversationId) ? file : null;
}

/** Validate server-generated signed playback URLs independently of the legacy stored URL. */
export function isSignedVoiceUrl(value: unknown, configuredUrl: string | undefined, expectedFile?: string): value is string {
  if (typeof value !== 'string') return false;
  const origin = projectOrigin(configuredUrl);
  if (!origin) return false;
  const prefix = origin + SIGNED_PATH;
  if (!value.startsWith(prefix)) return false;
  const rest = value.slice(prefix.length);
  const match = /^([^?]+)\?token=([A-Za-z0-9._~-]+)$/.exec(rest);
  return Boolean(match && isVoiceFile(match[1]) && (expectedFile === undefined || match[1] === expectedFile));
}
