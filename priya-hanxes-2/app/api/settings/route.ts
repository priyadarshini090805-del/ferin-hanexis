import { NextRequest } from 'next/server';
import { verifyAuth } from '@/lib/auth/verify';
import { successResponse, errorResponse } from '@/lib/response';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const auth = await verifyAuth(request);
    const user = await prisma.user.findUnique({
      where: { id: auth.id },
      select: { firstName: true, lastName: true, email: true, settings: true, twoFactorEnabled: true },
    });
    if (!user) return errorResponse('User not found', 404);
    const s = (user.settings as any) || {};
    return successResponse({
      name: `${user.firstName} ${user.lastName}`.trim(),
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      timezone: s.timezone || 'UTC',
      emailNotifications: s.emailNotifications !== false,
      weeklyReports: s.weeklyReports !== false,
      twoFactorEnabled: user.twoFactorEnabled,
    });
  } catch (e: any) {
    return errorResponse(e.message, 500);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await verifyAuth(request);
    const body = await request.json();
    const current = await prisma.user.findUnique({ where: { id: auth.id }, select: { settings: true } });
    const settings = { ...((current?.settings as any) || {}) };
    if (body.timezone !== undefined) settings.timezone = body.timezone;
    if (body.emailNotifications !== undefined) settings.emailNotifications = body.emailNotifications;
    if (body.weeklyReports !== undefined) settings.weeklyReports = body.weeklyReports;

    const data: any = { settings };
    if (typeof body.name === 'string' && body.name.trim()) {
      const [first, ...rest] = body.name.trim().split(/\s+/);
      data.firstName = first; data.lastName = rest.join(' ') || '';
    }
    if (typeof body.firstName === 'string') data.firstName = body.firstName;
    if (typeof body.lastName === 'string') data.lastName = body.lastName;

    await prisma.user.update({ where: { id: auth.id }, data });
    return successResponse({ ok: true }, 'Settings saved');
  } catch (e: any) {
    return errorResponse(e.message, 500);
  }
}
