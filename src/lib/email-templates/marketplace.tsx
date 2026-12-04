import React from 'react'
import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'
import { SLACK_LINK } from '@/data/coursePrograms'
import { taskLabel } from '@/lib/task-bank'

const SITE = 'https://techfaculty.ng'
const SLACK_JOIN = SLACK_LINK

const Layout = ({ preview, title, children, cta, href }: { preview: string; title: string; children: React.ReactNode; cta?: string; href?: string }) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{preview}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>TECH FACULTY</Text>
        <Heading style={h1}>{title}</Heading>
        {children}
        {cta && href && <Button style={button} href={href}>{cta}</Button>}
        <Hr style={hr} />
        <Text style={footer}>
          Stay in good standing: follow us on <a href="https://www.linkedin.com/company/techfaculty">LinkedIn</a>, <a href="https://facebook.com/TechFacultyNG">Facebook</a>, <a href="https://www.instagram.com/techfacultyng/">Instagram</a>, <a href="https://www.tiktok.com/@thetechfaculty">TikTok</a>, <a href="https://www.youtube.com/@TheTechFaculty">YouTube</a> and <a href="https://x.com/TechFacultyNG">X</a> and add Tech Faculty to your LinkedIn profile.
        </Text>
        <Text style={footer}>Tech Faculty Talent Marketplace · Train, Certify and Employ</Text>
      </Container>
    </Body>
  </Html>
)

const hi = (name?: string) => (name ? `Hi ${name.split(' ')[0]},` : 'Hi there,')

// Bill, 27 Nov 2026: welcome emails carry a WhatsApp button with the same apply message,
// so applicants message us first and never miss their free entry task.
const WA = 'https://wa.me/2348068597140?text='
const waApplyHref = (name?: string, roleTitle?: string) =>
  WA +
  encodeURIComponent(
    roleTitle
      ? `Hello Tech Faculty, I want to apply for the ${roleTitle.replace(/\s*\((?:Women,\s*)?Pay per Task\)|\s*\(Commission\)/gi, '')} role.${name ? ` My name is ${name.split(' ')[0]}.` : ''}`
      : `Hello Tech Faculty, ${name ? `my name is ${name}. ` : ''}I just built my talent profile on the website. I have a question:`,
  )
const WhatsAppLine = ({ href }: { href: string }) => (
  <Text style={text}>
    Questions? <b>Message us on WhatsApp</b> (optional): <a href={href}>tap here</a>. Your tasks come on the website and on Tech Faculty Work.
  </Text>
)

// 1. Talent: application received
const ApplicationReceived = ({ name, roleTitle, company }: { name?: string; roleTitle?: string; company?: string }) => (
  <Layout preview={`We received your application for ${roleTitle ?? 'the role'}`} title="Application received" cta="Track your application" href={`${SITE}/talent/dashboard`}>
    <Text style={text}>{hi(name)}</Text>
    <Text style={text}>Thanks for applying for <b>{roleTitle ?? 'this role'}</b>{company ? ` with ${company}` : ''}. Our team reviews every application and matches talent on skills and profile strength.</Text>
    <Text style={text}>A complete profile and CV improves your chances. You'll hear from us by email or WhatsApp once there's an update.</Text>
    <WhatsAppLine href={waApplyHref(name, roleTitle)} />
  </Layout>
)

// 2. Staff: new application alert
const NewApplicationAdmin = ({ talentName, roleTitle, company }: { talentName?: string; roleTitle?: string; company?: string }) => (
  <Layout preview={`New application: ${roleTitle ?? 'role'}`} title="New application" cta="Review in admin" href={`${SITE}/admin/talent`}>
    <Text style={text}><b>{talentName ?? 'A talent'}</b> applied for <b>{roleTitle ?? 'a role'}</b>{company ? ` (${company})` : ''}.</Text>
  </Layout>
)

