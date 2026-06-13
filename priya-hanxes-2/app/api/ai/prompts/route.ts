import { NextRequest } from 'next/server';
import { verifyAuth } from '@/lib/auth/verify';
import { successResponse, errorResponse } from '@/lib/response';
import { prisma } from '@/lib/prisma';

/** GET list / POST create reusable prompt templates (the user's Prompt Library). */
export async function GET(request: NextRequest) {
  try {
    const auth = await verifyAuth(request);
    const items = await prisma.promptTemplate.findMany({ where: { userId: auth.id }, orderBy: { updatedAt: 'desc' } });
    return successResponse(items);
  } catch (e: any) { return errorResponse(e.message, 500); }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAuth(request);
    const b = await request.json();
    if (!b.name) return errorResponse('name is required', 400);
    const item = await prisma.promptTemplate.create({
      data: {
        userId: auth.id, name: b.name,
        messageType: b.messageType || 'CONNECTION_MESSAGE',
        tone: b.tone || 'PROFESSIONAL', length: b.length || 'MEDIUM',
        productName: b.productName || null, valueProposition: b.valueProposition || null,
        industry: b.industry || null, instructions: b.instructions || null,
      },
    });
    return successResponse(item, 'Template saved');
  } catch (e: any) { return errorResponse(e.message, 500); }
}
