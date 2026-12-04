import React from 'react'
import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'
import { followupEmail } from '@/lib/lead-followups'

const SITE = 'https://techfaculty.ng'
const WHATSAPP = 'https://wa.me/2348068597140'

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
          Stay in good standing: follow us on <a href="https://www.linkedin.com/company/techfaculty">LinkedIn</a>, <a href="https://facebook.com/TechFacultyNG">Facebook</a>, <a href="https://www.instagram.com/techfacultyng/">Instagram</a>, <a href="https://www.tiktok.com/@thetechfaculty">TikTok</a>, <a href="https://www.youtube.com/@TheTechFaculty">YouTube</a> and <a href="https://x.com/TechFacultyNG">X</a>, add Tech Faculty to your LinkedIn profile, and leave an honest Google review for your centre (the link is on your <a href="https://techfaculty.ng/dashboard">dashboard</a>).
        </Text>
        <Text style={footer}>Tech Faculty · Train, Certify and Employ</Text>
      </Container>
    </Body>
  </Html>
)

const hi = (name?: string) => (name ? `Hi ${name.split(' ')[0]},` : 'Hi there,')

// 1. Student: enrolment welcome + Faculty ID + Slack
const StudentWelcome = ({ name, facultyId, programme, channel, slackUrl, learningMode }: { name?: string; facultyId?: string; programme?: string; channel?: string; slackUrl?: string; learningMode?: string }) => (
  <Layout preview={`Welcome to ${programme ?? 'Tech Faculty'}`} title="Welcome to Tech Faculty" cta="Open your student dashboard" href={`${SITE}/dashboard`}>
    <Text style={text}>{hi(name)}</Text>
    <Text style={text}>You are enrolled in <b>{programme ?? 'your programme'}</b>{learningMode ? ` (${learningMode})` : ''}.</Text>
    {facultyId && <Text style={text}>Your Faculty ID is <b>{facultyId}</b>. Keep it — you need it for classes, assignments and your certificate.</Text>}
    <Text style={text}>Your dashboard shows your next class, the topics to study, your class notes and where to submit each class&apos;s assignment.</Text>
    {channel && (
      <Text style={text}>
        Your class group on Tech Faculty Work is <b>#{channel}</b>. That is where class briefings, notes and questions live.
      </Text>
    )}
    {slackUrl && <Text style={text}><a href={slackUrl} style={link}>Sign in to Tech Faculty Work</a> with this same email address so we can add you to your class group automatically.</Text>}
    <Text style={muted}>Questions about payment, classes or your centre? Reply to this email or message us on WhatsApp.</Text>
  </Layout>
)

// 1b. Student: one-off new Slack link (old invite expired, 30 Nov 2026)
const StudentSlackNewLink = ({ name, email, slackUrl }: { name?: string; email?: string; slackUrl?: string }) => (
  <Layout preview="We have moved to Tech Faculty Work" title="We have moved to Tech Faculty Work" cta="Open Tech Faculty Work" href={slackUrl ?? `${SITE}/slack`}>
    <Text style={text}>{hi(name)}</Text>
    <Text style={text}><b>We have moved to Tech Faculty Work, our own team chat. Sign in with your usual Tech Faculty account.</b></Text>
    <Text style={text}>Please join with <b>{email ?? 'the email on your profile'}</b>, the same address you used on Tech Faculty, so we can add you to your class group automatically.</Text>
    <Text style={muted}>Already joined with another email? Reply to this email and we will link it.</Text>
  </Layout>
)
export const studentSlackNewLink = { component: StudentSlackNewLink, subject: 'New link: sign in to Tech Faculty Work', displayName: 'Student: new Slack link', previewData: { name: 'Ada Obi', email: 'ada@example.com', slackUrl: 'https://techfaculty.ng/slack' } } satisfies TemplateEntry

