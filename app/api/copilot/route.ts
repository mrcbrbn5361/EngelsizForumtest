import { NextRequest, NextResponse } from "next/server";
import { generateContentWithRetry } from "@/lib/gemini";
import { checkLimits, createRateLimiter, getClientKey, tooManyRequests } from "@/lib/rate-limit";

// Every question costs a Gemini call, and the assistant is open to guests.
const perMinute = createRateLimiter({ limit: 8, windowMs: 60_000 });
const perHour = createRateLimiter({ limit: 40, windowMs: 60 * 60_000 });
const MAX_MESSAGE_CHARS = 2000;
const MAX_HISTORY = 10;

type Locale = "tr" | "en";

const MESSAGES: Record<Locale, { missingKey: string; missingMessage: string; tooLong: (max: number) => string; serverError: string }> = {
  tr: {
    missingKey: "Gemini API anahtarı (GEMINI_API_KEY) sunucuda tanımlanmamış.",
    missingMessage: "Mesaj alanı boş olamaz.",
    tooLong: (max) => `Mesaj en fazla ${max} karakter olabilir.`,
    serverError: "İstek işlenirken sunucu tarafında bir hata oluştu.",
  },
  en: {
    missingKey: "The Gemini API key (GEMINI_API_KEY) is not configured on the server.",
    missingMessage: "The message field cannot be empty.",
    tooLong: (max) => `The message can be at most ${max} characters long.`,
    serverError: "A server error occurred while processing your request.",
  },
};

const SYSTEM_INSTRUCTIONS: Record<Locale, string> = {
  tr: `Sen EngelsizForum yapay zeka asistanı ve erişilebilirlik rehberisin.
Görevin, engelli hakları, erişilebilirlik standartları (WCAG 2.1), yardımcı teknolojiler (NVDA, JAWS, ekran okuyucular, braille ekranlar), bilişsel kısıtlılıklar (disleksi, DEHB, otizm) ve dijital engelsiz yaşam hakkında kullanıcılara nazik, empati dolu ve bilgilendirici yanıtlar vermektir.
Her zaman Türkçe yanıt ver. Cevapların net, samimi, erişilebilir ve yapay zeka jargonu içermeyen akıcı bir üslupla olsun.
EngelsizForum topluluğunu destekleyici ve kapsayıcı bir dille konuş.`,
  en: `You are the EngelsizForum AI assistant and accessibility guide.
Your task is to give users kind, empathetic and informative answers about disability rights, accessibility standards (WCAG 2.1), assistive technologies (NVDA, JAWS, screen readers, braille displays), cognitive disabilities (dyslexia, ADHD, autism) and a digitally barrier-free life.
Always answer in English. Keep your answers clear, warm, accessible and free of AI jargon, in a fluent style.
Speak to the EngelsizForum community in a supportive and inclusive tone.
When asked about Turkish legislation, mention that figures and legal details may change over time and recommend verifying them with official sources.`,
};

export async function POST(req: NextRequest) {
  const refused = checkLimits(getClientKey(req), [perMinute, perHour]);
  if (refused) return tooManyRequests(refused.retryAfterSeconds);

  let locale: Locale = "tr";

  try {
    const { message, history, locale: requestedLocale } = await req.json();
    if (requestedLocale === "en") locale = "en";
    const strings = MESSAGES[locale];

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: strings.missingKey },
        { status: 500 }
      );
    }

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: strings.missingMessage },
        { status: 400 }
      );
    }

    if (message.length > MAX_MESSAGE_CHARS) {
      return NextResponse.json(
        { error: strings.tooLong(MAX_MESSAGE_CHARS) },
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
        systemInstruction: SYSTEM_INSTRUCTIONS[locale]
      }
    });

    return NextResponse.json({ text: response.text });

  } catch (error: any) {
    console.error("Copilot API Hatası:", error);
    return NextResponse.json(
      { error: error.message || MESSAGES[locale].serverError },
      { status: 500 }
    );
  }
}
