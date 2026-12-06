/**
 * Raazi Platform — Anti-Bot & Automated Abuse Shield
 * Protects hospital forms and endpoints from automated spam, scrapers, and bot submissions.
 */

export const HONEYPOT_FIELD_NAME = 'raazi_patient_verification_token'

interface BotCheckOptions {
  honeypotValue?: string
  renderedAt?: number // timestamp in ms when the form was mounted
  minInteractionTimeMs?: number // minimum human threshold (default 1500ms)
  maxInteractionTimeMs?: number // maximum valid token age (default 24 hours)
}

/**
 * Validates whether a form submission was performed by an authentic human or a bot.
 */
export function validateHumanSubmission(options: BotCheckOptions): {
  isHuman: boolean
  reason?: 'HONEYPOT_FILLED' | 'SUBMISSION_TOO_FAST' | 'SESSION_EXPIRED' | 'MISSING_TIMESTAMP'
} {
  const {
    honeypotValue,
    renderedAt,
    minInteractionTimeMs = 1500,
    maxInteractionTimeMs = 24 * 60 * 60 * 1000,
  } = options

  // 1. Honeypot check: Bots routinely fill all discovered input fields
  if (honeypotValue && honeypotValue.trim().length > 0) {
    return { isHuman: false, reason: 'HONEYPOT_FILLED' }
  }

  // 2. Timestamp check: Submissions under 1.5 seconds indicate automated script filling
  if (renderedAt) {
    const elapsed = Date.now() - renderedAt

    if (elapsed < minInteractionTimeMs) {
      return { isHuman: false, reason: 'SUBMISSION_TOO_FAST' }
    }

    if (elapsed > maxInteractionTimeMs) {
      return { isHuman: false, reason: 'SESSION_EXPIRED' }
    }
  }

  return { isHuman: true }
}
