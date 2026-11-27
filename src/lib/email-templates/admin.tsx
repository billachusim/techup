import React from 'react'
import { Body, Button, Container, Head, Heading, Hr, Html, Link, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

const SITE = 'https://techfaculty.ng'

type Row = { label: string; count: number; path: string }

type HeldEmail = { subject: string; body: string; at: string }
type AppsBlock = { total: number; rows: AppRow[]; matchTotal: number; matchRows: AppRow[]; since: string } | null

const shortBody = (body: string) =>
  body
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l && !/^TECH FACULTY$/i.test(l) && !/Train, Certify and Employ|Stay in good standing/i.test(l))
    .slice(0, 6)
    .join(' · ')
    .slice(0, 400)

// Staff: ONE morning email (Bill, 27 Nov 2026): what is waiting in /admin, new applications
// and matches, and every staff notification held since yesterday.
const MorningDigest = ({ rows = [], apps = null, held = [] }: { rows?: Row[]; apps?: AppsBlock; held?: HeldEmail[] }) => {
  const waiting = rows.filter((r) => r.count > 0)
  const total = waiting.reduce((n, r) => n + r.count, 0)
  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>{`${total} waiting in admin${held.length ? `, ${held.length} new notification${held.length === 1 ? '' : 's'}` : ''}${apps?.total ? `, ${apps.total} application${apps.total === 1 ? '' : 's'}` : ''}`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={brand}>TECH FACULTY</Text>
          <Heading style={h1}>Your morning digest</Heading>
          {waiting.length ? (
            <>
              <Heading as="h2" style={h2}>Needs you today</Heading>
              {waiting.map((r) => (
                <Text key={r.label} style={text}>
                  <b>{r.count}</b> {r.label.toLowerCase()} · <Link href={`${SITE}${r.path}`} style={link}>open</Link>
                </Text>
              ))}
            </>
          ) : null}
          {held.length ? (
            <>
              <Heading as="h2" style={h2}>{`New since yesterday (${held.length})`}</Heading>
              {held.map((h, i) => (
                <Text key={i} style={text}>
                  <b>{h.subject}</b>
                  <br />
                  <span style={{ color: '#666666', fontSize: '13px' }}>{shortBody(h.body)}</span>
                </Text>
              ))}
            </>
          ) : null}
          {apps && (apps.total || apps.matchTotal) ? (
            <>
              <Heading as="h2" style={h2}>{digestHeadline(apps.total, apps.matchTotal)}</Heading>
              <Text style={text}>Since {apps.since}.</Text>
              {apps.rows.map((r) => (
                <Text key={r.role} style={text}>
                  <b>{r.count}</b> · {r.role}
                  {r.names.length ? <><br />{r.names.join(', ')}{r.count > r.names.length ? ' and others' : ''}</> : null}
                </Text>
              ))}
              {apps.matchRows.map((r) => (
                <Text key={`m-${r.role}`} style={text}>
                  <b>{r.count}</b> auto-matched · {r.role}
                </Text>
              ))}
            </>
          ) : null}
          <Button style={button} href={`${SITE}/admin`}>Open admin</Button>
          <Hr style={hr} />
          <Text style={footer}>One email a day at about 07:00 Lagos time. Users, talent and clients still get their own emails instantly.</Text>
        </Container>
      </Body>
    </Html>
  )
}

export const adminMorningDigest = {
  component: MorningDigest,
  subject: (d) => {
    const rows = ((d.rows as Row[] | undefined) ?? []).filter((r) => r.count > 0)
    const total = rows.reduce((n, r) => n + r.count, 0)
    const held = ((d.held as HeldEmail[] | undefined) ?? []).length
    const apps = (d.apps as AppsBlock) ?? null
    const parts = [
      total ? `${total} waiting` : '',
      held ? `${held} new notification${held === 1 ? '' : 's'}` : '',
      apps?.total ? `${apps.total} application${apps.total === 1 ? '' : 's'}` : '',
    ].filter(Boolean)
    return `Morning digest: ${parts.join(', ') || 'all clear'}`
  },
  displayName: 'Morning digest (staff)',
  to: 'nachusim@gmail.com',
  previewData: {
    rows: [
      { label: 'New leads', count: 3, path: '/admin/leads' },
      { label: 'Payments to confirm', count: 2, path: '/admin/students' },
    ],
    held: [{ subject: 'New hiring request: Okeke Stores', body: 'Chidi Okeke\nOnline ordering website\n+2348000000000', at: '2026-11-26T15:00:00Z' }],
    apps: { total: 2, since: 'Thu 07:00', rows: [{ role: 'Lead Tutor', count: 2, names: ['Ada Obi', 'Chidi Eze'] }], matchTotal: 0, matchRows: [] },
  },
} satisfies TemplateEntry