// 3. Talent: match status update
const STATUS_COPY: Record<string, { title: string; body: string }> = {
  approved: { title: "You've been matched to a project", body: 'Our matching system and team think you are a strong fit. Open your dashboard to accept or decline.' },
  accepted: { title: "You're selected for the project", body: 'Welcome to the team. Your work runs on the project channel on Tech Faculty Work, with WhatsApp as a backup. Your dashboard has the project links.' },
  trial: { title: 'Next step: your free entry task', body: 'You get a free entry task, sent to you on Tech Faculty Work the same day you join (no rush, do it at your own pace), then paid tasks. Submit your work there (a Google Drive link is fine), or reply to this email.' },
  trial_declined: { title: 'Update on your work trial', body: 'Thank you for the work you submitted. We have gone with other talent for this role this time. You stay in the Tech Faculty talent pool and we will match you to other roles that fit.' },
  assessment: { title: 'Next step: assessment', body: 'You have moved to the assessment stage. Our team will share the assessment on WhatsApp shortly.' },
  interview: { title: 'Next step: interview', body: 'You have moved to the interview stage. Our team will reach out on WhatsApp to schedule it.' },
  hired: { title: "Congratulations, you're hired", body: 'You are now working on this project. Your tasks, updates and check-ins happen on the project channel on Tech Faculty Work, with WhatsApp as a backup.' },
  slack_link: { title: 'Join your project chat', body: 'You have been selected for this project. Join the project channel on Tech Faculty Work with the button below to meet the team and get your first tasks.' },
}
type MatchUpdateProps = {
  name?: string; roleTitle?: string; company?: string; status?: string;
  assessmentUrl?: string | null; interviewUrl?: string | null; interviewChannel?: string | null; slackUrl?: string | null;
  projectSlackUrl?: string | null; groupUrl?: string | null;
  trialWorks?: number | null; trialDays?: number | null; trialDueAt?: string | null; trialBrief?: string | null;
  entryTasks?: { id: string; title: string; doneWhen?: string | null }[];
}
const trialLine = (works?: number | null, dueAt?: string | null) => {
  const n = works && works > 0 ? works : 1
  const what = n === 1 ? '1 piece of work' : `${n} pieces of work`
  const due = dueAt ? new Date(dueAt).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : null
  return `Please submit ${what}${due ? ` by ${due}` : ''}.`
}
const MatchUpdate = ({ name, roleTitle, company, status, assessmentUrl, interviewUrl, interviewChannel, slackUrl, projectSlackUrl, groupUrl, trialWorks, trialDueAt, trialBrief, entryTasks }: MatchUpdateProps) => {
  const c = STATUS_COPY[status ?? 'approved'] ?? STATUS_COPY.approved
  const via = interviewChannel === 'google_meet' ? 'Google Meet' : 'WhatsApp call'
  let body = c.body
  let cta = 'Open your dashboard'
  let href = `${SITE}/talent/dashboard`
  if (status === 'assessment' && assessmentUrl) {
    body = 'You have moved to the assessment stage. Open the assessment with the button below and complete it as soon as you can.'
    cta = 'Start the assessment'; href = assessmentUrl
  } else if (status === 'interview' && interviewUrl) {
    body = `You have moved to the interview stage. Pick a time that suits you with the button below. The interview is a ${via}.`
    cta = 'Book your interview'; href = interviewUrl
  } else if (status === 'slack_link' && slackUrl) {
    cta = 'Join the project chat'; href = slackUrl
  } else if (status === 'trial') {
    cta = 'Open the trial brief'
  } else if ((status === 'accepted' || status === 'hired') && projectSlackUrl) {
    cta = 'Open the project chat'; href = projectSlackUrl
  } else if (status === 'trial_declined') {
    cta = 'See other open roles'; href = `${SITE}/careers`
  }
  return (
    <Layout preview={c.title} title={c.title} cta={cta} href={href}>
      <Text style={text}>{hi(name)}</Text>
      <Text style={text}>Project: <b>{roleTitle ?? 'Project'}</b>{company ? ` · ${company}` : ''}</Text>
      <Text style={text}>{body}</Text>
      {status === 'trial' && <Text style={text}>{trialLine(trialWorks, trialDueAt)}</Text>}
      {status === 'trial' && trialBrief && <Text style={quote}>{trialBrief}</Text>}
      {(status === 'approved' || status === 'trial') && entryTasks && entryTasks.length > 0 && (
        <>
          <Text style={text}>Everyone starts with a free entry task, sent to you on Tech Faculty Work the same day you join (no rush, do it at your own pace), then paid tasks. These are the same tasks you see on your dashboard. Pick ONE:</Text>
          {entryTasks.map((t, i) => (
            <Text key={t.id} style={quote}>{`${i + 1}. ${taskLabel(t)}.${t.doneWhen ? ` Done when: ${t.doneWhen.replace(/\.\s*$/, '')}.` : ''}`}</Text>
          ))}
          <Text style={text}>Send your work in your Tech Faculty Work DM with Tech Faculty NG (a copy on WhatsApp is fine).</Text>
        </>
      )}
      {(status === 'accepted' || status === 'hired') && groupUrl && (
        <Text style={text}><a href={groupUrl} style={{ color: '#000000' }}>Join the project WhatsApp group</a> for backup and quick follow-ups.</Text>
      )}
      {slackUrl && status !== 'slack_link' && status !== 'trial_declined' && (
        <Text style={text}>
          <a href={slackUrl} style={{ color: '#000000' }}>Sign in to Tech Faculty Work</a> with your usual Tech Faculty account. Your tasks and updates come there.
        </Text>
      )}
      {status !== 'trial_declined' && <Text style={muted}>No task by the end of the day? Message your project manager on WhatsApp.</Text>}
    </Layout>
  )
}

