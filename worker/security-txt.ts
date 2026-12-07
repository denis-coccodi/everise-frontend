// /.well-known/security.txt (RFC 9116): where to report a vulnerability.
// Reports go to GitHub's private vulnerability reporting on either
// repository, so no email address is published.

export const SECURITY_TXT_PATH = '/.well-known/security.txt';

const DAY_MS = 24 * 60 * 60 * 1000;
// The RFC wants Expires less than a year ahead. The file is written on each
// request, so it never runs out; the day is kept whole so caches agree.
const VALID_DAYS = 360;

export function securityTxt(siteUrl: string, now: number): string {
  const expires = new Date(Math.floor(now / DAY_MS) * DAY_MS + VALID_DAYS * DAY_MS);
  return [
    '# How to report a security problem in Everise (everise.dev).',
    '# The website and its Worker:',
    'Contact: https://github.com/denis-coccodi/everise-frontend/security/advisories/new',
    '# The API (/api):',
    'Contact: https://github.com/denis-coccodi/everise-backend/security/advisories/new',
    `Expires: ${expires.toISOString().replace('.000Z', 'Z')}`,
    'Preferred-Languages: en',
    `Canonical: ${siteUrl}${SECURITY_TXT_PATH}`,
    '',
  ].join('\n');
}