type ReportRow = { label: string; count: number; path: string; detail?: string }

// Staff: Monday report of what was done last week and what is still waiting
const WeeklyReport = ({ done = [], todo = [] }: { done?: ReportRow[]; todo?: ReportRow[] }) => {
  const line = (r: ReportRow) => (
    <Text key={r.label} style={text}>
      <b>{r.count}</b> {r.label.toLowerCase()}
      {r.detail ? ` (${r.detail})` : ''} · <Link href={`${SITE}${r.path}`} style={link}>open</Link>
    </Text>
  )
  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>{`Last week: ${done.length} kinds of work done, ${todo.length} still waiting`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={brand}>TECH FACULTY</Text>
          <Heading style={h1}>Weekly admin report</Heading>
          <Heading as="h2" style={h2}>Done in the last 7 days</Heading>
          {done.length ? done.map(line) : <Text style={text}>Nothing recorded this week.</Text>}
          <Heading as="h2" style={h2}>Still to do</Heading>
          {todo.length ? todo.map(line) : <Text style={text}>Nothing waiting. All clear.</Text>}
          <Button style={button} href={`${SITE}/admin`}>Open admin</Button>
          <Hr style={hr} />
          <Text style={footer}>Sent every Monday morning. Matching, Slack invites and project channels run on their own; this lists what they did and what still needs a person.</Text>
        </Container>
      </Body>
    </Html>
  )
}

export const adminWeeklyReport = {
  component: WeeklyReport,
  subject: (d) => {
    const todo = ((d.todo as ReportRow[] | undefined) ?? []).reduce((n, r) => n + r.count, 0)
    return todo ? `Weekly admin report: ${todo} item${todo === 1 ? '' : 's'} still to do` : 'Weekly admin report: all clear'
  },
  displayName: 'Weekly admin report (staff)',
  to: 'nachusim@gmail.com',
  previewData: {
    done: [
      { label: 'Talent auto-matched to roles', count: 6, path: '/admin/talent' },
      { label: 'Added to the Slack talent channel', count: 4, path: '/admin/talent' },
      { label: 'Project Slack channels created', count: 2, path: '/admin/activity' },
    ],
    todo: [
      { label: 'Open roles without a WhatsApp group link', count: 2, path: '/admin/talent', detail: 'Frontend Developer, Data Analyst' },
      { label: 'Talent profiles waiting for approval', count: 5, path: '/admin/talent' },
    ],
  },
} satisfies TemplateEntry

// Staff: an online order (Virtual SIWES, logbook service, kit) has been paid
const OrderPaidAdmin = ({ name, email, phone, school, items, amount, notes, reference }: Record<string, string | undefined>) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{`Paid online: ${items ?? 'an order'}`}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>TECH FACULTY</Text>
        <Heading style={h1}>New paid order</Heading>
        <Text style={text}><b>{items}</b> · {amount}</Text>
        <Text style={text}>{name} · {email} · WhatsApp {phone}{school ? ` · ${school}` : ''}</Text>
        {notes && <Text style={text}>{notes}</Text>}
        <Text style={text}>Flutterwave reference: {reference}</Text>
        <Button style={button} href={`${SITE}/admin/leads`}>Open paid orders</Button>
        <Hr style={hr} />
        <Text style={footer}>Mark it fulfilled on /admin/leads once the letter, pickup or kit is sorted.</Text>
      </Container>
    </Body>
  </Html>
)

