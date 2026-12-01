import { NextRequest, NextResponse } from "next/server";
import { generateContentWithRetry } from "@/lib/gemini";
import { getServerUser } from "@/lib/supabase/server";
import { checkLimits, createRateLimiter, tooManyRequests } from "@/lib/rate-limit";

// Only signed-in members add images to topics; each image is one Gemini call.
const perMinute = createRateLimiter({ limit: 10, windowMs: 60_000 });
const perHour = createRateLimiter({ limit: 60, windowMs: 60 * 60_000 });
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_BASE64_CHARS = 7_000_000; // about 5 MB of image data

export async function POST(req: NextRequest) {
  const user = await getServerUser();
  if (!user) {
    return NextResponse.json({ error: "Görsel betimlemesi için giriş yapmalısınız." }, { status: 401 });
  }
  const refused = checkLimits(`user:${user.id}`, [perMinute, perHour]);
  if (refused) return tooManyRequests(refused.retryAfterSeconds);

  try {
    const { imageBase64, mimeType } = await req.json();

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return NextResponse.json({ error: "Image data is required" }, { status: 400 });
    }
    if (imageBase64.length > MAX_BASE64_CHARS) {
      return NextResponse.json({ error: "Görsel çok büyük (en fazla 5 MB)." }, { status: 413 });
    }
    if (mimeType && !ALLOWED_TYPES.includes(mimeType)) {
      return NextResponse.json({ error: "Desteklenmeyen görsel türü." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("[Gemini AI Alt Text] GEMINI_API_KEY is not configured. Returning fallback alt text.");
      return NextResponse.json({ 
        altText: "Yüklenen görsel (AI betimleme anahtarı eksik)" 
      });
    }

    const imagePart = {
      inlineData: {
        mimeType: ALLOWED_TYPES.includes(mimeType) ? mimeType : "image/jpeg",
        data: imageBase64,
      },
    };

    const textPart = {
      text: "Bu görseli engelli bireyler için (ekran okuyuculara uygun) detaylı ve betimleyici bir alt-metin (alt text) olarak açıkla. Sadece betimlemeyi döndür.",
    };

    const response = await generateContentWithRetry({
      contents: { parts: [imagePart, textPart] },
    });

    return NextResponse.json({ altText: response.text });
  } catch (error: any) {
    console.error("Alt-text generation failed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
