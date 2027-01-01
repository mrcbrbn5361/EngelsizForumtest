export const MAX_TTS_AUDIO_BYTES=2*1024*1024;
export const MAX_TTS_BASE64_CHARS=Math.ceil(MAX_TTS_AUDIO_BYTES/3)*4;
/** Signature and size check, not full audio decoding; no URL playback. */
export function verifiedTtsAudio(value:unknown,format:unknown){
 if((format!=='mp3'&&format!=='wav')||typeof value!=='string'||!value||value.length>MAX_TTS_BASE64_CHARS||
   value.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(value))return null;
 const bytes=Buffer.from(value,'base64');
 if(bytes.length<12||bytes.length>MAX_TTS_AUDIO_BYTES||bytes.toString('base64')!==value)return null;
 const mp3=bytes.toString('ascii',0,3)==='ID3'||(bytes[0]===0xff&&(bytes[1]&0xe0)===0xe0);
 const wav=bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WAVE';
 return (format==='mp3'?mp3:wav)?{audio_base64:value,format}:null;
}