// 4. Talent: work log reviewed
const DeliverableReviewed = ({ name, title, roleTitle, status, note }: { name?: string; title?: string; roleTitle?: string; status?: string; note?: string }) => (
  <Layout preview={`Your work was ${status === 'needs_changes' ? 'returned for changes' : 'reviewed'}`} title={status === 'needs_changes' ? 'Changes requested' : 'Work reviewed'} cta="Open Tech Faculty Work" href="https://work.techfaculty.ng">
    <Text style={text}>{hi(name)}</Text>
    <Text style={text}>Your work <b>{title ?? ''}</b> for <b>{roleTitle ?? 'the role'}</b> was {status === 'needs_changes' ? 'returned for changes. Send the improved version on Tech Faculty Work, by email or on WhatsApp' : 'reviewed'}.</Text>
    {note && <Text style={quote}>{note}</Text>}
  </Layout>
)

// 5. Talent: profile approved / Faculty ID
const TalentApproved = ({ name, facultyId }: { name?: string; facultyId?: string }) => (
  <Layout preview="You're now an approved Tech Faculty talent" title="You're an approved talent" cta="See open roles" href={`${SITE}/careers`}>
    <Text style={text}>{hi(name)}</Text>
    <Text style={text}>Your talent profile has been approved{facultyId ? <> and your Faculty ID is <b>{facultyId}</b></> : ''}. You can now be matched to client projects and apply to roles with one click.</Text>
  </Layout>
)

// 6. Talent: profile submitted / completed
const ProfileSubmitted = ({ name, strength, facultyId }: { name?: string; strength?: number; facultyId?: string }) => (
  <Layout preview="Your talent profile is in" title="Your profile is in" cta="Open your profile" href={`${SITE}/talent/profile`}>
    <Text style={text}>{hi(name)}</Text>
    <Text style={text}>
      Thanks for building your Tech Faculty talent profile{typeof strength === 'number' ? <> — it is <b>{strength}% complete</b></> : ''}. Your profile is approved and listed, and we match it to open projects on skills, availability and profile strength.
    </Text>
    {facultyId ? (
      <Text style={text}>Your Faculty ID is <b>{facultyId}</b>. Keep it for applications and certificates.</Text>
    ) : (
      <Text style={text}>Add your CV, skills, experience and availability: a fuller profile ranks higher in matches. You get a free entry task, sent to you on Tech Faculty Work the same day you join (no rush, do it at your own pace), then paid tasks; doing them well earns the Vetted badge. Tech Faculty students and alumni are vetted automatically and get priority matching in their field.</Text>
    )}
    <Text style={text}>
      Sign in to Tech Faculty Work, our team chat, with your usual Tech Faculty account. It is where we share updates, assessments and new paid tasks:{' '}
      <a href={SLACK_JOIN}>sign in to Tech Faculty Work</a>.
    </Text>
    <WhatsAppLine href={waApplyHref(name)} />
    <Text style={muted}>Next: browse open roles and apply with your profile.</Text>
  </Layout>
)

