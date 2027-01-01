/**
 * Yeterly AI API Utility for EngelsizForum
 * Centralizes summarization and TTS logic using the provided Yeterly API credentials.
 */

export interface YeterlySummarizeParams {
  text: string;
  language?: string;
  style?: 'short' | 'medium' | 'detailed';
}

export interface YeterlyTTSParams {
  text: string;
  language?: string;
  format?: 'mp3' | 'wav';
}

function getApiConfig() {
  const apiBase = process.env.YETERLY_ENGELSIZFORUM_API_BASE || 'https://engelsizforum-ai.yeterly.ai';
  const apiKey = process.env.YETERLY_ENGELSIZFORUM_API_KEY;
  return { apiBase: apiBase.replace(/\/+$/, ''), apiKey };
}

/**
 * Summarizes text using the Yeterly AI API.
 */
export async function summarizeWithYeterly(params: YeterlySummarizeParams) {
  const { apiBase, apiKey } = getApiConfig();
  
  if (!apiKey) {
    throw new Error('Yeterly API anahtarı (YETERLY_ENGELSIZFORUM_API_KEY) bulunamadı.');
  }

  // Potential endpoint paths
  const endpoints = [
    `${apiBase}/v1/projects/engelsizforum/summarize`,
    `${apiBase}/v1/summarize`,
    `${apiBase}/api/summarize`,
  ];

  let lastError: any = null;

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: params.text,
          language: params.language || 'tr',
          style: params.style || 'short',
        }),
        cache: 'no-store',
      });

      if (!response.ok) {
        let errText = '';
        try {
          const errData = await response.json();
          errText = errData.error || errData.message || `HTTP ${response.status}`;
        } catch {
          errText = `HTTP ${response.status} ${response.statusText}`;
        }
        lastError = new Error(errText);
        continue;
      }

      const data = await response.json();
      const summaryText = data.summary || data.text || data.result || data.data?.summary || data.data?.text;
      
      if (summaryText) {
        return {
          project_id: data.project_id || 'engelsizforum',
          summary: summaryText,
          model: data.model || 'yeterly-ai-v1',
          ...data,
        };
      }
    } catch (err: any) {
      lastError = err;
    }
  }

  throw lastError || new Error('Yeterly özetleme servisine bağlanılamadı.');
}

/**
 * Generates TTS audio data using the Yeterly AI API.
 */
export async function generateTTSWithYeterly(params: YeterlyTTSParams) {
  const { apiBase, apiKey } = getApiConfig();
  
  if (!apiKey) {
    throw new Error('Yeterly API anahtarı (YETERLY_ENGELSIZFORUM_API_KEY) bulunamadı.');
  }

  const endpoints = [
    `${apiBase}/v1/projects/engelsizforum/tts`,
    `${apiBase}/v1/tts`,
    `${apiBase}/api/tts`,
  ];

  let lastError: any = null;

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: params.text,
          language: params.language || 'tr-TR',
          format: params.format || 'mp3',
        }),
        cache: 'no-store',
      });

      if (!response.ok) {
        let errText = '';
        try {
          const errData = await response.json();
          errText = errData.error || errData.message || `HTTP ${response.status}`;
        } catch {
          errText = `HTTP ${response.status} ${response.statusText}`;
        }
        lastError = new Error(errText);
        continue;
      }

      const contentType = response.headers.get('content-type') || '';

      // Check if response is binary audio stream
      if (contentType.includes('audio/') || contentType.includes('application/octet-stream')) {
        const arrayBuffer = await response.arrayBuffer();
        const base64 = Buffer.from(arrayBuffer).toString('base64');
        return {
          audio_base64: base64,
          format: params.format || 'mp3',
          source: 'yeterly-binary-audio',
        };
      }

      const data = await response.json();
      const base64 = data.audio_base64 || data.audio || data.data?.audio_base64 || data.data?.audio;
      const audioUrl = data.audio_url || data.url || data.audioUrl;

      if (base64 || audioUrl) {
        return {
          audio_base64: base64,
          audio_url: audioUrl,
          format: data.format || params.format || 'mp3',
          source: 'yeterly-json',
          ...data,
        };
      }
    } catch (err: any) {
      lastError = err;
    }
  }

  throw lastError || new Error('Yeterly TTS servisine bağlanılamadı.');
}


/** The explicitly opted-in summary flow uses only the existing first endpoint,
 * never retrying other paths or forwarding credentials through redirects. */
export async function summarizeWithYeterlyOnce(params:YeterlySummarizeParams){
 const {apiBase,apiKey}=getApiConfig();
 if(!apiKey)throw new Error('Summary unavailable');
 const url=new URL(apiBase);
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw new Error('Summary unavailable');
 const response=await fetch(apiBase+'/v1/projects/engelsizforum/summarize',{
  method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},
  body:JSON.stringify({text:params.text,language:params.language||'tr',style:params.style||'short'}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000),
 });
 if(!response.ok)throw new Error('Summary unavailable');
 const data=await response.json();
 const summary=data?.summary||data?.text||data?.result||data?.data?.summary||data?.data?.text;
 if(typeof summary!=='string'||!summary.trim())throw new Error('Summary unavailable');
 return {summary:summary.trim().slice(0,4000),model:typeof data.model==='string'?data.model.slice(0,100):'yeterly-ai'};
}

/** Existing primary speech endpoint only, for explicitly authorized own text. */
export async function generateTTSWithYeterlyOnce(params:YeterlyTTSParams){
 const {apiBase,apiKey}=getApiConfig();
 if(!apiKey)throw new Error('Speech unavailable');
 const url=new URL(apiBase);
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw new Error('Speech unavailable');
 const {MAX_TTS_AUDIO_BYTES,MAX_TTS_BASE64_CHARS,verifiedTtsAudio}=await import('./tts-audio-boundary');
 const response=await fetch(apiBase+'/v1/projects/engelsizforum/tts',{
  method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},
  body:JSON.stringify({text:params.text,language:params.language||'tr-TR',format:params.format||'mp3'}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000),
 });
 if(!response.ok||!response.body)throw new Error('Speech unavailable');
 const mime=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
 const binary=['audio/mpeg','audio/mp3','audio/wav','audio/x-wav','application/octet-stream'].includes(mime);
 const cap=binary?MAX_TTS_AUDIO_BYTES:MAX_TTS_BASE64_CHARS+4096;
 const length=response.headers.get('content-length');
 if(length&&(!/^\d+$/.test(length)||Number(length)>cap))throw new Error('Speech unavailable');
 const reader=response.body.getReader(),chunks:Uint8Array[]=[];let total=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>cap){await reader.cancel();throw new Error('Speech unavailable');}chunks.push(value);}}finally{reader.releaseLock();}
 const bytes=Buffer.concat(chunks);
 let verified;
 if(binary){
  const format=(mime==='audio/wav'||mime==='audio/x-wav'||bytes.toString('ascii',0,4)==='RIFF')?'wav':'mp3';
  verified=verifiedTtsAudio(bytes.toString('base64'),format);
 }else if(mime==='application/json'){
  const data=JSON.parse(bytes.toString('utf8'));
  verified=verifiedTtsAudio(data?.audio_base64||data?.audio||data?.data?.audio_base64||data?.data?.audio,data?.format||'mp3');
 }
 if(!verified)throw new Error('Speech unavailable');
 return verified;
}