// 1c. Physical classes pre-registration (Bill, 1 Dec 2026): sent by the site itself.
const PhysicalClassRegistered = ({ name, course, centre, groupUrl, price, communityUrl, deptGroupUrl, deptName }: { name?: string; course?: string; centre?: string; groupUrl?: string; price?: string; communityUrl?: string; deptGroupUrl?: string; deptName?: string }) => (
  <Layout preview={`You're pre-registered for physical classes in ${centre ?? 'your centre'}`} title="You're pre-registered for physical classes" cta="Join the WhatsApp group" href={groupUrl ?? 'https://chat.whatsapp.com/C11MoicGernLS5dYqnhcbj'}>
    <Text style={text}>{hi(name)}</Text>
    <Text style={text}>Thank you for pre-registering for <b>{course ?? 'physical classes'}</b> at our <b>{centre ?? 'centre'}</b>{price ? ` (${price})` : ''}.</Text>
    <Text style={text}>Our team will contact you on WhatsApp or email within one working day with the class days, your start date and how to pay. Nothing is charged online, and you can pay in two parts.</Text>
    <Text style={text}>Please join our WhatsApp groups so you get class updates and meet your classmates: first the <a href={communityUrl ?? 'https://chat.whatsapp.com/C11MoicGernLS5dYqnhcbj'}>Tech Faculty community</a>, then your centre group (button below){deptGroupUrl ? <>, then the <a href={deptGroupUrl}>{deptName ?? 'department'} group</a></> : null}.</Text>
    <Text style={muted}>Questions? Reply to this email or message us on WhatsApp: <a href={WHATSAPP}>0806 859 7140</a>.</Text>
  </Layout>
)
export const physicalClassRegistered = { component: PhysicalClassRegistered, subject: (d) => `Pre-registered: physical classes in ${d.centre ?? 'your centre'}`, displayName: 'Physical classes pre-registration (student)', previewData: { name: 'Ada Obi', course: 'Cybersecurity', centre: 'Nnewi', price: '₦300,000', groupUrl: 'https://chat.whatsapp.com/C11MoicGernLS5dYqnhcbj' } } satisfies TemplateEntry

const PhysicalClassAdmin = ({ name, phone, email, course, centre }: { name?: string; phone?: string; email?: string; course?: string; centre?: string }) => (
  <Layout preview={`New physical class pre-registration: ${centre ?? ''}`} title="New physical class pre-registration">
    <Text style={text}><b>{name ?? 'Someone'}</b> pre-registered for <b>{course ?? 'a course'}</b> at <b>{centre ?? 'a centre'}</b>.</Text>
    <Text style={text}>WhatsApp: {phone ?? '-'}<br />Email: {email ?? '-'}</Text>
    <Text style={muted}>Miss Claire / students desk: contact them, add them to the centre&apos;s WhatsApp group and the community, and give the centre&apos;s lead tutor a heads-up. The lead is in /admin/leads (interest physical_class).</Text>
  </Layout>
)
export const physicalClassAdmin = { component: PhysicalClassAdmin, subject: (d) => `Physical class pre-registration: ${d.centre ?? ''} (${d.course ?? ''})`, displayName: 'Physical classes pre-registration (staff)', to: 'thetechfaculty@gmail.com', previewData: { name: 'Ada Obi', phone: '+2348000000000', email: 'ada@example.com', course: 'Cybersecurity', centre: 'Nnewi' } } satisfies TemplateEntry

// 2. Student: next class unlocked
const ClassUnlocked = ({ name, classTitle, programme, classNumber, date, videos, task }: { name?: string; classTitle?: string; programme?: string; classNumber?: number; date?: string; videos?: { title: string; url: string }[]; task?: string | null }) => (
  <Layout preview={`Next class: ${classTitle ?? 'your next topic'}`} title="Your next class is ready" cta="Open your class" href={`${SITE}/dashboard`}>
    <Text style={text}>{hi(name)}</Text>
    <Text style={text}>{classNumber ? `Class ${classNumber}` : 'Your next class'} of <b>{programme ?? 'your programme'}</b>: <b>{classTitle ?? 'your next topic'}</b>{date ? ` · ${date}` : ''}.</Text>
    {videos && videos.length > 0 && (
      <Text style={text}>
        <b>Class videos:</b>
        {videos.map((v) => (
          <span key={v.url}><br />• <a href={v.url} style={link}>{v.title}</a></span>
        ))}
      </Text>
    )}
    {task?.trim() ? <Text style={text}><b>Your assignment:</b> {task.trim()}</Text> : null}
    <Text style={text}>{task?.trim() ? 'Submit your assignment on your dashboard when you are done. The AI tutor marks it in a few minutes, and when it passes your next class unlocks.' : 'Your notes, reading list and the assignment for this class are on your dashboard. Submit your assignment there when you are done so it counts toward your certificate.'}</Text>
  </Layout>
)

