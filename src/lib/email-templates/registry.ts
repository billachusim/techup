import type { ComponentType } from 'react'
import {
  applicationReceived,
  newApplicationAdmin,
  matchUpdate,
  deliverableReviewed,
  talentApproved,
  profileSubmitted,
  talentSlackInvite,
  serviceOrderReceived,
  briefFollowup,
  serviceQuote,
  introRequestReceived,
  introRequestAdmin,
  introApproved,
  hiringRequestReceived,
  hiringRequestAdmin,
  hrMessage,
} from './marketplace'
import { adminApplicationsDigest, adminMorningDigest, adminWeeklyReport, orderPaidAdmin } from './admin'
import { studentWelcome, studentSlackNewLink, physicalClassRegistered, physicalClassAdmin, classUnlocked, studentWorkReviewed, graduateReviewRequest, certificateIssued, checkoutReminder, paymentConfirmed, orderConfirmed, classReminder, payLink, payLinkCancelled, balanceReminder, balancePaid } from './student'

export interface TemplateEntry {
  // Each template has its own props, so the registry can't name one props type
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: ComponentType<any>
  subject: string | ((data: Record<string, unknown>) => string)
  displayName?: string
  previewData?: Record<string, unknown>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

/**
 * Template registry — maps template names to their React Email components.
 * Import and register new templates here after creating them in this directory.
 *
 * Example:
 *   import { template as welcomeTemplate } from './welcome'
 *   // then add to TEMPLATES: 'welcome': welcomeTemplate
 */
export const TEMPLATES: Record<string, TemplateEntry> = {
  'application-received': applicationReceived,
  'new-application-admin': newApplicationAdmin,
  'match-update': matchUpdate,
  'talent-slack-invite': talentSlackInvite,
  'service-order-received': serviceOrderReceived,
  'brief-followup': briefFollowup,
  'service-quote': serviceQuote,
  'deliverable-reviewed': deliverableReviewed,
  'talent-approved': talentApproved,
  'profile-submitted': profileSubmitted,
  'intro-request-received': introRequestReceived,
  'intro-request-admin': introRequestAdmin,
  'intro-approved': introApproved,
  'hiring-request-received': hiringRequestReceived,
  'hiring-request-admin': hiringRequestAdmin,
  'hr-message': hrMessage,
  'student-welcome': studentWelcome,
  'student-slack-newlink': studentSlackNewLink,
  'physical-class-registered': physicalClassRegistered,
  'physical-class-admin': physicalClassAdmin,
  'class-unlocked': classUnlocked,
  'class-reminder': classReminder,
  'student-work-reviewed': studentWorkReviewed,
  'graduate-review-request': graduateReviewRequest,
  'certificate-issued': certificateIssued,
  'admin-morning-digest': adminMorningDigest,
  'admin-weekly-report': adminWeeklyReport,
  'admin-applications-digest': adminApplicationsDigest,
  'checkout-reminder': checkoutReminder,
  'payment-confirmed': paymentConfirmed,
  'order-confirmed': orderConfirmed,
  'pay-link': payLink,
  'pay-link-cancelled': payLinkCancelled,
  'order-paid-admin': orderPaidAdmin,
  'balance-reminder': balanceReminder,
  'balance-paid': balancePaid,
  // Add templates here as they are created, e.g.:
  // 'welcome': welcomeTemplate,
}
