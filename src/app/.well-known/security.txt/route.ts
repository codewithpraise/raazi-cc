import { NextResponse } from 'next/server'

const SECURITY_TXT_CONTENT = `# Raazi Hospital Rawalpindi — Vulnerability Disclosure Policy
# RFC 9116 Compliant Security Declaration

Contact: mailto:security@alkhidmatraazi.com
Contact: https://alkhidmatraazi.com/en/contact
Expires: 2027-10-01T00:00:00.000Z
Preferred-Languages: en, ur
Canonical: https://alkhidmatraazi.com/.well-known/security.txt
Policy: https://alkhidmatraazi.com/en/privacy
Acknowledgments: https://alkhidmatraazi.com/en/about
`

export async function GET() {
  return new NextResponse(SECURITY_TXT_CONTENT, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
