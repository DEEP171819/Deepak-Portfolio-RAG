import { NextResponse } from "next/server";
import { answerQuestion } from "@/lib/chat";
import { ChatError } from "@/lib/gemini";

export const runtime = "nodejs";

const MAX_QUESTION_LENGTH = 500;

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Request body must be valid JSON.", 400);
  }

  const message = typeof (body as any)?.message === "string" ? (body as any).message.trim() : "";
  if (!message) {
    return errorResponse("Please type a question.", 400);
  }
  if (message.length > MAX_QUESTION_LENGTH) {
    return errorResponse(`Please keep your question under ${MAX_QUESTION_LENGTH} characters.`, 400);
  }

  try {
    const result = await answerQuestion(message);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ChatError) {
      return errorResponse(error.message, error.status);
    }
    console.error("Unexpected error in /api/chat:", error);
    return errorResponse("Something went wrong. Please try again.", 500);
  }
}