export const orderPaidAdmin = {
  component: OrderPaidAdmin,
  subject: (d) => `Paid online: ${d.items ?? 'order'} (${d.amount ?? ''})`,
  displayName: 'Online order paid (staff)',
  to: 'nachusim@gmail.com',
  previewData: { name: 'Ada Obi', email: 'ada@example.com', phone: '08030000000', items: 'Virtual SIWES placement', amount: '₦45,000', reference: '1234567' },
} satisfies TemplateEntry

type AppRow = { role: string; count: number; names: string[] }

const plural = (n: number, word: string, many = `${word}s`) => `${n} new ${n === 1 ? word : many}`
export const digestHeadline = (total: number, matchTotal: number) =>
  [total ? plural(total, 'application') : '', matchTotal ? plural(matchTotal, 'automatic match', 'automatic matches') : '']
    .filter(Boolean)
    .join(' and ') || '0 new applications'

// Staff: applications digest, a few times a day (replaces one email per application)
const ApplicationsDigest = ({ total = 0, rows = [], matchTotal = 0, matchRows = [], since = '' }: { total?: number; rows?: AppRow[]; matchTotal?: number; matchRows?: AppRow[]; since?: string }) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{`${digestHeadline(total, matchTotal)} since ${since}`}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>TECH FACULTY</Text>
        <Heading style={h1}>{digestHeadline(total, matchTotal)}</Heading>
        <Text style={text}>Since {since}.</Text>
        {rows.map((r) => (
          <Text key={r.role} style={text}>
            <b>{r.count}</b> · {r.role}
            {r.names.length ? <><br />{r.names.join(', ')}{r.count > r.names.length ? ' and others' : ''}</> : null}
          </Text>
        ))}
        {matchTotal > 0 ? (
          <>
            <Heading as="h2" style={h2}>{`${matchTotal} automatic match${matchTotal === 1 ? '' : 'es'}`}</Heading>
            <Text style={text}>New profiles the matcher paired with a role. They got a match email and a Slack invite.</Text>
            {matchRows.map((r) => (
              <Text key={`m-${r.role}`} style={text}>
                <b>{r.count}</b> · {r.role}
                {r.names.length ? <><br />{r.names.join(', ')}{r.count > r.names.length ? ' and others' : ''}</> : null}
              </Text>
            ))}
          </>
        ) : null}
        <Button style={button} href={`${SITE}/admin/talent`}>Review in admin</Button>
        <Hr style={hr} />
        <Text style={footer}>Sent at about 09:00, 14:00 and 19:00 Lagos time when there are new applications or matches.</Text>
      </Container>
    </Body>
  </Html>
)

export const adminApplicationsDigest = {
  component: ApplicationsDigest,
  subject: (d) => `${digestHeadline((d.total as number) ?? 0, (d.matchTotal as number) ?? 0)} to review`,
  displayName: 'Applications digest (staff)',
  to: 'nachusim@gmail.com',
  previewData: { total: 3, since: '9:00 AM', rows: [{ role: 'AI Video Creator (Pay per Task)', count: 2, names: ['Ada Obi', 'Chidi Eze'] }, { role: 'Lead Tutor', count: 1, names: ['Ngozi Okafor'] }], matchTotal: 2, matchRows: [{ role: 'Content & Creative Side Hustles (Pay per Task)', count: 2, names: ['Eden A.', 'Tobi K.'] }] },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' }
const container = { padding: '28px 24px', maxWidth: '560px' }
const brand = { fontSize: '12px', letterSpacing: '2px', fontWeight: 700, color: '#000000', margin: '0 0 16px' }
const h2 = { fontSize: '16px', fontWeight: 700, color: '#000000', margin: '20px 0 8px' }
const h1 = { fontSize: '22px', fontWeight: 700, color: '#000000', margin: '0 0 16px' }
const text = { fontSize: '15px', lineHeight: '24px', color: '#333333', margin: '0 0 10px' }
const link = { color: '#000000', textDecoration: 'underline' }
const button = { backgroundColor: '#000000', color: '#ffffff', padding: '12px 20px', borderRadius: '6px', fontSize: '14px', fontWeight: 600, textDecoration: 'none', display: 'inline-block', margin: '8px 0' }
const hr = { borderColor: '#eeeeee', margin: '28px 0 12px' }
const footer = { fontSize: '12px', color: '#999999', margin: 0 }
