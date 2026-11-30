import { useMemo, useState } from "react";
import { ChevronDown, CircleCheck, CircleX, RotateCcw, Send } from "lucide-react";
import { Badge, Button, Card, CardHeader, ProgressBar } from "../../../components/ui";
import { cn } from "../../../lib/cn";
import type { Mcq } from "../algorithms/types";

export interface QuizQuestion extends Mcq {
  /** Optional tag shown on each question (e.g. which algorithm it belongs to). */
  readonly tag?: string;
}

function shuffle<T>(xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Choose-1-of-4 quiz. Answers are locked in on submit, then every question shows right/wrong + why. */
export function McqQuiz({
  questions,
  title = "MCQ practice",
  shuffleQuestions = false,
  collapsible = false,
}: {
  readonly questions: readonly QuizQuestion[];
  readonly title?: string;
  readonly shuffleQuestions?: boolean;
  /** Start collapsed behind an Expand button (for long quizzes). */
  readonly collapsible?: boolean;
}) {
  const [open, setOpen] = useState(!collapsible);
  const [round, setRound] = useState(0);
  const list = useMemo(() => (shuffleQuestions ? shuffle(questions) : [...questions]), [questions, shuffleQuestions, round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const answered = Object.keys(picked).length;
  const score = list.reduce((n, q, i) => n + (picked[i] === q.answer ? 1 : 0), 0);
  const pct = list.length ? Math.round((score / list.length) * 100) : 0;

  const retake = () => {
    setPicked({});
    setSubmitted(false);
    setRound((r) => r + 1);
  };

  return (
    <Card>
      <CardHeader
        title={title}
        description={submitted ? "Review each answer below." : `Choose one answer for each question, then submit. ${answered}/${list.length} answered.`}
        actions={
          <>
            {submitted && <Badge tone={pct >= 80 ? "success" : pct >= 50 ? "warning" : "danger"}>{pct}%</Badge>}
            {collapsible && (
              <Button size="sm" variant="secondary" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex-row-reverse">
                <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
                {open ? "Collapse" : `Expand ${list.length} questions`}
              </Button>
            )}
          </>
        }
      />
      {open && (
        <>
          {submitted && (
            <div className="space-y-2 border-b border-border px-4 py-4 sm:px-5">
              <p className="text-sm text-fg">
                You scored <b className="font-numbers">{score}</b> / {list.length}
                {" — "}
                {pct === 100
                  ? "perfect! 🎉"
                  : pct >= 80
                    ? "great job."
                    : pct >= 50
                      ? "good, revise the wrong ones."
                      : "re-watch the visualization and try again."}
              </p>
              <ProgressBar value={pct} />
            </div>
          )}
          <ol className="divide-y divide-border">
            {list.map((q, qi) => {
              const choice = picked[qi];
              const correct = choice === q.answer;
              return (
                <li key={`${round}-${qi}`} className="space-y-3 px-4 py-4 sm:px-5">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md bg-surface-3 font-numbers text-[11px] font-bold text-fg-muted">
                      {qi + 1}
                    </span>
                    <p className="flex-1 text-sm font-semibold text-fg">{q.q}</p>
                    {q.tag && <Badge className="hidden sm:inline-flex">{q.tag}</Badge>}
                    {submitted && (correct ? <CircleCheck className="size-5 shrink-0 text-success" /> : <CircleX className="size-5 shrink-0 text-danger" />)}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 sm:pl-8">
                    {q.options.map((opt, oi) => {
                      const isPicked = choice === oi;
                      const isAnswer = q.answer === oi;
                      return (
                        <button
                          key={oi}
                          type="button"
                          disabled={submitted}
                          onClick={() => setPicked((p) => ({ ...p, [qi]: oi }))}
                          className={cn(
                            "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors",
                            !submitted && "cursor-pointer hover:border-border-strong hover:bg-surface-2",
                            !submitted && isPicked && "border-primary bg-primary-soft text-fg",
                            !submitted && !isPicked && "border-border text-fg-muted",
                            submitted && isAnswer && "border-success/50 bg-success-soft text-fg",
                            submitted && isPicked && !isAnswer && "border-danger/50 bg-danger-soft text-fg",
                            submitted && !isPicked && !isAnswer && "border-border text-fg-subtle opacity-70",
                          )}
                        >
                          <span
                            className={cn(
                              "grid size-5 shrink-0 place-items-center rounded-full border text-[10px] font-bold",
                              isPicked ? "border-current" : "border-border-strong text-fg-subtle",
                            )}
                          >
                            {"ABCD"[oi]}
                          </span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {submitted && (
                    <p
                      className={cn(
                        "rounded-lg px-3 py-2 text-xs leading-relaxed sm:ml-8",
                        correct ? "bg-success-soft text-fg-muted" : "bg-danger-soft text-fg-muted",
                      )}
                    >
                      <b className={correct ? "text-success" : "text-danger"}>
                        {choice === undefined ? "Not answered. " : correct ? "Correct. " : `Wrong — answer is ${"ABCD"[q.answer]}. `}
                      </b>
                      {q.why}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
          <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-3 sm:px-5">
            {submitted ? (
              <Button icon={<RotateCcw className="size-4" />} onClick={retake}>
                Retake
              </Button>
            ) : (
              <>
                {answered < list.length && <span className="text-xs text-fg-subtle">{list.length - answered} unanswered</span>}
                <Button icon={<Send className="size-4" />} disabled={answered === 0} onClick={() => setSubmitted(true)}>
                  Submit
                </Button>
              </>
            )}
          </div>
        </>
      )}
    </Card>
  );
}
