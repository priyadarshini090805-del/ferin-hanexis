import { NextRequest } from 'next/server';
import { verifyAuth } from '@/lib/auth/verify';
import { successResponse, errorResponse } from '@/lib/response';
import { LeadManagementService } from '@/lib/services/lead-management.service';
import * as XLSX from 'xlsx';

export const dynamic = 'force-dynamic';

const FIELD_ALIASES: Record<string, string> = {
  firstname: 'firstName', 'first name': 'firstName', first: 'firstName', fname: 'firstName', given: 'firstName',
  lastname: 'lastName', 'last name': 'lastName', last: 'lastName', lname: 'lastName', surname: 'lastName',
  email: 'email', 'email address': 'email', mail: 'email',
  company: 'company', organization: 'company', org: 'company', employer: 'company',
  phone: 'phone', mobile: 'phone', 'phone number': 'phone', tel: 'phone',
  title: 'jobTitle', jobtitle: 'jobTitle', 'job title': 'jobTitle', role: 'jobTitle', position: 'jobTitle',
  linkedin: 'linkedinUrl', 'linkedin url': 'linkedinUrl', linkedinurl: 'linkedinUrl',
  instagram: 'instagramHandle', 'instagram handle': 'instagramHandle',
};

function normalizeRow(row: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(row)) {
    const key = FIELD_ALIASES[String(k).trim().toLowerCase()] || String(k).trim();
    if (v !== undefined && v !== null && String(v).trim() !== '') out[key] = String(v).trim();
  }
  // split a single "name" column if present and first/last missing
  if (!out.firstName && (row as any).name) {
    const [f, ...rest] = String((row as any).name).trim().split(/\s+/);
    out.firstName = f; out.lastName = rest.join(' ');
  }
  return out;
}

/**
 * POST /api/leads/import
 *  - multipart/form-data with `file` (CSV or XLSX) — parsed server-side, OR
 *  - application/json { leads: [...] } — pre-parsed rows.
 */
export async function POST(request: NextRequest) {
  try {
    const payload = await verifyAuth(request);
    const contentType = request.headers.get('content-type') || '';
    let rows: any[] = [];

    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      const file = form.get('file') as File | null;
      if (!file) return errorResponse('No file uploaded', 400);
      const buf = Buffer.from(await file.arrayBuffer());
      const wb = XLSX.read(buf, { type: 'buffer' });          // handles .csv and .xlsx
      const sheet = wb.Sheets[wb.SheetNames[0]];
      rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
    } else {
      const body = await request.json();
      rows = body.leads;
      if (!Array.isArray(rows)) return errorResponse('Invalid leads data', 400);
    }

    const normalized = rows.map(normalizeRow).filter((r) => r.email && /\S+@\S+\.\S+/.test(r.email));
    const skipped = rows.length - normalized.length;
    if (normalized.length === 0) return errorResponse('No valid rows found (each row needs an email)', 400);

    const result = await LeadManagementService.bulkImportLeads(payload.id, normalized);
    return successResponse({
      stats: { total: rows.length, successful: result.count, skipped, duplicates: normalized.length - result.count },
      importedCount: result.count,
    }, `Imported ${result.count} of ${rows.length} rows`);
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}
