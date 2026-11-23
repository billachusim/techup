import { useEffect, useState } from "react";
import { Link, useSearchParams } from "@/lib/router-compat";
import { Award, Loader2 } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CERTIFIED, CERTIFIED_TRACKS, type CertifiedTrackId } from "@/data/certified";

type Question = { id: number; q: string; o: string[] };
type State = {
  name: string | null;
  attemptsLeft: number;
  track: CertifiedTrackId | null;
  passed: { certificateNumber: string; verifyUrl: string } | null;
  lastScore: number | null;
  questions?: Question[];
};
type Result = { score: number; passed: boolean; attemptsLeft: number; certificateNumber?: string; verifyUrl?: string };

/** /certified/take?ref=TFO-…: the paid Tech Faculty Certified test. Graded on the server. */
const CertifiedTake = () => {
  const [params] = useSearchParams();
  const ref = params.get("ref") ?? "";
  const [state, setState] = useState<State | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [track, setTrack] = useState<CertifiedTrackId | null>(null);
  const [name, setName] = useState("");
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const load = async (t?: CertifiedTrackId) => {
    setError(null);
    const r = await fetch(`/api/certified?ref=${encodeURIComponent(ref)}${t ? `&track=${t}` : ""}`);
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return setError(d.error ?? "Something went wrong.");
    setState(d);
    if (d.name && !name) setName(d.name);
    if (d.track) setTrack(d.track);
  };

  useEffect(() => {
    if (ref) void load();
    else setError("Open this page from the link in your receipt email or the payment page.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref]);

  const start = (t: CertifiedTrackId) => {
    setTrack(t);
    setAnswers({});
    setResult(null);
    void load(t);
  };

  const questions = state?.questions ?? [];
  const answered = Object.keys(answers).length;

  const submit = async () => {
    if (!track) return;
    if (name.trim().length < 3) return setError("Enter your full name as it should appear on the certificate.");
    if (answered < questions.length) return setError(`Answer all ${questions.length} questions first (${answered} done).`);
    setSubmitting(true);
    setError(null);
    const r = await fetch("/api/certified", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ref, track, name, answers: questions.map((q) => answers[q.id]) }),
    });
    const d = await r.json().catch(() => ({}));
    setSubmitting(false);
    if (!r.ok) return setError(d.error ?? "Something went wrong.");
    setResult(d);
    setState((s) => (s ? { ...s, questions: undefined, attemptsLeft: d.attemptsLeft } : s));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const passed = result?.passed ? result : state?.passed ? { ...state.passed, score: state.lastScore ?? undefined } : null;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-20">
        <section className="px-4 py-12">
          <div className="container mx-auto max-w-3xl space-y-6">
            <h1 className="text-3xl font-bold">{CERTIFIED.name} test</h1>

            {error && <p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm">{error}</p>}
            {!state && !error && <Loader2 className="animate-spin" />}

            {passed && (
              <Card className="border-2 border-primary/40">
                <CardContent className="space-y-3 p-6 text-center">
                  <Award size={40} className="mx-auto text-link" />
                  <p className="text-xl font-semibold">Congratulations, you passed{passed.score != null ? ` with ${passed.score}/${CERTIFIED.questions}` : ""}!</p>
                  <p className="text-sm text-muted-foreground">Your certificate number is <strong>{passed.certificateNumber}</strong>. We have emailed it to you.</p>
                  <Button asChild>
                    <a href={passed.verifyUrl}>View and share your certificate</a>
                  </Button>
                </CardContent>
              </Card>
            )}

            {result && !result.passed && (
              <Card>
                <CardContent className="space-y-2 p-6">
                  <p className="font-semibold">You scored {result.score}/{CERTIFIED.questions}. The pass mark is {CERTIFIED.passMark}.</p>
                  <p className="text-sm text-muted-foreground">
                    {result.attemptsLeft > 0
                      ? "You have one free retake on the same track. Take a short break, then try again below."
                      : "You have used both attempts. Brush up with our free bootcamp, then buy a new test when you're ready."}
                  </p>
                  {result.attemptsLeft > 0 && track && <Button onClick={() => start(track)}>Retake the test</Button>}
                  {result.attemptsLeft === 0 && (
                    <Button variant="outline" asChild>
                      <Link to="/certified">Buy a new test</Link>
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}

            {state && !passed && state.attemptsLeft > 0 && !questions.length && !result && (
              <div className="space-y-3">
                <p className="text-muted-foreground">
                  {CERTIFIED.questions} questions, pass mark {CERTIFIED.passMark}. You have {state.attemptsLeft} attempt{state.attemptsLeft === 1 ? "" : "s"} left
                  {state.track ? " on your chosen track." : ". Pick your track:"}
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {CERTIFIED_TRACKS.filter((t) => !state.track || t.id === state.track).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => start(t.id)}
                      className="rounded-lg border border-border bg-card p-4 text-left hover:border-link"
                    >
                      <p className="font-medium text-link">{t.name}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{t.blurb}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {state && !passed && state.attemptsLeft === 0 && !result && (
              <p className="text-muted-foreground">
                You have used both attempts for this payment.{" "}
                <Link to="/certified" className="text-link hover:underline">Buy a new test</Link>.
              </p>
            )}

            {questions.length > 0 && (
              <div className="space-y-6">
                <div className="space-y-1">
                  <Label htmlFor="cert-name">Your full name, as it should appear on the certificate</Label>
                  <Input id="cert-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
                </div>
                {questions.map((q, i) => (
                  <fieldset key={q.id} className="space-y-2 rounded-lg border border-border p-4">
                    <legend className="px-1 text-sm font-medium">
                      {i + 1}. {q.q}
                    </legend>
                    {q.o.map((opt, j) => (
                      <label key={j} className="flex cursor-pointer items-start gap-2 text-sm">
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          checked={answers[q.id] === j}
                          onChange={() => setAnswers((a) => ({ ...a, [q.id]: j }))}
                          className="mt-1"
                        />
                        {opt}
                      </label>
                    ))}
                  </fieldset>
                ))}
                <Button onClick={submit} disabled={submitting} className="w-full">
                  {submitting ? <Loader2 className="mr-2 animate-spin" size={16} /> : null}
                  Submit answers ({answered}/{questions.length})
                </Button>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default CertifiedTake;
