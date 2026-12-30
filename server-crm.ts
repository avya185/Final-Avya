import crypto from 'crypto';
import type { Express, Request, Response } from 'express';
import { getDb, getUserBySessionToken, type UserRow } from './server-db';

export const CRM_LEAD_STATUSES = [
  'New',
  'Contacted',
  'Nurture',
  'Qualified',
  'Converted',
  'Unqualified',
  'Junk',
] as const;

export type CrmLeadStatus = (typeof CRM_LEAD_STATUSES)[number];

export type CrmLeadSource =
  | 'Quick Query Form'
  | 'Contact Form'
  | 'MaVionix Academy';

export type CrmEventType =
  | 'quick_query'
  | 'contact_form'
  | 'academy_login'
  | 'academy_signup'
  | 'academy_google_login'
  | 'academy_otp_login'
  | 'status_change'
  | 'note_added'
  | 'frappe_sync';

export type CrmSyncStatus = 'local_only' | 'pending' | 'synced' | 'failed';

export interface CrmLeadInput {
  fullName: string;
  email: string;
  phone?: string | null;
  organization?: string | null;
  industry?: string | null;
  territory?: string | null;
  source: CrmLeadSource;
  eventType: CrmEventType;
  interestService?: string | null;
  budgetText?: string | null;
  preferredDate?: string | null;
  message?: string | null;
  summary: string;
  details?: Record<string, unknown>;
}

export interface FrappeCrmConfig {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  apiSecret: string;
}

const COOKIE_NAME = 'mvx_session';

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  if (!header) return {};
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function getRequestAdmin(req: Request): UserRow | null {
  const token = parseCookies(req)[COOKIE_NAME] || '';
  if (!token) return null;
  const user = getUserBySessionToken(token);
  return user || null;
}

function requireAdmin(req: Request, res: Response): UserRow | null {
  const user = getRequestAdmin(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return null;
  }
  if (user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access required.' });
    return null;
  }
  return user;
}

export function getFrappeCrmConfig(): FrappeCrmConfig {
  const rawUrl = (process.env.FRAPPE_CRM_URL || '').trim().replace(/\/+$/, '');
  const apiKey = (process.env.FRAPPE_CRM_API_KEY || '').trim();
  const apiSecret = (process.env.FRAPPE_CRM_API_SECRET || '').trim();
  const validUrl = /^https?:\/\/.+/i.test(rawUrl) && !/your-frappe-crm|example\.com/i.test(rawUrl);
  const validKey = Boolean(apiKey && !/your_api_key|placeholder/i.test(apiKey));
  const validSecret = Boolean(apiSecret && !/your_api_secret|placeholder/i.test(apiSecret));

  return {
    enabled: validUrl && validKey && validSecret,
    baseUrl: validUrl ? rawUrl : '',
    apiKey: validKey ? apiKey : '',
    apiSecret: validSecret ? apiSecret : '',
  };
}

function splitName(fullName: string): { firstName: string; lastName: string; leadName: string } {
  const cleaned = String(fullName || '').trim().replace(/\s+/g, ' ').slice(0, 120) || 'Lead';
  const parts = cleaned.split(' ');
  const firstName = parts[0] || cleaned;
  const lastName = parts.length > 1 ? parts.slice(1).join(' ') : '';
  return { firstName, lastName, leadName: cleaned };
}

function nextNamingSeries(): string {
  const db = getDb();
  const year = new Date().getUTCFullYear();
  const row = db
    .prepare(`SELECT COUNT(*) AS cnt FROM crm_leads WHERE naming_series LIKE ?`)
    .get(`CRM-LEAD-${year}-%`) as { cnt: number };
  const seq = String((row?.cnt || 0) + 1).padStart(5, '0');
  return `CRM-LEAD-${year}-${seq}-${crypto.randomBytes(1).toString('hex').toUpperCase()}`;
}

function safeParseArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function csvCell(val: unknown): string {
  const str = String(val ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

let schemaReady = false;

export function ensureCrmSchema() {
  if (schemaReady) return;
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS crm_leads (
      id TEXT PRIMARY KEY,
      naming_series TEXT NOT NULL UNIQUE,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL DEFAULT '',
      lead_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      mobile_no TEXT,
      phone TEXT,
      organization TEXT,
      industry TEXT,
      territory TEXT,
      source TEXT NOT NULL,
      sources_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'New'
        CHECK (status IN ('New','Contacted','Nurture','Qualified','Converted','Unqualified','Junk')),
      interest_service TEXT,
      budget_text TEXT,
      preferred_date TEXT,
      last_message TEXT,
      login_count INTEGER NOT NULL DEFAULT 0,
      touchpoints_count INTEGER NOT NULL DEFAULT 1,
      frappe_sync_status TEXT NOT NULL DEFAULT 'local_only'
        CHECK (frappe_sync_status IN ('local_only','pending','synced','failed')),
      frappe_lead_name TEXT,
      frappe_last_error TEXT,
      frappe_synced_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      last_interaction_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_crm_leads_status ON crm_leads(status);
    CREATE INDEX IF NOT EXISTS idx_crm_leads_source ON crm_leads(source);
    CREATE INDEX IF NOT EXISTS idx_crm_leads_sync ON crm_leads(frappe_sync_status);
    CREATE INDEX IF NOT EXISTS idx_crm_leads_last_interaction ON crm_leads(last_interaction_at DESC);

    CREATE TABLE IF NOT EXISTS crm_lead_activities (
      id TEXT PRIMARY KEY,
      lead_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      summary TEXT NOT NULL,
      details_json TEXT,
      actor TEXT NOT NULL DEFAULT 'system',
      created_at TEXT NOT NULL,
      FOREIGN KEY (lead_id) REFERENCES crm_leads(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_crm_activities_lead ON crm_lead_activities(lead_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS crm_lead_notes (
      id TEXT PRIMARY KEY,
      lead_id TEXT NOT NULL,
      author TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (lead_id) REFERENCES crm_leads(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_crm_notes_lead ON crm_lead_notes(lead_id, created_at DESC);
  `);

  // Non-destructive backfill of existing MaVionix Academy users so the CRM starts complete.
  try {
    const existingUsers = db
      .prepare(`SELECT id, name, email, phone, company, country, provider, created_at, last_login_at FROM users`)
      .all() as Array<{
      id: string;
      name: string;
      email: string;
      phone: string | null;
      company: string | null;
      country: string | null;
      provider: string;
      created_at: string;
      last_login_at: string | null;
    }>;

    const findLead = db.prepare(`SELECT id FROM crm_leads WHERE email = ?`);
    const insertLead = db.prepare(`
      INSERT OR IGNORE INTO crm_leads (
        id, naming_series, first_name, last_name, lead_name, email,
        mobile_no, phone, organization, territory, source, sources_json,
        status, login_count, touchpoints_count, frappe_sync_status,
        created_at, updated_at, last_interaction_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'MaVionix Academy', ?, 'New', 1, 1, 'local_only', ?, ?, ?)
    `);
    const insertAct = db.prepare(`
      INSERT INTO crm_lead_activities (id, lead_id, event_type, summary, details_json, actor, created_at)
      VALUES (?, ?, 'academy_signup', ?, ?, 'system_backfill', ?)
    `);

    for (const u of existingUsers) {
      const email = String(u.email || '').trim().toLowerCase();
      if (!email) continue;
      if (findLead.get(email)) continue;
      const { firstName, lastName, leadName } = splitName(u.name || email.split('@')[0]);
      const leadId = crypto.randomUUID();
      const series = nextNamingSeries();
      const createdAt = u.created_at || new Date().toISOString();
      const lastAt = u.last_login_at || createdAt;
      const info = insertLead.run(
        leadId,
        series,
        firstName,
        lastName,
        leadName,
        email,
        u.phone || null,
        u.phone || null,
        u.company || null,
        u.country || null,
        JSON.stringify(['MaVionix Academy']),
        createdAt,
        lastAt,
        lastAt
      );
      if (Number(info.changes) > 0) {
        insertAct.run(
          crypto.randomUUID(),
          leadId,
          `Existing MaVionix Academy account synced (${u.provider})`,
          JSON.stringify({ provider: u.provider, userId: u.id }),
          createdAt
        );
      }
    }
  } catch (err) {
    console.warn('[crm] Non-fatal academy backfill notice:', err);
  }

  schemaReady = true;
}

interface LeadRow {
  id: string;
  naming_series: string;
  first_name: string;
  last_name: string;
  lead_name: string;
  email: string;
  mobile_no: string | null;
  phone: string | null;
  organization: string | null;
  industry: string | null;
  territory: string | null;
  source: string;
  sources_json: string;
  status: CrmLeadStatus;
  interest_service: string | null;
  budget_text: string | null;
  preferred_date: string | null;
  last_message: string | null;
  login_count: number;
  touchpoints_count: number;
  frappe_sync_status: CrmSyncStatus;
  frappe_lead_name: string | null;
  frappe_last_error: string | null;
  frappe_synced_at: string | null;
  created_at: string;
  updated_at: string;
  last_interaction_at: string;
}

function serializeLead(row: LeadRow) {
  return {
    id: row.id,
    namingSeries: row.naming_series,
    firstName: row.first_name,
    lastName: row.last_name,
    leadName: row.lead_name,
    email: row.email,
    mobileNo: row.mobile_no,
    phone: row.phone,
    organization: row.organization,
    industry: row.industry,
    territory: row.territory,
    source: row.source,
    sources: safeParseArray(row.sources_json),
    status: row.status,
    interestService: row.interest_service,
    budgetText: row.budget_text,
    preferredDate: row.preferred_date,
    lastMessage: row.last_message,
    loginCount: Number(row.login_count || 0),
    touchpointsCount: Number(row.touchpoints_count || 0),
    frappeSyncStatus: row.frappe_sync_status,
    frappeLeadName: row.frappe_lead_name,
    frappeLastError: row.frappe_last_error,
    frappeSyncedAt: row.frappe_synced_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastInteractionAt: row.last_interaction_at,
  };
}

/**
 * Push a local CRM lead to Frappe CRM (crm-develop.zip doctype: "CRM Lead").
 * Never throws: records sync state directly in SQLite.
 */
export async function syncLeadToFrappeCrm(leadId: string, commentText?: string): Promise<{
  ok: boolean;
  status: CrmSyncStatus;
  frappeLeadName?: string | null;
  error?: string;
}> {
  ensureCrmSchema();
  const db = getDb();
  const cfg = getFrappeCrmConfig();
  const lead = db.prepare(`SELECT * FROM crm_leads WHERE id = ?`).get(leadId) as unknown as LeadRow | undefined;
  if (!lead) return { ok: false, status: 'failed', error: 'Lead not found.' };

  if (!cfg.enabled) {
    db.prepare(`UPDATE crm_leads SET frappe_sync_status = 'local_only', frappe_last_error = NULL WHERE id = ?`).run(leadId);
    return { ok: false, status: 'local_only', error: 'Frappe CRM credentials not configured.' };
  }

  const headers: Record<string, string> = {
    Authorization: `token ${cfg.apiKey}:${cfg.apiSecret}`,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  // Exact Frappe CRM "CRM Lead" schema fields from crm/fcrm/doctype/crm_lead/crm_lead.json
  const descriptionParts = [
    `Sources: ${safeParseArray(lead.sources_json).join(', ') || lead.source}`,
    lead.interest_service ? `Service/Topic: ${lead.interest_service}` : null,
    lead.budget_text ? `Budget: ${lead.budget_text}` : null,
    lead.preferred_date ? `Preferred Date: ${lead.preferred_date}` : null,
    lead.last_message ? `Latest Message: ${lead.last_message.slice(0, 800)}` : null,
  ].filter(Boolean);

  const frappePayload: Record<string, unknown> = {
    first_name: lead.first_name,
    last_name: lead.last_name || '',
    lead_name: lead.lead_name,
    email: lead.email,
    status: lead.status,
    source: lead.source,
    company_description: descriptionParts.join('\n'),
  };
  if (lead.mobile_no) frappePayload.mobile_no = lead.mobile_no;
  if (lead.phone) frappePayload.phone = lead.phone;
  if (lead.organization) frappePayload.organization = lead.organization;
  if (lead.industry) frappePayload.industry = lead.industry;
  if (lead.territory) frappePayload.territory = lead.territory;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);

  try {
    let remoteName = lead.frappe_lead_name || '';

    if (!remoteName) {
      const filters = encodeURIComponent(JSON.stringify([['email', '=', lead.email]]));
      const lookupRes = await fetch(
        `${cfg.baseUrl}/api/resource/CRM%20Lead?filters=${filters}&fields=${encodeURIComponent(JSON.stringify(['name']))}&limit_page_length=1`,
        { method: 'GET', headers, signal: ctrl.signal }
      );
      if (lookupRes.ok) {
        const lookupJson = (await lookupRes.json().catch(() => null)) as { data?: Array<{ name?: string }> } | null;
        if (lookupJson?.data?.[0]?.name) {
          remoteName = lookupJson.data[0].name;
        }
      }
    }

    const endpoint = remoteName
      ? `${cfg.baseUrl}/api/resource/CRM%20Lead/${encodeURIComponent(remoteName)}`
      : `${cfg.baseUrl}/api/resource/CRM%20Lead`;

    const res = await fetch(endpoint, {
      method: remoteName ? 'PUT' : 'POST',
      headers,
      body: JSON.stringify(remoteName ? frappePayload : { doctype: 'CRM Lead', ...frappePayload }),
      signal: ctrl.signal,
    });

    const json = (await res.json().catch(() => ({}))) as { data?: { name?: string }; exception?: string; _server_messages?: string };
    if (!res.ok) {
      const errMsg = (json?.exception || `Frappe CRM HTTP ${res.status}`).slice(0, 300);
      db.prepare(`
        UPDATE crm_leads
        SET frappe_sync_status = 'failed', frappe_last_error = ?, updated_at = ?
        WHERE id = ?
      `).run(errMsg, new Date().toISOString(), leadId);
      return { ok: false, status: 'failed', error: errMsg };
    }

    const syncedName = json?.data?.name || remoteName || lead.naming_series;
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE crm_leads
      SET frappe_sync_status = 'synced',
          frappe_lead_name = ?,
          frappe_last_error = NULL,
          frappe_synced_at = ?,
          updated_at = ?
      WHERE id = ?
    `).run(syncedName, now, now, leadId);

    // Optional: attach interaction comment in Frappe CRM timeline (non-fatal)
    if (commentText) {
      fetch(`${cfg.baseUrl}/api/resource/Comment`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          comment_type: 'Comment',
          reference_doctype: 'CRM Lead',
          reference_name: syncedName,
          content: commentText.slice(0, 2000),
        }),
        signal: ctrl.signal,
      }).catch(() => {});
    }

    db.prepare(`
      INSERT INTO crm_lead_activities (id, lead_id, event_type, summary, details_json, actor, created_at)
      VALUES (?, ?, 'frappe_sync', ?, ?, 'frappe_crm', ?)
    `).run(
      crypto.randomUUID(),
      leadId,
      `Synced to Frappe CRM as ${syncedName}`,
      JSON.stringify({ remoteName: syncedName, mode: remoteName ? 'updated' : 'created' }),
      now
    );

    return { ok: true, status: 'synced', frappeLeadName: syncedName };
  } catch (err: any) {
    const errMsg = (err?.name === 'AbortError' ? 'Frappe CRM request timed out (8s).' : String(err?.message || err)).slice(0, 300);
    db.prepare(`
      UPDATE crm_leads
      SET frappe_sync_status = 'failed', frappe_last_error = ?, updated_at = ?
      WHERE id = ?
    `).run(errMsg, new Date().toISOString(), leadId);
    return { ok: false, status: 'failed', error: errMsg };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Capture or update a lead inside SQLite synchronously, then trigger
 * non-blocking Frappe CRM REST sync if credentials are configured.
 */
export function captureCrmLead(input: CrmLeadInput): { leadId: string; namingSeries: string } | null {
  try {
    ensureCrmSchema();
    const email = String(input.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) return null;

    const db = getDb();
    const now = new Date().toISOString();
    const { firstName, lastName, leadName } = splitName(input.fullName || email.split('@')[0]);
    const isAcademyLogin =
      input.eventType === 'academy_login' ||
      input.eventType === 'academy_signup' ||
      input.eventType === 'academy_google_login' ||
      input.eventType === 'academy_otp_login';

    const cleanPhone = input.phone && input.phone !== 'Not provided' ? String(input.phone).trim().slice(0, 40) : null;
    const cfg = getFrappeCrmConfig();
    const initialSyncState: CrmSyncStatus = cfg.enabled ? 'pending' : 'local_only';

    const existing = db.prepare(`SELECT * FROM crm_leads WHERE email = ?`).get(email) as unknown as LeadRow | undefined;

    let leadId: string;
    let namingSeries: string;

    if (!existing) {
      leadId = crypto.randomUUID();
      namingSeries = nextNamingSeries();
      db.prepare(`
        INSERT INTO crm_leads (
          id, naming_series, first_name, last_name, lead_name, email,
          mobile_no, phone, organization, industry, territory,
          source, sources_json, status,
          interest_service, budget_text, preferred_date, last_message,
          login_count, touchpoints_count, frappe_sync_status,
          created_at, updated_at, last_interaction_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
      `).run(
        leadId,
        namingSeries,
        firstName,
        lastName,
        leadName,
        email,
        cleanPhone,
        cleanPhone,
        input.organization ? String(input.organization).trim().slice(0, 120) : null,
        input.industry ? String(input.industry).trim().slice(0, 100) : null,
        input.territory ? String(input.territory).trim().slice(0, 100) : null,
        input.source,
        JSON.stringify([input.source]),
        input.interestService ? String(input.interestService).trim().slice(0, 160) : null,
        input.budgetText ? String(input.budgetText).trim().slice(0, 80) : null,
        input.preferredDate ? String(input.preferredDate).trim().slice(0, 40) : null,
        input.message ? String(input.message).trim().slice(0, 2500) : null,
        isAcademyLogin ? 1 : 0,
        initialSyncState,
        now,
        now,
        now
      );
    } else {
      leadId = existing.id;
      namingSeries = existing.naming_series;
      const mergedSources = Array.from(new Set([...safeParseArray(existing.sources_json), input.source]));
      const nextStatus: CrmLeadStatus =
        input.source === 'Contact Form' && existing.status === 'New' ? 'New' : existing.status;

      db.prepare(`
        UPDATE crm_leads
        SET first_name = ?,
            last_name = ?,
            lead_name = ?,
            mobile_no = COALESCE(?, mobile_no),
            phone = COALESCE(?, phone),
            organization = COALESCE(?, organization),
            industry = COALESCE(?, industry),
            territory = COALESCE(?, territory),
            source = ?,
            sources_json = ?,
            status = ?,
            interest_service = COALESCE(?, interest_service),
            budget_text = COALESCE(?, budget_text),
            preferred_date = COALESCE(?, preferred_date),
            last_message = COALESCE(?, last_message),
            login_count = login_count + ?,
            touchpoints_count = touchpoints_count + 1,
            frappe_sync_status = CASE WHEN ? THEN 'pending' ELSE frappe_sync_status END,
            updated_at = ?,
            last_interaction_at = ?
        WHERE id = ?
      `).run(
        input.fullName ? firstName : existing.first_name,
        input.fullName ? lastName : existing.last_name,
        input.fullName ? leadName : existing.lead_name,
        cleanPhone,
        cleanPhone,
        input.organization ? String(input.organization).trim().slice(0, 120) : null,
        input.industry ? String(input.industry).trim().slice(0, 100) : null,
        input.territory ? String(input.territory).trim().slice(0, 100) : null,
        input.source === 'Contact Form' ? 'Contact Form' : existing.source || input.source,
        JSON.stringify(mergedSources),
        nextStatus,
        input.interestService ? String(input.interestService).trim().slice(0, 160) : null,
        input.budgetText ? String(input.budgetText).trim().slice(0, 80) : null,
        input.preferredDate ? String(input.preferredDate).trim().slice(0, 40) : null,
        input.message ? String(input.message).trim().slice(0, 2500) : null,
        isAcademyLogin ? 1 : 0,
        cfg.enabled ? 1 : 0,
        now,
        now,
        leadId
      );
    }

    db.prepare(`
      INSERT INTO crm_lead_activities (id, lead_id, event_type, summary, details_json, actor, created_at)
      VALUES (?, ?, ?, ?, ?, 'website', ?)
    `).run(
      crypto.randomUUID(),
      leadId,
      input.eventType,
      String(input.summary).slice(0, 300),
      input.details ? JSON.stringify(input.details) : null,
      now
    );

    if (cfg.enabled) {
      const comment = `${input.source}: ${input.summary}${input.message ? `\n\n${input.message}` : ''}`;
      void syncLeadToFrappeCrm(leadId, comment);
    }

    return { leadId, namingSeries };
  } catch (err) {
    console.error('[crm] captureCrmLead error (non-fatal):', err);
    return null;
  }
}

export function registerCrmRoutes(app: Express) {
  ensureCrmSchema();

  app.get('/api/crm/status', (req: Request, res: Response) => {
    if (!requireAdmin(req, res)) return;
    ensureCrmSchema();
    const db = getDb();
    const cfg = getFrappeCrmConfig();

    const total = (db.prepare(`SELECT COUNT(*) AS cnt FROM crm_leads`).get() as { cnt: number }).cnt;
    const byStatusRows = db
      .prepare(`SELECT status, COUNT(*) AS cnt FROM crm_leads GROUP BY status`)
      .all() as Array<{ status: string; cnt: number }>;
    const bySourceRows = db
      .prepare(`SELECT source, COUNT(*) AS cnt FROM crm_leads GROUP BY source`)
      .all() as Array<{ source: string; cnt: number }>;
    const bySyncRows = db
      .prepare(`SELECT frappe_sync_status AS status, COUNT(*) AS cnt FROM crm_leads GROUP BY frappe_sync_status`)
      .all() as Array<{ status: string; cnt: number }>;

    const countsBySource = {
      quickQuery: 0,
      contactForm: 0,
      academy: 0,
    };
    const allSources = db.prepare(`SELECT sources_json FROM crm_leads`).all() as Array<{ sources_json: string }>;
    for (const r of allSources) {
      const list = safeParseArray(r.sources_json);
      if (list.includes('Quick Query Form')) countsBySource.quickQuery += 1;
      if (list.includes('Contact Form')) countsBySource.contactForm += 1;
      if (list.includes('MaVionix Academy')) countsBySource.academy += 1;
    }

    return res.json({
      frappeConfigured: cfg.enabled,
      frappeBaseUrl: cfg.enabled ? cfg.baseUrl : null,
      totalLeads: total,
      byStatus: Object.fromEntries(byStatusRows.map((r) => [r.status, r.cnt])),
      byPrimarySource: Object.fromEntries(bySourceRows.map((r) => [r.source, r.cnt])),
      bySourceTouchpoint: countsBySource,
      bySync: Object.fromEntries(bySyncRows.map((r) => [r.status, r.cnt])),
    });
  });

  app.get('/api/crm/leads/export.csv', (req: Request, res: Response) => {
    if (!requireAdmin(req, res)) return;
    ensureCrmSchema();
    const db = getDb();
    const rows = db
      .prepare(`SELECT * FROM crm_leads ORDER BY last_interaction_at DESC`)
      .all() as unknown as LeadRow[];

    const header = [
      'Lead ID',
      'Name',
      'Email',
      'Phone',
      'Organization',
      'Industry',
      'Primary Source',
      'All Sources',
      'Status',
      'Service / Topic',
      'Budget',
      'Preferred Date',
      'Academy Logins',
      'Touchpoints',
      'Frappe Sync Status',
      'Frappe Lead Name',
      'Last Message',
      'Created At',
      'Last Interaction At',
    ].join(',');

    const lines = rows.map((r) =>
      [
        r.naming_series,
        r.lead_name,
        r.email,
        r.mobile_no || '',
        r.organization || '',
        r.industry || '',
        r.source,
        safeParseArray(r.sources_json).join(' | '),
        r.status,
        r.interest_service || '',
        r.budget_text || '',
        r.preferred_date || '',
        r.login_count,
        r.touchpoints_count,
        r.frappe_sync_status,
        r.frappe_lead_name || '',
        r.last_message || '',
        r.created_at,
        r.last_interaction_at,
      ]
        .map(csvCell)
        .join(',')
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="mavionix-crm-leads.csv"');
    return res.send([header, ...lines].join('\n'));
  });

  app.get('/api/crm/leads', (req: Request, res: Response) => {
    if (!requireAdmin(req, res)) return;
    ensureCrmSchema();
    const db = getDb();
    const q = String(req.query.q || '').trim().toLowerCase();
    const statusFilter = String(req.query.status || '').trim();
    const sourceFilter = String(req.query.source || '').trim();
    const syncFilter = String(req.query.syncStatus || '').trim();

    let rows = db
      .prepare(`SELECT * FROM crm_leads ORDER BY last_interaction_at DESC LIMIT 500`)
      .all() as unknown as LeadRow[];

    if (statusFilter && statusFilter !== 'all') {
      rows = rows.filter((r) => r.status === statusFilter);
    }
    if (sourceFilter && sourceFilter !== 'all') {
      rows = rows.filter((r) => r.source === sourceFilter || safeParseArray(r.sources_json).includes(sourceFilter));
    }
    if (syncFilter && syncFilter !== 'all') {
      rows = rows.filter((r) => r.frappe_sync_status === syncFilter);
    }
    if (q) {
      rows = rows.filter(
        (r) =>
          r.lead_name.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q) ||
          (r.mobile_no || '').toLowerCase().includes(q) ||
          (r.organization || '').toLowerCase().includes(q) ||
          (r.interest_service || '').toLowerCase().includes(q) ||
          r.naming_series.toLowerCase().includes(q)
      );
    }

    return res.json({
      leads: rows.map(serializeLead),
      total: rows.length,
    });
  });

  app.get('/api/crm/leads/:id', (req: Request, res: Response) => {
    if (!requireAdmin(req, res)) return;
    ensureCrmSchema();
    const db = getDb();
    const lead = db.prepare(`SELECT * FROM crm_leads WHERE id = ?`).get(req.params.id) as unknown as LeadRow | undefined;
    if (!lead) return res.status(404).json({ error: 'CRM lead not found.' });

    const activities = db
      .prepare(`SELECT id, event_type, summary, details_json, actor, created_at FROM crm_lead_activities WHERE lead_id = ? ORDER BY created_at DESC LIMIT 100`)
      .all(lead.id) as Array<{
      id: string;
      event_type: string;
      summary: string;
      details_json: string | null;
      actor: string;
      created_at: string;
    }>;

    const notes = db
      .prepare(`SELECT id, author, body, created_at FROM crm_lead_notes WHERE lead_id = ? ORDER BY created_at DESC`)
      .all(lead.id) as Array<{ id: string; author: string; body: string; created_at: string }>;

    return res.json({
      lead: serializeLead(lead),
      activities: activities.map((a) => ({
        id: a.id,
        eventType: a.event_type,
        summary: a.summary,
        details: (() => {
          try {
            return a.details_json ? JSON.parse(a.details_json) : null;
          } catch {
            return null;
          }
        })(),
        actor: a.actor,
        createdAt: a.created_at,
      })),
      notes: notes.map((n) => ({
        id: n.id,
        author: n.author,
        body: n.body,
        createdAt: n.created_at,
      })),
    });
  });

  app.patch('/api/crm/leads/:id/status', (req: Request, res: Response) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    ensureCrmSchema();
    const nextStatus = String(req.body?.status || '').trim() as CrmLeadStatus;
    if (!(CRM_LEAD_STATUSES as readonly string[]).includes(nextStatus)) {
      return res.status(400).json({ error: 'Invalid CRM status.' });
    }
    const db = getDb();
    const lead = db.prepare(`SELECT * FROM crm_leads WHERE id = ?`).get(req.params.id) as unknown as LeadRow | undefined;
    if (!lead) return res.status(404).json({ error: 'CRM lead not found.' });

    const now = new Date().toISOString();
    const cfg = getFrappeCrmConfig();
    db.prepare(`UPDATE crm_leads SET status = ?, updated_at = ?, frappe_sync_status = CASE WHEN ? THEN 'pending' ELSE frappe_sync_status END WHERE id = ?`).run(
      nextStatus,
      now,
      cfg.enabled ? 1 : 0,
      lead.id
    );
    db.prepare(`
      INSERT INTO crm_lead_activities (id, lead_id, event_type, summary, details_json, actor, created_at)
      VALUES (?, ?, 'status_change', ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      lead.id,
      `Status changed from ${lead.status} to ${nextStatus}`,
      JSON.stringify({ from: lead.status, to: nextStatus }),
      admin.email,
      now
    );

    if (cfg.enabled) {
      void syncLeadToFrappeCrm(lead.id, `Status updated to ${nextStatus} by ${admin.email}`);
    }

    const updated = db.prepare(`SELECT * FROM crm_leads WHERE id = ?`).get(lead.id) as unknown as LeadRow;
    return res.json({ lead: serializeLead(updated) });
  });

  app.post('/api/crm/leads/:id/notes', (req: Request, res: Response) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    ensureCrmSchema();
    const body = String(req.body?.body || '').trim();
    if (body.length < 2 || body.length > 2000) {
      return res.status(400).json({ error: 'Note must be between 2 and 2000 characters.' });
    }
    const db = getDb();
    const lead = db.prepare(`SELECT id FROM crm_leads WHERE id = ?`).get(req.params.id) as { id: string } | undefined;
    if (!lead) return res.status(404).json({ error: 'CRM lead not found.' });

    const now = new Date().toISOString();
    const noteId = crypto.randomUUID();
    db.prepare(`INSERT INTO crm_lead_notes (id, lead_id, author, body, created_at) VALUES (?, ?, ?, ?, ?)`).run(
      noteId,
      lead.id,
      admin.name || admin.email,
      body,
      now
    );
    db.prepare(`
      INSERT INTO crm_lead_activities (id, lead_id, event_type, summary, details_json, actor, created_at)
      VALUES (?, ?, 'note_added', ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      lead.id,
      `Note added by ${admin.name || admin.email}`,
      JSON.stringify({ noteId }),
      admin.email,
      now
    );
    db.prepare(`UPDATE crm_leads SET updated_at = ? WHERE id = ?`).run(now, lead.id);

    if (getFrappeCrmConfig().enabled) {
      void syncLeadToFrappeCrm(lead.id, `Internal note (${admin.name || admin.email}): ${body}`);
    }

    return res.status(201).json({
      note: {
        id: noteId,
        author: admin.name || admin.email,
        body,
        createdAt: now,
      },
    });
  });

  app.post('/api/crm/leads/:id/sync', async (req: Request, res: Response) => {
    if (!requireAdmin(req, res)) return;
    const result = await syncLeadToFrappeCrm(req.params.id);
    return res.status(result.status === 'failed' ? 502 : 200).json(result);
  });

  app.post('/api/crm/sync-pending', async (req: Request, res: Response) => {
    if (!requireAdmin(req, res)) return;
    const cfg = getFrappeCrmConfig();
    if (!cfg.enabled) {
      return res.status(400).json({
        error: 'Frappe CRM credentials are not configured yet. Set FRAPPE_CRM_URL, FRAPPE_CRM_API_KEY, and FRAPPE_CRM_API_SECRET in .env.',
      });
    }
    const db = getDb();
    const pending = db
      .prepare(`SELECT id FROM crm_leads WHERE frappe_sync_status != 'synced' ORDER BY last_interaction_at DESC LIMIT 50`)
      .all() as Array<{ id: string }>;

    let synced = 0;
    let failed = 0;
    for (const row of pending) {
      const r = await syncLeadToFrappeCrm(row.id);
      if (r.ok) synced += 1;
      else failed += 1;
    }

    return res.json({ attempted: pending.length, synced, failed });
  });
}