// 6b. Talent: sign in to Tech Faculty Work (daily sync, at most three reminders)
const TalentSlackInvite = ({ name, email, slackUrl, reminder, notice }: { name?: string; email?: string; slackUrl?: string; reminder?: boolean; notice?: string }) => (
  <Layout preview="Sign in to Tech Faculty Work" title={reminder ? 'Reminder: sign in to Tech Faculty Work' : 'Sign in to Tech Faculty Work'} cta="Open Tech Faculty Work" href={slackUrl ?? SLACK_JOIN}>
    <Text style={text}>{hi(name)}</Text>
    {notice && <Text style={text}><b>{notice}</b></Text>}
    <Text style={text}>
      Thanks for joining the Tech Faculty talent pool. Updates, assessments and new paid tasks, including our pay-per-task side hustles, are shared in Tech Faculty Work, our own team chat. Sign in with your usual Tech Faculty account.
    </Text>
    <Text style={text}>
      Please join with <b>{email ?? 'the email on your profile'}</b>, the same address you used on Tech Faculty, so we can add you to the talent channel automatically.
    </Text>
    <Text style={text}>
      Once you are in, you get a free entry task, sent to you on Tech Faculty Work the same day you join (no rush, do it at your own pace), then paid tasks. You can also see and choose tasks on your dashboard at techfaculty.ng/talent/dashboard.
    </Text>
    <Text style={muted}>Already joined with another email? Reply to this email and we will link it.</Text>
  </Layout>
)

// 6c. Client: service order received (/services)
const ServiceOrderReceived = ({ contactName, company, service, amount, payUrl }: { contactName?: string; company?: string; service?: string; amount?: string; payUrl?: string }) => (
  <Layout
    preview="We received your service order"
    title="Your order is in"
    cta={payUrl ? `Pay ${amount ?? 'now'}` : 'See all services'}
    href={payUrl ?? `${SITE}/services`}
  >
    <Text style={text}>{hi(contactName)}</Text>
    <Text style={text}>
      Thank you for ordering <b>{service ?? 'a service'}</b>{company ? <> for {company}</> : ''} from Tech Faculty.
    </Text>
    {payUrl ? (
      <Text style={text}>
        Your price is <b>{amount}</b>. If you have not paid yet, use the button below (card, bank transfer or USSD). As soon as payment lands, we assign the work and keep you updated until it is delivered.
      </Text>
    ) : (
      <Text style={text}>We will reply within one working day with a few quick questions and a clear price. You only pay once you have agreed the price.</Text>
    )}
    <Text style={muted}>Reply to this email or message us on WhatsApp if anything is urgent.</Text>
  </Layout>
)

// 6d. Client: gentle follow-up while a brief or quote is open
const BriefFollowup = ({ contactName, title, quoted, amount, payUrl }: { contactName?: string; title?: string; quoted?: boolean; amount?: string; payUrl?: string }) => (
  <Layout
    preview={quoted ? 'Your Tech Faculty quote is waiting' : 'Still need help with your request?'}
    title={quoted ? 'Your quote is waiting' : 'Still need this done?'}
    cta={quoted && payUrl ? 'Pay and start' : 'Reply to us'}
    href={quoted && payUrl ? payUrl : `${SITE}/services`}
  >
    <Text style={text}>{hi(contactName)}</Text>
    {quoted ? (
      <Text style={text}>
        Just checking in on our quote for <b>{title ?? 'your request'}</b>{amount ? <> ({amount})</> : ''}. Once you pay, we assign the work and start straight away. Reply if you would like to change anything.
      </Text>
    ) : (
      <Text style={text}>
        We are following up on <b>{title ?? 'your request'}</b>. Reply to this email with the details we asked for, or message us on WhatsApp, and we will send a clear price.
      </Text>
    )}
    <Text style={muted}>No longer needed? Just reply "stop" and we will close it.</Text>
  </Layout>
)

