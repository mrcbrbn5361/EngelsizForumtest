/** Plain text for local preview and read-aloud. Never send encoded recording bytes to a text provider. */
export function discussionPlainText(value:string):string {
 return value.replace(/\[AUDIO\][\s\S]*?\[\/AUDIO\]/gi,' ')
  .replace(/<audio\b[^>]*>(?:[\s\S]*?<\/audio>)?/gi,' ')
  .replace(/data:audio\/[^\s\]"']+/gi,' ')
  .replace(/\[QUOTE="[^"]*"\]|\[\/QUOTE\]/gi,' ')
  .replace(/\[([^\]]+)\]\([^)]*\)/g,'$1')
  .replace(/[#*_`~>]/g,' ').replace(/\s+/g,' ').trim();
}
export function localDiscussionExcerpt(value:string):string{
 const text=discussionPlainText(value);
 return text.split(/(?<=[.!?])\s+/).slice(0,3).join(' ').slice(0,900).trim();
}
/** Validate inline audio limited to a reasonable playback envelope. */
export function discussionAudioBlob(value:string,defaultType='audio/mpeg'):Blob{
 const input=value.trim();
 const match=/^data:(audio\/[a-z0-9.+-]+)(?:;[a-z0-9._-]+=[a-z0-9.,+_-]+)*;base64,([a-z0-9+/=]+)$/i.exec(input);
 const type=match?.[1]||defaultType,raw=match?.[2]||input;
 if(!/^audio\/[a-z0-9.+-]+$/i.test(type)||!raw||raw.length>14_000_000||!/^[a-z0-9+/=]+$/i.test(raw))throw Error('Invalid audio data');
 const binary=atob(raw);
 return new Blob([Uint8Array.from(binary,char=>char.charCodeAt(0))],{type});
}
