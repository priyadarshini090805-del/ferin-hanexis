import { NextRequest } from 'next/server';
import { verifyAuth } from '@/lib/auth/verify';
import { successResponse, errorResponse } from '@/lib/response';
import { ContentGenerationPipelineService } from '@/lib/services/content-generation-pipeline.service';
import { prisma } from '@/lib/prisma';

/** POST /api/ai/generate-content — plan API. Generates + stores content of any type. */
export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAuth(request);
    const { type = 'LINKEDIN_POST', topic, tone = 'professional', save = true } = await request.json();
    if (!topic) return errorResponse('topic is required', 400);

    const body = await ContentGenerationPipelineService.generateContent(type, { topic }, tone);

    let saved = null;
    if (save) {
      saved = await prisma.content.create({
        data: { userId: auth.id, type, title: String(topic).slice(0, 80), body: String(body), aiGenerated: true },
      });
    }
    return successResponse({ content: body, saved }, 'Content generated');
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}