// 3. Student: assignment reviewed
const StudentWorkReviewed = ({ name, title, status, note, score, byAi }: { name?: string; title?: string; status?: string; note?: string; score?: number; byAi?: boolean }) => (
  <Layout preview={status === 'needs_changes' ? 'Changes requested on your assignment' : 'Your assignment was reviewed'} title={status === 'needs_changes' ? 'Changes requested' : 'Assignment reviewed'} cta="See your progress" href={`${SITE}/dashboard`}>
    <Text style={text}>{hi(name)}</Text>
    <Text style={text}>Your assignment <b>{title ?? ''}</b> was {status === 'needs_changes' ? 'returned for changes' : 'reviewed and accepted'}{typeof score === 'number' ? ` with a score of ${score}%` : ''}.</Text>
    {note && <Text style={quote}>{note}</Text>}
    {byAi && <Text style={muted}>This first review was written by the Tech Faculty AI tutor. Your tutor can still adjust it; if they do, you&apos;ll get another email.</Text>}
    <Text style={muted}>Every accepted assignment moves you closer to your assessment and certificate.</Text>
  </Layout>
)

// 3b. Student: reminder the day a scheduled class is coming up (src/lib/class-reminders.server.ts)
const ClassReminder = ({ name, classTitle, courseName, when, durationMinutes }: { name?: string; classTitle?: string; courseName?: string; when?: string; durationMinutes?: number }) => (
  <Layout preview={`Class reminder: ${classTitle ?? 'your next class'}${when ? `, ${when}` : ''}`} title="Your class is coming up" cta="Open your dashboard" href={`${SITE}/dashboard`}>
    <Text style={text}>{hi(name)}</Text>
    <Text style={text}>A quick reminder: <b>{classTitle ?? 'your next class'}</b>{courseName ? <> ({courseName})</> : null} starts <b>{when ?? 'soon'}</b>{durationMinutes ? ` and runs about ${durationMinutes} minutes` : ''}.</Text>
    <Text style={text}>Your notes and the class link are on your dashboard. Please join on time.</Text>
    <Text style={muted}>Can&apos;t make it? Reply to this email or <a href={WHATSAPP} style={link}>message us on WhatsApp</a>.</Text>
  </Layout>
)

// 4. Graduate: ask for a Google review once their certificate is issued
const GraduateReviewRequest = ({ name, courseName, reviewUrl }: { name?: string; courseName?: string; reviewUrl?: string }) => (
  <Layout preview="Congratulations on your certificate" title="Congratulations, graduate!" cta="Leave a Google review" href={reviewUrl}>
    <Text style={text}>{hi(name)}</Text>
    <Text style={text}>Your certificate{courseName ? <> for <b>{courseName}</b></> : null} has been issued. Well done, you earned it.</Text>
    <Text style={text}>Would you take a minute to tell others about your time at Tech Faculty NG? A short Google review helps the next student find us and decide with confidence.</Text>
    <Text style={muted}>Thank you for learning with us. We are proud of you and glad to stay in touch.</Text>
  </Layout>
)

// 7. Lead: follow-up sequence after an enquiry (copy in src/lib/lead-followups.ts)
const LeadFollowUp = ({ name, interest, step, unsubscribeUrl }: { name?: string; interest?: string; step?: number; unsubscribeUrl?: string }) => {
  const email = followupEmail(interest ?? 'general', step ?? 0) ?? followupEmail('general', 0)!
  return (
    <Layout preview={email.preview} title={email.title} cta={email.cta} href={email.href}>
      <Text style={text}>{hi(name)}</Text>
      {email.paragraphs.map((p) => (
        <Text key={p} style={text}>{p}</Text>
      ))}
      <Text style={muted}>Questions? Reply to this email or <a href={WHATSAPP} style={link}>message us on WhatsApp</a>.</Text>
      {unsubscribeUrl && (
        <Text style={muted}>You are getting this because you contacted Tech Faculty NG. <a href={unsubscribeUrl} style={link}>Stop these emails</a>.</Text>
      )}
    </Layout>
  )
}

