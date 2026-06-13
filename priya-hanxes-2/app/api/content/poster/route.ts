import { NextRequest } from 'next/server';
import { verifyAuth } from '@/lib/auth/verify';
import { successResponse, errorResponse } from '@/lib/response';
import { ContentGenerationPipelineService } from '@/lib/services/content-generation-pipeline.service';
import { prisma } from '@/lib/prisma';

function esc(s: string) { return (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function wrap(text: string, max: number): string[] {
  const words = (text || '').split(/\s+/); const lines: string[] = []; let line = '';
  for (const w of words) { if ((line + ' ' + w).trim().length > max) { if (line) lines.push(line); line = w; } else line = (line + ' ' + w).trim(); }
  if (line) lines.push(line); return lines.slice(0, 4);
}

/** POST /api/content/poster — generate a monochrome SVG poster from a topic. (Module 5 "Posters"). */
export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAuth(request);
    const { topic, brand = 'Hanexis' } = await request.json();
    if (!topic) return errorResponse('topic is required', 400);

    const prompt = `Create poster copy for: "${topic}". Respond ONLY as compact JSON with keys headline (<=6 words, punchy), subheadline (<=14 words), cta (<=4 words). No markdown.`;
    let copy: any = {};
    try { copy = JSON.parse((await ContentGenerationPipelineService.callAIProvider(prompt)).replace(/```json|```/g, '').trim()); } catch { /* fallback below */ }
    const headline = copy.headline || String(topic).slice(0, 40);
    const subheadline = copy.subheadline || 'Grow your pipeline with AI-driven outreach.';
    const cta = copy.cta || 'Get started';

    const hl = wrap(headline.toUpperCase(), 16);
    const sub = wrap(subheadline, 40);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
  <rect width="1080" height="1350" fill="#0a0a0a"/>
  <g fill="none" stroke="#ffffff" stroke-opacity="0.06">${Array.from({length:14},(_,i)=>`<line x1="0" y1="${i*96}" x2="1080" y2="${i*96}"/><line x1="${i*96}" y1="0" x2="${i*96}" y2="1350"/>`).join('')}</g>
  <text x="80" y="120" fill="#ffffff" font-family="Inter,Arial,sans-serif" font-size="30" font-weight="700" letter-spacing="6">${esc(brand.toUpperCase())}</text>
  <g font-family="Inter,Arial,sans-serif" font-weight="800" fill="#ffffff">
    ${hl.map((l,i)=>`<text x="80" y="${520 + i*108}" font-size="96" letter-spacing="-2">${esc(l)}</text>`).join('')}
  </g>
  <g font-family="Inter,Arial,sans-serif" fill="#a3a3a3" font-size="34">
    ${sub.map((l,i)=>`<text x="82" y="${560 + hl.length*108 + i*46}">${esc(l)}</text>`).join('')}
  </g>
  <rect x="80" y="1180" width="${Math.min(640, 240 + cta.length*22)}" height="92" rx="46" fill="#ffffff"/>
  <text x="${80 + Math.min(640, 240 + cta.length*22)/2}" y="1238" fill="#0a0a0a" font-family="Inter,Arial,sans-serif" font-size="34" font-weight="700" text-anchor="middle">${esc(cta)}</text>
</svg>`;

    const saved = await prisma.content.create({
      data: { userId: auth.id, type: 'POSTER', title: String(topic).slice(0, 80), body: svg, aiGenerated: true },
    });
    return successResponse({ id: saved.id, headline, subheadline, cta, svg }, 'Poster generated');
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}
