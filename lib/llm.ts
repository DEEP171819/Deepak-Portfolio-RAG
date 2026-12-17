import { ChatError, callGemini } from "./gemini";
import { SYSTEM_PROMPT } from "./prompt";

export type LlmAnswer = {
  answer: string;
  answerable: boolean;
};

export async function generateAnswer(userPrompt: string): Promise<LlmAnswer> {
  const data = await callGemini(`models/${process.env.LLM_MODEL || "gemini-3.1-flash-lite"}:generateContent`, {
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [{ role: "user", parts: [{ text: userPrompt }] }],
    generationConfig: {
      temperature: 0.2,
      // Some Gemini models spend part of this budget on internal "thinking".
      maxOutputTokens: 2048,
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          answer: { type: "STRING" },
          answerable: { type: "BOOLEAN" },
        },
        required: ["answer", "answerable"],
      },
    },
  });

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof text !== "string") {
    // e.g. blocked by safety filters or cut off before any output
    throw new ChatError("The AI service returned an empty answer. Please try again.", 502);
  }

  try {
    const parsed = JSON.parse(text);
    if (typeof parsed.answer !== "string" || typeof parsed.answerable !== "boolean") {
      throw new Error("unexpected shape");
    }
    return { answer: parsed.answer.trim(), answerable: parsed.answerable };
  } catch {
    console.error("Could not parse LLM output:", text.slice(0, 300));
    throw new ChatError("The AI service returned an answer in an unexpected format. Please try again.", 502);
  }
}