export const studentWelcome = {
  component: StudentWelcome,
  subject: (d) => `Welcome to ${d.programme ?? 'Tech Faculty'} — your Faculty ID and class group`,
  displayName: 'Student enrolment welcome',
  previewData: { name: 'Ada Obi', facultyId: 'TF-WEBDEV-ONL-0926-0001', programme: 'AI for Full-Stack Web Development', channel: 'course-ai-web-dev', slackUrl: 'https://tech-faculty.slack.com', learningMode: 'Hybrid Mode' },
} satisfies TemplateEntry

export const classUnlocked = {
  component: ClassUnlocked,
  subject: (d) => `Next class: ${d.classTitle ?? 'your next topic'}`,
  displayName: 'Next class unlocked',
  previewData: { name: 'Ada Obi', classTitle: 'Building APIs with AI assistance', programme: 'AI for Full-Stack Web Development', classNumber: 3, date: '12 October 2026' },
} satisfies TemplateEntry

export const studentWorkReviewed = {
  component: StudentWorkReviewed,
  subject: (d) => (d.status === 'needs_changes' ? 'Changes requested on your assignment' : 'Your assignment was reviewed'),
  displayName: 'Student assignment reviewed',
  previewData: { name: 'Ada Obi', title: 'Class 3 assignment', status: 'reviewed', note: 'Clean assignment — add tests next time.', score: 82 },
} satisfies TemplateEntry

export const classReminder = {
  component: ClassReminder,
  subject: (d) => `Reminder: ${d.classTitle ?? 'your class'}${d.when ? `, ${d.when}` : ''}`,
  displayName: 'Class reminder',
  previewData: { name: 'Ada Obi', classTitle: 'Building APIs with AI assistance', courseName: 'Fullstack Web Development', when: 'today, Thursday 29 October at 4:00 pm (Lagos time)', durationMinutes: 90 },
} satisfies TemplateEntry

