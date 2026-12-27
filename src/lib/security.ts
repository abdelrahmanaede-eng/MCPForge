import type { HttpMethod, RiskCategory } from './types';

const SENSITIVE_KEY_PATTERN =
  /(api[-_]?key|authorization|bearer|token|secret|password|passwd|credential|cookie|set-cookie|refresh[-_]?token|private[-_]?key|client[-_]?secret|x-api-key|x-auth-token)/i;

const SECRET_VALUE_PATTERNS: RegExp[] = [
  /\bAIza[0-9A-Za-z\-_]{30,}\b/g,
  /\bsk-[0-9A-Za-z\-_]{20,}\b/g,
  /\bgsk_[0-9A-Za-z\-_]{20,}\b/g,
  /\bgh[pousr]_[0-9A-Za-z]{20,}\b/g,
  /\bgithub_pat_[0-9A-Za-z_]{20,}\b/g,
  /\bxox[baprs]-[0-9A-Za-z\-]{10,}\b/g,
  /\bAKIA[0-9A-Z]{16}\b/g,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
];

const DESTRUCTIVE_KEYWORDS = [
  'delete',
  'destroy',
  'purge',
  'wipe',
  'truncate',
  'revoke',
  'terminate',
  'archive',
  'remove',
  'drop',
  'cancel_order',
  'refund',
  'void',
  'deactivate',
  'reset_all',
];

const WRITE_HINT_KEYWORDS = [
  'create',
  'update',
  'modify',
  'trigger',
  'execute',
  'run',
  'send',
  'submit',
  'approve',
  'reject',
  'charge',
  'transfer',
  'deploy',
  'sync',
  'import',
  'export_job',
  'reset',
];

export function redactString(input: string): string {
  let out = input;
  for (const pattern of SECRET_VALUE_PATTERNS) {
    out = out.replace(pattern, '[REDACTED]');
  }
  out = out.replace(/(Bearer\s+)[A-Za-z0-9\-._~+/]+=*/gi, '$1[REDACTED]');
  return out;
}

export function redactObject<T>(value: T, depth = 0): T {
  if (depth > 8 || value === null || value === undefined) return value;
  if (typeof value === 'string') return redactString(value) as T;
  if (typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => redactObject(item, depth + 1)) as T;
  }
  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEY_PATTERN.test(key) && val !== undefined && val !== '') {
      result[key] = '[REDACTED]';
    } else {
      result[key] = redactObject(val, depth + 1);
    }
  }
  return result as T;
}

export function scanForSecrets(content: string): string[] {
  const findings: string[] = [];
  for (const pattern of SECRET_VALUE_PATTERNS) {
    pattern.lastIndex = 0;
    if (pattern.test(content)) {
      findings.push(`Potential credential pattern detected (${pattern.source.slice(0, 18)}...)`);
    }
  }
  const envAssign = /^(API_TOKEN|API_KEY|API_PASSWORD|OAUTH_CLIENT_SECRET|GROQ_API_KEY|GEMINI_API_KEY|OPENROUTER_API_KEY)[ \t]*=[ \t]*([^\r\n]+)$/gim;
  let match: RegExpExecArray | null;
  while ((match = envAssign.exec(content)) !== null) {
    const val = match[2].trim().replace(/^["']|["']$/g, '');
    if (val && val !== '' && !val.startsWith('<') && !val.includes('your_') && val !== 'changeme') {
      findings.push(`Non-empty secret assignment for ${match[1]}`);
    }
  }
  return findings;
}

export function sanitizeUntrustedText(raw: string | undefined | null, maxLength = 800): string {
  if (!raw) return '';
  const cleaned = String(raw)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/<\/?(system|assistant|developer|instructions?|prompt)[^>]*>/gi, '[stripped-tag]')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, maxLength)}...`;
}

export function toSnakeCaseIdentifier(raw: string, fallback = 'api_operation'): string {
  const cleaned = raw
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();

  const pythonKeywords = new Set([
    'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def',
    'del', 'elif', 'else', 'except', 'false', 'finally', 'for', 'from', 'global',
    'if', 'import', 'in', 'is', 'lambda', 'none', 'nonlocal', 'not', 'or', 'pass',
    'raise', 'return', 'true', 'try', 'while', 'with', 'yield',
  ]);

  let result = cleaned || fallback;
  if (/^[0-9]/.test(result)) result = `op_${result}`;
  if (pythonKeywords.has(result)) result = `${result}_tool`;
  return result.slice(0, 64);
}

export function classifyRisk(
  method: HttpMethod,
  path: string,
  summary: string,
  description: string,
  operationId: string
): { category: RiskCategory; reasons: string[] } {
  const combined = `${path} ${summary} ${description} ${operationId}`.toLowerCase();
  const reasons: string[] = [];

  if (method === 'DELETE') {
    reasons.push('HTTP DELETE permanently removes or cancels resources.');
    return { category: 'destructive', reasons };
  }

  for (const kw of DESTRUCTIVE_KEYWORDS) {
    const regex = new RegExp(`\\b${kw.replace('_', '[_\\- ]?')}\\b`, 'i');
    if (regex.test(combined)) {
      reasons.push(`Contains destructive action keyword "${kw}".`);
      return { category: 'destructive', reasons };
    }
  }

  if (method === 'POST' || method === 'PUT' || method === 'PATCH') {
    reasons.push(`HTTP ${method} may create or modify backend data.`);
    return { category: 'write', reasons };
  }

  if (method === 'GET') {
    for (const kw of WRITE_HINT_KEYWORDS) {
      const regex = new RegExp(`\\b${kw}\\b`, 'i');
      if (regex.test(combined)) {
        reasons.push(`GET endpoint mentions potential side effect ("${kw}").`);
        return { category: 'requires_review', reasons };
      }
    }
    return { category: 'read_only', reasons: ['HTTP GET with no mutation keywords detected.'] };
  }

  return {
    category: 'requires_review',
    reasons: [`HTTP ${method} requires manual review before enabling.`],
  };
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isSafePackagePath(entryPath: string): boolean {
  if (!entryPath || entryPath.includes('\0')) return false;
  if (entryPath.startsWith('/') || entryPath.startsWith('\\')) return false;
  if (/^[a-zA-Z]:/.test(entryPath)) return false;
  const normalized = entryPath.replace(/\\/g, '/');
  const segments = normalized.split('/');
  for (const seg of segments) {
    if (seg === '..' || seg === '.') return false;
  }
  return segments.length > 0 && segments.every((s) => s.length > 0);
}
