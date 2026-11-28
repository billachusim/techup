import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/lib/router-compat";
import { useIsStaff } from "@/hooks/useIsStaff";
import AdminNav from "@/components/admin/AdminNav";
import {
  listWhatsAppReminders,
  markWhatsAppReminderSent,
  type WhatsAppReminder,
} from "@/lib/class-reminders.functions";

/**
 * Class reminders due in the next 24 hours, for sending on WhatsApp Web from
 * the official number (0806 859 7140). Emails go out automatically at 07:30;
 * this list is the WhatsApp side. Mark each one sent so it is never sent twice.
 */
export default function AdminClassReminders() {
  const { loading, isAdmin } = useIsStaff();
  const list = useServerFn(listWhatsAppReminders);
  const mark = useServerFn(markWhatsAppReminderSent);
  const [rows, setRows] = useState<WhatsAppReminder[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    try {
      setRows(await list());
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  useEffect(() => {
    if (isAdmin) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  const markSent = async (r: WhatsAppReminder) => {
    const key = `${r.lectureId}|${r.facultyId}`;
    setBusy(key);
    try {
      await mark({ data: { lectureId: r.lectureId, facultyId: r.facultyId } });
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const pending = rows?.filter((r) => !r.sentAt && r.number) ?? [];

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8 space-y-4 max-w-4xl">
        <AdminNav />
        <h1 className="text-2xl font-bold">Class reminders (WhatsApp)</h1>
        <p className="text-sm text-muted-foreground">
          Physical and hybrid students with a class in the next 24 hours (online students get Slack and email, not WhatsApp). Send each message from the official Tech Faculty
          WhatsApp (0806 859 7140) on WhatsApp Web, then press Mark sent. Emails already go out
          automatically at 07:30. Never send between 23:00 and 07:00.
        </p>
        {loading ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : !isAdmin ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              This page is for Tech Faculty admins. Sign in with an admin account.
            </p>
            <Link to="/login?next=/admin/class-reminders">
              <Button>Sign in</Button>
            </Link>
          </div>
        ) : rows === null ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <>
            <p className="text-sm" data-testid="reminder-summary">
              {rows.length} due, {pending.length} still to send on WhatsApp.
            </p>
            {rows.length === 0 && (
              <p className="text-sm text-muted-foreground">No classes in the next 24 hours.</p>
            )}
            {rows.map((r) => {
              const key = `${r.lectureId}|${r.facultyId}`;
              return (
                <Card key={key} data-reminder={key}>
                  <CardContent className="p-4 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{r.name ?? r.facultyId}</span>
                      <span className="text-xs text-muted-foreground">{r.facultyId}</span>
                      {r.sentAt ? (
                        <Badge>sent {new Date(r.sentAt).toLocaleTimeString()}</Badge>
                      ) : r.number ? (
                        <Badge variant="secondary">to send</Badge>
                      ) : (
                        <Badge variant="destructive">no WhatsApp number</Badge>
                      )}
                    </div>
                    <p className="text-sm">
                      {r.classTitle} · {r.courseName} · {r.when}
                    </p>
                    <p className="text-sm">
                      WhatsApp: <span data-field="number">{r.number ?? r.phone ?? "none"}</span>
                    </p>
                    <pre
                      data-field="message"
                      className="whitespace-pre-wrap text-sm bg-muted rounded p-3"
                    >
                      {r.message}
                    </pre>
                    {!r.sentAt && r.number && (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            navigator.clipboard
                              .writeText(r.message)
                              .then(() => toast.success("Message copied"))
                          }
                        >
                          Copy message
                        </Button>
                        <Button
                          size="sm"
                          disabled={busy === key}
                          onClick={() => void markSent(r)}
                        >
                          {busy === key ? <Loader2 className="h-4 w-4 animate-spin" /> : "Mark sent"}
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