// 6e. Client: quote with a pay link
const ServiceQuote = ({ contactName, title, amount, note, payUrl }: { contactName?: string; title?: string; amount?: string; note?: string; payUrl?: string }) => (
  <Layout preview={`Your quote: ${amount ?? ''}`} title="Your quote from Tech Faculty" cta="Pay and start" href={payUrl ?? `${SITE}/services`}>
    <Text style={text}>{hi(contactName)}</Text>
    <Text style={text}>
      Here is our price for <b>{title ?? 'your request'}</b>: <b>{amount}</b>.
    </Text>
    {note ? <Text style={text}>{note}</Text> : null}
    <Text style={text}>Pay securely with card, bank transfer or USSD using the button below. As soon as payment lands, we assign the work and keep you updated until it is delivered.</Text>
    <Text style={muted}>Questions or changes? Reply to this email before paying.</Text>
  </Layout>
)

// 7. Client: introduction request received
const IntroRequestReceived = ({ requesterName, talentName }: { requesterName?: string; talentName?: string }) => (
  <Layout preview={`We received your request to meet ${talentName ?? 'our talent'}`} title="Introduction request received" cta="Browse more talent" href={`${SITE}/talent/pool`}>
    <Text style={text}>{hi(requesterName)}</Text>
    <Text style={text}>Thanks for your interest in <b>{talentName ?? 'our talent'}</b>. Our team reviews every request and handles the introduction personally on WhatsApp.</Text>
    <Text style={text}>You will hear from us within one working day with next steps, availability and a working arrangement.</Text>
    <Text style={muted}>Contact details and CVs of our talent stay private until an introduction is agreed.</Text>
  </Layout>
)

// 8. Staff: introduction request alert
const IntroRequestAdmin = ({ requesterName, requesterOrg, requesterContact, talentName, message }: { requesterName?: string; requesterOrg?: string; requesterContact?: string; talentName?: string; message?: string }) => (
  <Layout preview={`Intro request for ${talentName ?? 'a talent'}`} title="New introduction request" cta="Open admin" href={`${SITE}/admin/talent`}>
    <Text style={text}><b>{requesterName ?? 'Someone'}</b>{requesterOrg ? ` (${requesterOrg})` : ''} asked to be introduced to <b>{talentName ?? 'a talent'}</b>.</Text>
    <Text style={text}>Contact: <b>{requesterContact ?? 'not provided'}</b></Text>
    {message && <Text style={quote}>{message}</Text>}
  </Layout>
)

// 9. Client: introduction approved
const IntroApproved = ({ requesterName, talentName }: { requesterName?: string; talentName?: string }) => (
  <Layout preview={`Your introduction to ${talentName ?? 'our talent'} is approved`} title="Introduction approved" cta="See the profile" href={`${SITE}/talent/pool`}>
    <Text style={text}>{hi(requesterName)}</Text>
    <Text style={text}>Good news — your request to work with <b>{talentName ?? 'our talent'}</b> has been approved.</Text>
    <Text style={text}>A Tech Faculty project manager will open the introduction on WhatsApp, agree scope and timelines with you, and oversee delivery from start to finish.</Text>
    <Text style={muted}>Payments and working agreements are handled directly with our team on WhatsApp.</Text>
  </Layout>
)

// 10. Client: hiring request received
const HiringRequestReceived = ({ contactName, company, projectTitle }: { contactName?: string; company?: string; projectTitle?: string }) => (
  <Layout preview="We received your hiring request" title="Hiring request received" cta="Browse our talent" href={`${SITE}/talent/pool`}>
    <Text style={text}>{hi(contactName)}</Text>
    <Text style={text}>Thanks for telling us what {company ?? 'your business'} needs{projectTitle ? <>: <b>{projectTitle}</b></> : ''}.</Text>
    <Text style={text}>Our team reviews every brief and comes back within two working days with a shortlist of matched talent. A Tech Faculty project manager oversees the work end to end.</Text>
    <Text style={muted}>For a faster reply, send us the same details on WhatsApp.</Text>
  </Layout>
)