export const graduateReviewRequest = {
  component: GraduateReviewRequest,
  subject: 'Congratulations! Would you review Tech Faculty NG?',
  displayName: 'Graduate Google review request',
  previewData: { name: 'Ada Obi', courseName: 'Fullstack Web Development', reviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJ5ZxSzmi9QxAR23OzR7YbAkM' },
} satisfies TemplateEntry

// 4b. Graduate: certificate issued automatically, with the link to verify it
const CertificateIssued = ({ name, courseName, certificateNumber, verifyUrl }: { name?: string; courseName?: string; certificateNumber?: string; verifyUrl?: string }) => (
  <Layout preview="Your certificate has been issued" title="Your certificate is ready" cta="View and verify your certificate" href={verifyUrl ?? `${SITE}/verify`}>
    <Text style={text}>{hi(name)}</Text>
    <Text style={text}>Congratulations! You completed <b>{courseName ?? 'your course'}</b> and your Tech Faculty NG certificate has been issued.</Text>
    {certificateNumber && <Text style={text}>Your certificate number is <b>{certificateNumber}</b>.</Text>}
    <Text style={text}>Anyone, such as an employer or your school, can confirm it is genuine at the link below. Add it to your CV and LinkedIn profile.</Text>
    <Text style={muted}>You can also see your certificate on your <a href={`${SITE}/dashboard`} style={link}>student dashboard</a>. Spot a mistake in your name? Reply to this email and we will correct it.</Text>
  </Layout>
)

export const certificateIssued = {
  component: CertificateIssued,
  subject: (d) => `Your certificate for ${d.courseName ?? 'your course'} is ready`,
  displayName: 'Certificate issued (automatic)',
  previewData: { name: 'Ada Obi', courseName: 'Fullstack Web Development', certificateNumber: 'TF-CERT-20261029-K7P2QX', verifyUrl: 'https://techfaculty.ng/verify/TF-CERT-20261029-K7P2QX' },
} satisfies TemplateEntry

// 5. Student: card checkout started but never paid
const CheckoutReminder = ({ name, plan, amount }: { name?: string; plan?: string; amount?: string }) => (
  <Layout preview="Your Tech Faculty enrolment is waiting for payment" title="Finish your enrolment" cta="Finish enrolling" href={`${SITE}/#pricing`}>
    <Text style={text}>{hi(name)}</Text>
    <Text style={text}>You started enrolling in the <b>{plan ?? 'Tech Faculty'}</b> plan{amount ? ` (${amount})` : ''}, but the card payment was not completed, so your place is not confirmed yet.</Text>
    <Text style={text}>Choose your plan again and pay to unlock your classes and class group.</Text>
    <Text style={muted}>Already paid? You don&apos;t need to do anything. We check card payments with Flutterwave automatically and will email you once yours is confirmed.</Text>
    <Text style={muted}>Card declined, or prefer to pay by bank transfer? <a href={WHATSAPP} style={link}>Message us on WhatsApp</a> and we will help you finish.</Text>
  </Layout>
)

// 6. Student: card payment confirmed by the scheduled re-check
const PaymentConfirmed = ({ name, plan, facultyId }: { name?: string; plan?: string; facultyId?: string }) => (
  <Layout preview="Your payment is confirmed" title="Your payment is confirmed" cta="Open your student dashboard" href={`${SITE}/dashboard`}>
    <Text style={text}>{hi(name)}</Text>
    <Text style={text}>Flutterwave has confirmed your payment for the <b>{plan ?? 'Tech Faculty'}</b> plan, so your enrolment is now active.</Text>
    {facultyId && <Text style={text}>Your Faculty ID is <b>{facultyId}</b>.</Text>}
    <Text style={text}>Open your dashboard to see your classes. Your class group opens the first time you visit it.</Text>
  </Layout>
)

// 7. Student: pay link for a plan requested over WhatsApp or email (and its reminder)
const PayLink = ({ name, plan, amount, payUrl, cancelOn, reminder }: { name?: string; plan?: string; amount?: string; payUrl?: string; cancelOn?: string; reminder?: boolean }) => (
  <Layout preview={reminder ? 'Your place is still waiting for payment' : 'Pay for your Tech Faculty plan online'} title={reminder ? 'Your place is still waiting' : 'Pay for your plan online'} cta={`Pay ${amount ?? 'now'}`} href={payUrl ?? `${SITE}/#pricing`}>
    <Text style={text}>{hi(name)}</Text>
    <Text style={text}>
      {reminder
        ? <>Your enrolment in the <b>{plan ?? 'Tech Faculty'}</b> plan is not paid yet, so your classes are still locked.</>
        : <>Thanks for choosing the <b>{plan ?? 'Tech Faculty'}</b> plan. To save you waiting for bank details, you can pay{amount ? ` ${amount}` : ''} online now with this secure Flutterwave link: card, bank transfer or USSD.</>}
    </Text>
    <Text style={text}>Your classes and class group open as soon as the payment goes through.</Text>
    {cancelOn && <Text style={muted}>If it isn&apos;t paid by {cancelOn}, we&apos;ll cancel the request and the link will stop working. You can always enrol again.</Text>}
    <Text style={muted}>Already paid by bank transfer? You don&apos;t need to do anything: we&apos;ll confirm it. Questions? <a href={WHATSAPP} style={link}>Message us on WhatsApp</a>.</Text>
  </Layout>
)

// 8. Student: request cancelled after 14 days unpaid
const PayLinkCancelled = ({ name, plan }: { name?: string; plan?: string }) => (
  <Layout preview="Your enrolment request was cancelled" title="Your enrolment request was cancelled" cta="Choose a plan" href={`${SITE}/#pricing`}>
    <Text style={text}>{hi(name)}</Text>
    <Text style={text}>We didn&apos;t receive payment for the <b>{plan ?? 'Tech Faculty'}</b> plan within 14 days, so we&apos;ve cancelled the request and its pay link.</Text>
    <Text style={text}>You&apos;re welcome back any time: choose your plan again when you&apos;re ready.</Text>
    <Text style={muted}>Paid and think this is a mistake? <a href={WHATSAPP} style={link}>Message us on WhatsApp</a> with your payment receipt and we&apos;ll sort it out.</Text>
  </Layout>
)

const OrderConfirmed = ({ name, amount, reference, steps = [], downloadUrl }: { name?: string; amount?: string; reference?: string; steps?: { item: string; next: string }[]; downloadUrl?: string }) => (
  <Layout preview="Your payment is confirmed" title="Your payment is confirmed" cta={downloadUrl ? 'Download the SIWES Success Kit' : 'Message us on WhatsApp'} href={downloadUrl ?? WHATSAPP}>
    <Text style={text}>{hi(name)}</Text>
    <Text style={text}>Flutterwave has confirmed your payment{amount ? <> of <b>{amount}</b></> : null}. This email is your receipt.</Text>
    {steps.map((s) => (
      <Text key={s.item} style={text}><b>{s.item}.</b> {s.next}</Text>
    ))}
    {reference && <Text style={muted}>Payment reference: {reference}</Text>}
  </Layout>
)

export const checkoutReminder = {
  component: CheckoutReminder,
  subject: 'Finish your Tech Faculty enrolment',
  displayName: 'Unfinished checkout reminder',
  previewData: { name: 'Ada Obi', plan: 'Developer Pro', amount: '₦100,000' },
} satisfies TemplateEntry

export const paymentConfirmed = {
  component: PaymentConfirmed,
  subject: (d) => `Payment confirmed: you're enrolled in ${d.plan ?? 'Tech Faculty'}`,
  displayName: 'Card payment confirmed later',
  previewData: { name: 'Ada Obi', plan: 'Developer Pro', facultyId: 'TF-WEBDEV-ONL-0926-0001' },
} satisfies TemplateEntry

export const orderConfirmed = {
  component: OrderConfirmed,
  subject: 'Payment confirmed: your Tech Faculty NG order',
  displayName: 'Online order receipt',
  previewData: {
    name: 'Ada Obi',
    amount: '₦45,000',
    reference: 'TFO-0000',
    steps: [{ item: 'Virtual SIWES placement', next: 'A coordinator contacts you on WhatsApp within one working day.' }],
  },
} satisfies TemplateEntry

// 8. Student on an instalment plan: balance due soon, due tomorrow, or missed
const BALANCE_COPY = {
  due_soon: { title: 'Your balance is due soon', preview: 'Your Tech Faculty balance is due in a week', lead: 'is due by' },
  due_tomorrow: { title: 'Your balance is due tomorrow', preview: 'Your Tech Faculty balance is due tomorrow', lead: 'is due by' },
  overdue: { title: 'Your balance is overdue', preview: 'Your Tech Faculty balance is overdue', lead: 'was due by' },
} as const
type BalanceStage = keyof typeof BALANCE_COPY

const BalanceReminder = ({ name, plan, amount, dueDate, stage, payUrl }: { name?: string; plan?: string; amount?: string; dueDate?: string; stage?: BalanceStage; payUrl?: string }) => {
  const copy = BALANCE_COPY[stage ?? 'due_soon'] ?? BALANCE_COPY.due_soon
  return (
    <Layout preview={copy.preview} title={copy.title} cta={amount ? `Pay ${amount} now` : 'Pay your balance'} href={payUrl ?? `${SITE}/dashboard`}>
      <Text style={text}>{hi(name)}</Text>
      <Text style={text}>The balance of your <b>{plan ?? 'Tech Faculty'}</b> instalment plan{amount ? <> (<b>{amount}</b>)</> : null} {copy.lead} <b>{dueDate ?? 'the due date'}</b>.</Text>
      <Text style={text}>Use the button below to pay by card or bank transfer through Flutterwave. You don&apos;t need to sign in, and your plan is marked paid automatically.</Text>
      {stage === 'overdue' && <Text style={text}>Your classes stay open. Please pay as soon as you can, or reply to tell us when you will.</Text>}
      <Text style={muted}>Already paid by bank transfer or cash? Reply with your receipt and we will update your plan. Need more time? <a href={WHATSAPP} style={link}>Message us on WhatsApp</a>.</Text>
    </Layout>
  )
}

// 9. Student: instalment balance paid online
const BalancePaid = ({ name, plan, amount, reference }: { name?: string; plan?: string; amount?: string; reference?: string }) => (
  <Layout preview="Your balance is paid" title="Your plan is fully paid" cta="Open your student dashboard" href={`${SITE}/dashboard`}>
    <Text style={text}>{hi(name)}</Text>
    <Text style={text}>Flutterwave has confirmed your payment{amount ? <> of <b>{amount}</b></> : null}, so your <b>{plan ?? 'Tech Faculty'}</b> plan is now fully paid. This email is your receipt.</Text>
    {reference && <Text style={muted}>Payment reference: {reference}</Text>}
  </Layout>
)

export const balanceReminder = {
  component: BalanceReminder,
  subject: (d) => `${(BALANCE_COPY[d.stage as BalanceStage] ?? BALANCE_COPY.due_soon).title}${d.amount ? `: ${d.amount}` : ''}`,
  displayName: 'Instalment balance reminder (7 days before, day before, overdue)',
  previewData: { name: 'Ada Obi', plan: 'Developer Pro', amount: '₦50,000', dueDate: '20 November 2026', stage: 'due_soon', payUrl: 'https://techfaculty.ng/pay-balance?t=00000000-0000-0000-0000-000000000000' },
} satisfies TemplateEntry

export const balancePaid = {
  component: BalancePaid,
  subject: 'Payment confirmed: your Tech Faculty plan is fully paid',
  displayName: 'Instalment balance paid online',
  previewData: { name: 'Ada Obi', plan: 'Developer Pro', amount: '₦50,000', reference: '123456789' },
} satisfies TemplateEntry

export const payLink = {
  component: PayLink,
  subject: (d) => (d.reminder ? `Reminder: pay for your ${d.plan ?? 'Tech Faculty'} plan` : `Pay for your ${d.plan ?? 'Tech Faculty'} plan online`),
  displayName: 'Pay link for a WhatsApp / bank request (and 2-day reminder)',
  previewData: { name: 'Ada Obi', plan: 'Developer Pro', amount: '₦100,000', payUrl: 'https://checkout.flutterwave.com/v3/hosted/pay/example', cancelOn: '12 November' },
} satisfies TemplateEntry

export const payLinkCancelled = {
  component: PayLinkCancelled,
  subject: 'Your Tech Faculty enrolment request was cancelled',
  displayName: 'WhatsApp / bank request cancelled after 14 days',
  previewData: { name: 'Ada Obi', plan: 'Developer Pro' },
} satisfies TemplateEntry

export const leadFollowUp = {
  component: LeadFollowUp,
  subject: (d) => (followupEmail(String(d.interest ?? 'general'), Number(d.step ?? 0)) ?? followupEmail('general', 0)!).subject,
  displayName: 'Lead follow-up (1, 3 and 7 days after an enquiry)',
  previewData: { name: 'Ada Obi', interest: 'virtual_siwes', step: 0, unsubscribeUrl: 'https://techfaculty.ng/api/lead-unsubscribe?t=00000000-0000-0000-0000-000000000000' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' }
const container = { padding: '28px 24px', maxWidth: '560px' }
const brand = { fontSize: '12px', letterSpacing: '2px', fontWeight: 700, color: '#000000', margin: '0 0 16px' }
const h1 = { fontSize: '22px', fontWeight: 700, color: '#000000', margin: '0 0 16px' }
const text = { fontSize: '15px', lineHeight: '24px', color: '#333333', margin: '0 0 14px' }
const muted = { fontSize: '13px', lineHeight: '20px', color: '#777777', margin: '0 0 14px' }
const quote = { fontSize: '14px', lineHeight: '22px', color: '#333333', borderLeft: '3px solid #000000', paddingLeft: '12px', margin: '0 0 14px' }
const link = { color: '#000000', textDecoration: 'underline' }
const button = { backgroundColor: '#000000', color: '#ffffff', padding: '12px 20px', borderRadius: '6px', fontSize: '14px', fontWeight: 600, textDecoration: 'none', display: 'inline-block', margin: '8px 0' }
const hr = { borderColor: '#eeeeee', margin: '28px 0 12px' }
const footer = { fontSize: '12px', color: '#999999', margin: 0 }
