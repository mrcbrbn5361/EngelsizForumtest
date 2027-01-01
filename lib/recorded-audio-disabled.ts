/** Recognize attachment markup written by the retired recorder, not ordinary speech or audio-related prose. */
export function containsRecordedAudioAttachment(value: unknown): boolean {
  return typeof value === 'string' &&
    (/\[AUDIO\]\s*(?:data:audio\/|blob:|https?:\/\/)/i.test(value) ||
     /<audio\b[^>]*\bsrc\s*=\s*["'](?:data:audio\/|blob:|https?:\/\/)/i.test(value));
}