// 11. Staff: hiring request alert
const HiringRequestAdmin = ({ contactName, company, projectTitle, phone, email }: { contactName?: string; company?: string; projectTitle?: string; phone?: string; email?: string }) => (
  <Layout preview={`New hiring request from ${company ?? 'a business'}`} title="New hiring request" cta="Open admin" href={`${SITE}/admin/talent`}>
    <Text style={text}><b>{company ?? 'A business'}</b> needs: <b>{projectTitle ?? 'a project'}</b></Text>
    <Text style={text}>Contact: {contactName ?? 'not provided'} · {phone ?? ''} {email ? `· ${email}` : ''}</Text>
  </Layout>
)

export const profileSubmitted = { component: ProfileSubmitted, subject: 'Your Tech Faculty talent profile is in', displayName: 'Talent profile submitted', previewData: { name: 'Ada Obi', strength: 100, facultyId: 'TF-WD-OL-0926-0001' } } satisfies TemplateEntry
export const introRequestReceived = { component: IntroRequestReceived, subject: (d) => `We received your request to meet ${d.talentName ?? 'our talent'}`, displayName: 'Intro request received (client)', previewData: { requesterName: 'Chidi Okeke', talentName: 'Ada Obi' } } satisfies TemplateEntry
export const introRequestAdmin = { component: IntroRequestAdmin, subject: (d) => `Intro request for ${d.talentName ?? 'a talent'}`, displayName: 'Intro request (staff)', to: 'nachusim@gmail.com', previewData: { requesterName: 'Chidi Okeke', requesterOrg: 'Okeke Stores', requesterContact: '+2348000000000', talentName: 'Ada Obi', message: 'I need a website.' } } satisfies TemplateEntry
export const introApproved = { component: IntroApproved, subject: (d) => `Your introduction to ${d.talentName ?? 'our talent'} is approved`, displayName: 'Intro approved (client)', previewData: { requesterName: 'Chidi Okeke', talentName: 'Ada Obi' } } satisfies TemplateEntry
export const hiringRequestReceived = { component: HiringRequestReceived, subject: 'We received your hiring request', displayName: 'Hiring request received (client)', previewData: { contactName: 'Chidi Okeke', company: 'Okeke Stores', projectTitle: 'Online ordering website' } } satisfies TemplateEntry
export const hiringRequestAdmin = { component: HiringRequestAdmin, subject: (d) => `New hiring request: ${d.company ?? 'a business'}`, displayName: 'Hiring request (staff)', to: 'nachusim@gmail.com', previewData: { contactName: 'Chidi Okeke', company: 'Okeke Stores', projectTitle: 'Online ordering website', phone: '+2348000000000', email: 'chidi@example.com' } } satisfies TemplateEntry


