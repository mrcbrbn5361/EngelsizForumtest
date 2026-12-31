import { NextRequest, NextResponse } from "next/server";
import { generateContentWithRetry } from "@/lib/gemini";
import { checkLimits, createRateLimiter, getClientKey, tooManyRequests } from "@/lib/rate-limit";

// Every question costs a Gemini call, and the assistant is open to guests.
const perMinute = createRateLimiter({ limit: 8, windowMs: 60_000 });
const perHour = createRateLimiter({ limit: 40, windowMs: 60 * 60_000 });
const MAX_MESSAGE_CHARS = 2000;
const MAX_HISTORY = 10;

export async function POST(req: NextRequest) {
  if(process.env.VERCEL_ENV==='preview')return NextResponse.json({error:"preview_read_only"},{status:403});
  const refused = checkLimits(getClientKey(req), [perMinute, perHour]);
  if (refused) return tooManyRequests(refused.retryAfterSeconds);

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Gemini API anahtarı (GEMINI_API_KEY) sunucuda tanımlanmamış." },
        { status: 500 }
      );
    }

    const { message, history, locale } = await req.json();
    const responseLanguage=locale==="en"?"İngilizce":"Türkçe";
    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: "Mesaj alanı boş olamaz." },
        { status: 400 }
      );
    }

    if (message.length > MAX_MESSAGE_CHARS) {
      return NextResponse.json(
        { error: `Mesaj en fazla ${MAX_MESSAGE_CHARS} karakter olabilir.` },
        { status: 400 }
      );
    }

    // Format history according to @google/genai format (only the last few turns, each capped)
    const formattedHistory = (Array.isArray(history) ? history : []).slice(-MAX_HISTORY).map((h: any) => ({
      role: h.role === 'ai' || h.role === 'model' ? 'model' : 'user',
      parts: [{ text: String(h.text || h.content || '').slice(0, MAX_MESSAGE_CHARS) }]
    }));

    const contents = [
      ...formattedHistory,
      { role: "user", parts: [{ text: message }] }
    ];

    const response = await generateContentWithRetry({
      contents: contents,
      config: {
        systemInstruction: `Sen EngelsizForum yapay zeka asistanı ve erişilebilirlik rehberisin.
Görevin, engelli hakları, erişilebilirlik standartları (WCAG 2.1), yardımcı teknolojiler (NVDA, JAWS, ekran okuyucular, braille ekranlar), bilişsel kısıtlılıklar (disleksi, DEHB, otizm) ve dijital engelsiz yaşam hakkında kullanıcılara nazik, empati dolu ve bilgilendirici yanıtlar vermektir.
Yanıt dili: ${responseLanguage}. Kullanıcının kişisel veya sağlık bilgilerini isteme; resmi veya profesyonel karar yerine geçtiğini iddia etme. Cevapların net, samimi, erişilebilir ve yapay zeka jargonu içermeyen akıcı bir üslupla olsun.
EngelsizForum topluluğunu destekleyici ve kapsayıcı bir dille konuş.`
      }
    });

    return NextResponse.json({ text: response.text });

  } catch (error: any) {
    console.error("Copilot API Hatası:", error);
    return NextResponse.json(
      { error: "assistant_unavailable" },
      { status: 500 }
    );
  }
}
