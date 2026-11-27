import * as React from 'react'
import { render } from '@react-email/render'
import { EmailAPIError, sendLovableEmail } from '@lovable.dev/email-js'
import { TEMPLATES } from './registry'

// Server-only: reads LOVABLE_API_KEY. Never import from client components.

// Configuration baked in at scaffold time
const SITE_NAME = "Tech Faculty"
// SENDER_DOMAIN is the verified sender subdomain FQDN (e.g., "notify.example.com").
// It MUST match the subdomain delegated to Lovable's nameservers. NEVER use the root domain.
const SENDER_DOMAIN = "alerts.techfaculty.ng"
// FROM_DOMAIN is the domain shown in the From: header (e.g., "example.com").
// Can be the root domain when display_from_root is enabled — this is cosmetic only.
const FROM_DOMAIN = "alerts.techfaculty.ng"

export type SendTemplateEmailResult =
  | { sent: true }
  | { sent: false; reason: 'recipient_suppressed' }

/**
 * Staff notifications held for the 07:00 morning digest instead of sent one by one
 * (Bill, 27 Nov 2026: save the email quota). Emails to users, talent and clients are
 * never held.
 */
export const HELD_FOR_DIGEST = new Set([
  'hiring-request-admin',
  'intro-request-admin',
  'new-application-admin',
  'order-paid-admin',
])

export interface SendTemplateEmailOptions {
  templateData?: Record<string, unknown>
  /** Dedupes retries of the same logical send; defaults to a random UUID (no dedupe). */
  idempotencyKey?: string
  replyTo?: string
}

/**
 * Renders a registered template and sends it through Lovable's managed email
 * API. Suppression, retries, and rate limits are enforced by Lovable
 * server-side. A suppressed recipient is an expected outcome
 * ({ sent: false }); any other failure throws — EmailAPIError exposes
 * .code and .status for branching.
 */
export async function sendTemplateEmail(
  templateName: string,
  to: string,
  options: SendTemplateEmailOptions = {}
): Promise<SendTemplateEmailResult> {
  const template = TEMPLATES[templateName]
  if (!template) {
    throw new Error(
      `Template '${templateName}' not found. Available: ${Object.keys(TEMPLATES).join(', ')}`
    )
  }

  // Template-level `to` takes precedence — notification templates always
  // send to their fixed address.
  const recipient = template.to || to
  if (!recipient) {
    throw new Error('Recipient is required (the template defines no fixed recipient)')
  }

  const templateData = options.templateData ?? {}
  const element = React.createElement(template.component, templateData)
  const html = await render(element)
  const text = await render(element, { plainText: true })
  const subject =
    typeof template.subject === 'function'
      ? template.subject(templateData)
      : template.subject

  const idempotencyKey = options.idempotencyKey || crypto.randomUUID()

  if (HELD_FOR_DIGEST.has(templateName)) {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    // admin_email_queue is new and not in the generated types yet.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabaseAdmin as any)
      .from('admin_email_queue')
      .insert({ template: templateName, subject, body_text: text.slice(0, 1500) })
    if (!error) return { sent: true }
    console.warn('could not hold staff email for the digest, sending now', templateName, error.message)
  }

  const apiKey = process.env['LOVABLE_API_KEY']
  if (!apiKey) {
    throw new Error('LOVABLE_API_KEY is not configured')
  }

  // Lovable is the main sender (Bill, 25 Nov 2026). Resend is only an overflow
  // backup: used when Lovable refuses a send (for example its email limit) and
  // only if RESEND_API_KEY is set (free plan: 3,000 a month, 100 a day).
  try {
    await withRateLimitRetry(() => sendLovableEmail(
      {
        to: recipient,
        from: `${SITE_NAME} <noreply@${FROM_DOMAIN}>`,
        sender_domain: SENDER_DOMAIN,
        subject,
        html,
        text,
        purpose: 'transactional',
        label: templateName,
        idempotency_key: idempotencyKey,
        reply_to: options.replyTo,
      },
      { apiKey, sendUrl: process.env['LOVABLE_SEND_URL'] }
    ))
  } catch (error) {
    if (error instanceof EmailAPIError && error.code === 'recipient_suppressed') {
      return { sent: false, reason: 'recipient_suppressed' }
    }
    if (process.env['RESEND_API_KEY']) {
      const viaResend = await sendViaResend({ to: recipient, subject, html, text, replyTo: options.replyTo, idempotencyKey, label: templateName })
      if (viaResend) {
        console.warn('lovable email failed, sent via Resend backup', templateName, (error as Error).message)
        return { sent: true }
      }
    }
    throw error
  }

  return { sent: true }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * Lovable's email service limits bursts per hour (HTTP 429 "rate_limited").
 * Bulk sends (for example HR mailing many talent at once) hit it after ~80 quick
 * sends. Wait the time the service asks for (capped) and try again, so a burst
 * slows down instead of dropping emails.
 */
export async function withRateLimitRetry<T>(fn: () => Promise<T>, attempts = 4, maxWaitMs = 20_000): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await fn()
    } catch (error) {
      const rateLimited =
        error instanceof EmailAPIError && (error.status === 429 || error.code === 'rate_limited')
      if (!rateLimited || i >= attempts) throw error
      const askedMs = ((error as EmailAPIError).retryAfterSeconds ?? 0) * 1000
      await sleep(Math.min(maxWaitMs, Math.max(2_000 * i, askedMs)))
    }
  }
}

// From address on the Resend-verified root domain.
const RESEND_FROM = `${SITE_NAME} <noreply@techfaculty.ng>`

/** Backup sender through Resend's HTTP API. Returns false (never throws). */
export async function sendViaResend(msg: {
  to: string
  subject: string
  html: string
  text: string
  replyTo?: string
  idempotencyKey: string
  label: string
}): Promise<boolean> {
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env['RESEND_API_KEY']}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': msg.idempotencyKey,
      },
      body: JSON.stringify({
        from: RESEND_FROM,
        to: [msg.to],
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
        reply_to: msg.replyTo,
        tags: [{ name: 'template', value: msg.label.replace(/[^A-Za-z0-9_-]/g, '_') }],
      }),
    })
    if (res.ok) return true
    console.warn('resend backup send failed', msg.label, res.status)
    return false
  } catch (e) {
    console.warn('resend backup send error', msg.label, (e as Error).message)
    return false
  }
}