export const applicationReceived = { component: ApplicationReceived, subject: (d) => `Application received: ${d.roleTitle ?? 'your role'}`, displayName: 'Application received', previewData: { name: 'Ada Obi', roleTitle: 'Frontend Developer', company: 'Tech Faculty' } } satisfies TemplateEntry
export const newApplicationAdmin = { component: NewApplicationAdmin, subject: (d) => `New application: ${d.roleTitle ?? 'role'}`, displayName: 'New application (staff)', to: 'nachusim@gmail.com', previewData: { talentName: 'Ada Obi', roleTitle: 'Frontend Developer', company: 'Tech Faculty' } } satisfies TemplateEntry
export const matchUpdate = { component: MatchUpdate, subject: (d) => `${(STATUS_COPY[d.status as string] ?? STATUS_COPY.approved).title}: ${d.roleTitle ?? 'project'}`, displayName: 'Match / selection update', previewData: { name: 'Ada Obi', roleTitle: 'Tech Faculty Store', company: 'Tech Faculty', status: 'accepted' } } satisfies TemplateEntry
export const deliverableReviewed = { component: DeliverableReviewed, subject: (d) => (d.status === 'needs_changes' ? 'Changes requested on your work' : 'Your work was reviewed'), displayName: 'Trial work reviewed', previewData: { name: 'Ada Obi', title: 'Product page UI', roleTitle: 'Tech Faculty Store', status: 'reviewed', note: 'Great work.' } } satisfies TemplateEntry
export const talentSlackInvite = { component: TalentSlackInvite, subject: (d) => (d.notice ? 'We have moved to Tech Faculty Work' : d.reminder ? 'Reminder: sign in to Tech Faculty Work' : 'Sign in to Tech Faculty Work'), displayName: 'Talent: sign in to Tech Faculty Work', previewData: { name: 'Ada Obi', email: 'ada@example.com', reminder: false } } satisfies TemplateEntry
export const serviceOrderReceived = { component: ServiceOrderReceived, subject: (d) => `We received your order: ${d.service ?? 'service'}`, displayName: 'Service order received (client)', previewData: { contactName: 'Chidi Okeke', company: 'Okeke Stores', service: 'AI Video Creation', amount: '₦22,500', payUrl: 'https://techfaculty.ng' } } satisfies TemplateEntry
export const briefFollowup = { component: BriefFollowup, subject: (d) => (d.quoted ? `Your quote is waiting: ${d.title ?? 'your request'}` : `Following up: ${d.title ?? 'your request'}`), displayName: 'Brief / quote follow-up (client)', previewData: { contactName: 'Chidi Okeke', title: 'Online ordering website', quoted: true, amount: '₦20,000', payUrl: 'https://techfaculty.ng' } } satisfies TemplateEntry
export const serviceQuote = { component: ServiceQuote, subject: (d) => `Your quote: ${d.title ?? 'your request'} (${d.amount ?? ''})`, displayName: 'Service quote with pay link (client)', previewData: { contactName: 'Chidi Okeke', title: 'Online ordering website', amount: '₦20,000', note: 'Includes up to 20 products and WhatsApp ordering.', payUrl: 'https://techfaculty.ng' } } satisfies TemplateEntry
export const talentApproved = { component: TalentApproved, subject: "You're an approved Tech Faculty talent", displayName: 'Talent approved', previewData: { name: 'Ada Obi', facultyId: 'TF-WD-OL-0926-0001' } } satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' }
const container = { padding: '28px 24px', maxWidth: '560px' }
const brand = { fontSize: '12px', letterSpacing: '2px', fontWeight: 700, color: '#000000', margin: '0 0 16px' }
const h1 = { fontSize: '22px', fontWeight: 700, color: '#000000', margin: '0 0 16px' }
const text = { fontSize: '15px', lineHeight: '24px', color: '#333333', margin: '0 0 14px' }
const muted = { fontSize: '13px', lineHeight: '20px', color: '#777777', margin: '0 0 14px' }
const quote = { fontSize: '14px', lineHeight: '22px', color: '#333333', borderLeft: '3px solid #000000', paddingLeft: '12px', margin: '0 0 14px' }
const button = { backgroundColor: '#000000', color: '#ffffff', padding: '12px 20px', borderRadius: '6px', fontSize: '14px', fontWeight: 600, textDecoration: 'none', display: 'inline-block', margin: '8px 0' }
const hr = { borderColor: '#eeeeee', margin: '28px 0 12px' }
const footer = { fontSize: '12px', color: '#999999', margin: 0 }

// HR automation messages (interview, assessment, offer, decline, reminder).
// Subject and body come from the editable templates in /admin/talent.
const HrMessage = ({ title, body }: { title?: string; body?: string }) => (
  <Layout preview={title ?? 'Update from Tech Faculty'} title={title ?? 'Update from Tech Faculty'}>
    {(body ?? '').split(/\n{2,}/).map((para, i) => (
      <Text key={i} style={{ ...text, whiteSpace: 'pre-line' }}>{para}</Text>
    ))}
  </Layout>
)
export const hrMessage = { component: HrMessage, subject: (d) => String(d.subject ?? 'Update from Tech Faculty'), displayName: 'HR automation message', previewData: { subject: 'Interview invite: Frontend Developer', title: 'Interview invite: Frontend Developer', body: 'Hi Ada,\n\nPlease book a time here: https://cal.com/techfaculty' } } satisfies TemplateEntry
