import { NextRequest } from 'next/server';
import { verifyAuth } from '@/lib/auth/verify';
import { successResponse, errorResponse } from '@/lib/response';
import { LeadManagementService } from '@/lib/services/lead-management.service';

export async function POST(request: NextRequest) {
  try {
    const payload = await verifyAuth(request);
    const body = await request.json();

    if (!body.email) {
      return errorResponse('Email is required', 400);
    }

    const lead = await LeadManagementService.createLead(payload.id, body);
    return successResponse(lead, 'Lead created');
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}

export async function GET(request: NextRequest) {
  try {
    const payload = await verifyAuth(request);
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status');
    const tag = searchParams.get('tag');
    const search = searchParams.get('search');

    if (search) {
      const leads = await LeadManagementService.searchLeads(payload.id, search);
      return successResponse({ items: leads, total: leads.length, page: 1, pageSize: leads.length, totalPages: 1 });
    }

    const page = parseInt(searchParams.get('page') || '1', 10);
    const pageSize = parseInt(searchParams.get('pageSize') || '20', 10);
    const result = await LeadManagementService.getLeadsPaginated(payload.id, {
      status: status || undefined,
      tag: tag || undefined,
      page,
      pageSize,
    });
    return successResponse(result);
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}
