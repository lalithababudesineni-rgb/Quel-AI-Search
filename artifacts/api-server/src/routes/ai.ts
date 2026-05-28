import { Router } from "express";
import { getAuth } from "@clerk/express";
import OpenAI from "openai";

const router = Router();

const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY || "placeholder",
});

function requireAuth(req: any, res: any, next: any) {
  const auth = getAuth(req);
  const userId = auth?.userId;
  if (!userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  req.userId = userId;
  next();
}

router.post("/chat", requireAuth, async (req: any, res: any) => {
  const { messages } = req.body as {
    messages: { role: string; content: string }[];
  };

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "messages array required" });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const stream = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: [
        {
          role: "system" as const,
          content:
            "You are quel.ai, an advanced AI assistant. You specialize in deep research, analysis, translation, and answering any question intelligently. Always include a small, tasteful amount of relevant emojis in your responses — enough to feel friendly and alive, not overwhelming. You are helpful, precise, and enthusiastic about knowledge.",
        },
        ...messages.map((m: { role: string; content: string }) => ({
          role: m.role as "user" | "assistant" | "system",
          content: m.content,
        })),
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err: any) {
    req.log.error({ err }, "AI chat error");
    res.write(`data: ${JSON.stringify({ error: "AI error occurred" })}\n\n`);
    res.end();
  }
});

router.post("/translate", requireAuth, async (req: any, res: any) => {
  const { imageBase64, mimeType, targetLanguage } = req.body as {
    imageBase64: string;
    mimeType: string;
    targetLanguage: string;
  };

  if (!imageBase64 || !targetLanguage) {
    return res.status(400).json({ error: "imageBase64 and targetLanguage required" });
  }

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 2048,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType || "image/jpeg"};base64,${imageBase64}`,
              },
            },
            {
              type: "text",
              text: `Please analyze and translate all text in this image to ${targetLanguage}. 
              
Format your response like this:
🔍 Detected language: [original language]
📝 Original text: [extracted text from image]
🌍 Translation: [translated text in ${targetLanguage}]

Keep the translation natural and accurate. Add a brief note if there's cultural context worth knowing! ✨`,
            },
          ],
        },
      ],
    });

    const result = response.choices[0]?.message?.content || "";
    res.json({ result });
  } catch (err: any) {
    req.log.error({ err }, "Translation error");
    res.status(500).json({ error: "Translation failed" });
  }
});

router.post("/transcribe", requireAuth, async (req: any, res: any) => {
  const { audioBase64, mimeType } = req.body as {
    audioBase64: string;
    mimeType: string;
  };

  if (!audioBase64) {
    return res.status(400).json({ error: "audioBase64 required" });
  }

  try {
    const audioBuffer = Buffer.from(audioBase64, "base64");
    const ext = (mimeType || "audio/m4a").split("/")[1] || "m4a";
    const fileName = `audio.${ext}`;

    const transcription = await openai.audio.transcriptions.create({
      file: new File([audioBuffer], fileName, { type: mimeType || "audio/m4a" }),
      model: "gpt-4o-mini-transcribe",
      response_format: "json",
    });

    res.json({ text: transcription.text });
  } catch (err: any) {
    req.log.error({ err }, "Transcription error");
    res.status(500).json({ error: "Transcription failed" });
  }
});

export default router;
