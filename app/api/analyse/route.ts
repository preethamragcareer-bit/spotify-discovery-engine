import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { review } = await req.json();
    if (!review || review.trim().length < 10) {
      return NextResponse.json({ error: "Review too short" }, { status: 400 });
    }

    const GROQ_KEY = process.env.GROQ_API_KEY;
    if (!GROQ_KEY) {
      return NextResponse.json({ error: "API key not configured" }, { status: 500 });
    }

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${GROQ_KEY}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        max_tokens: 400,
        temperature: 0.1,
        messages: [
          {
            role: "system",
            content: `You are a senior Product Manager analysing Spotify user reviews for a music discovery research project.

Classify the review into EXACTLY ONE of these themes:
- "Mood & Context Mismatch" — user wants music for a specific feeling/moment but Spotify doesn't understand context
- "Paywall Blocks Discovery" — free user blocked by skip limits, forced shuffle, subscription wall
- "Algorithm Distrust" — user doesn't trust recommendations, feels algorithm doesn't know their taste
- "Repetitive / Stuck in Loop" — same songs keep playing, algorithm ignores most of their library
- "Cannot Find New Music" — user actively wants to discover but can't find a way in
- "General Discovery Friction" — other discovery-related frustration

Return ONLY valid JSON, no markdown, no explanation:
{
  "theme": "exact theme name from list above",
  "jtbd": "the job this user is trying to get done, max 12 words",
  "segment": "user segment in max 10 words",
  "intensity": "high or medium or low",
  "mood_related": true or false
}`
          },
          {
            role: "user",
            content: `Classify this Spotify review:\n\n"${review}"`
          }
        ],
      }),
    });

    const data = await response.json();
    const raw = data?.choices?.[0]?.message?.content?.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(raw);
    return NextResponse.json({ success: true, result: parsed });

  } catch (err) {
    console.error("Analyse API error:", err);
    return NextResponse.json({ error: "Analysis failed" }, { status: 500 });
  }
}
