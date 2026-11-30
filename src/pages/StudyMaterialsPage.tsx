import { useEffect, useMemo } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpDown, Folder, Scale, Search } from "lucide-react";
import { Badge, Card, PageHeader } from "../components/ui";
import { ALGORITHMS, findAlgorithm } from "../features/materials/algorithms/catalog";
import { COMPARISON_ID, COMPARISON_MCQ, COMPARISON_QNA } from "../features/materials/algorithms/comparison";
import type { AlgorithmDef } from "../features/materials/algorithms/types";
import { AlgorithmOverview } from "../features/materials/components/AlgorithmOverview";
import { AlgorithmVisualizer } from "../features/materials/components/AlgorithmVisualizer";
import { AlgorithmsTable, TermsGlossary } from "../features/materials/components/AlgorithmsTable";
import { Breadcrumbs } from "../features/materials/components/Breadcrumbs";
import { McqQuiz, type QuizQuestion } from "../features/materials/components/McqQuiz";
import { QnaList } from "../features/materials/components/QnaList";
import { SortingComparison } from "../features/materials/components/SortingComparison";
import { folderHref, resolvePath, type MaterialFolder } from "../features/materials/tree";

/** /materials/* — browse folders, open an algorithm. Everything is static (no server). */
export function StudyMaterialsPage() {
  const { "*": splat } = useParams();
  const { trail, rest } = resolvePath(splat);
  const folder = trail[trail.length - 1];

  if (rest.length === 1 && folder.content === "algorithms") {
    const algo = findAlgorithm(rest[0]);
    if (algo) return <AlgorithmPage algo={algo} trail={trail} />;
    if (rest[0] === COMPARISON_ID) return <ComparisonPage trail={trail} />;
  }
  if (rest.length > 0) return <Navigate to={folderHref(trail)} replace />;
  return <FolderPage folder={folder} trail={trail} />;
}

function FolderPage({ folder, trail }: { readonly folder: MaterialFolder; readonly trail: readonly MaterialFolder[] }) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={<Breadcrumbs trail={trail} />}
        title={trail.length === 1 ? "Study Materials" : folder.name}
        description={folder.description ?? "Interactive notes you can learn from, step by step."}
      />
      {folder.children && folder.children.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {folder.children.map((c) => (
            <Link key={c.slug} to={folderHref([...trail, c])} className="group">
              <Card className="flex items-center gap-3 p-4 transition-colors group-hover:border-primary/40">
                <span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary">
                  <Folder className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold text-fg">{c.name}</span>
                  {c.description && <span className="block truncate text-xs text-fg-subtle">{c.description}</span>}
                </span>
              </Card>
            </Link>
          ))}
        </div>
      )}
      {folder.content === "algorithms" && <AlgorithmsIndex trail={trail} />}
    </div>
  );
}

function AlgorithmsIndex({ trail }: { readonly trail: readonly MaterialFolder[] }) {
  const base = folderHref(trail);
  const mixed: QuizQuestion[] = useMemo(() => [...ALGORITHMS.flatMap((a) => a.mcq.map((q) => ({ ...q, tag: a.name }))), ...COMPARISON_MCQ.map((q) => ({ ...q, tag: "Comparison" }))], []);
  const groups: [string, AlgorithmDef["kind"]][] = [
    ["Searching", "search"],
    ["Sorting", "sort"],
  ];
  return (
    <>
      {groups.map(([label, kind]) => (
        <section key={kind} className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-fg">{label}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ALGORITHMS.filter((a) => a.kind === kind).map((a) => (
              <Link key={a.id} to={`${base}/${a.id}`} className="group">
                <Card className="h-full space-y-2 p-4 transition-colors group-hover:border-primary/40">
                  <div className="flex items-center gap-2">
                    <span className="grid size-8 place-items-center rounded-lg bg-primary-soft text-primary">
                      {kind === "search" ? <Search className="size-4" /> : <ArrowUpDown className="size-4" />}
                    </span>
                    <span className="font-semibold text-fg">{a.name}</span>
                  </div>
                  <p className="text-xs text-fg-muted">{a.tagline}</p>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone="primary">avg {a.complexity.average}</Badge>
                    <Badge>worst {a.complexity.worst}</Badge>
                    <Badge tone="neutral">{a.qna.length} Q&amp;A · {a.mcq.length} MCQ</Badge>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      ))}

      <AlgorithmsTable base={base} />
      <TermsGlossary />

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-fg">Compare</h2>
        <Link to={`${base}/${COMPARISON_ID}`} className="group block">
          <Card className="flex items-center gap-3 p-4 transition-colors group-hover:border-primary/40">
            <span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary">
              <Scale className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-fg">Sorting complexity comparison</span>
              <span className="block text-xs text-fg-subtle">Full complexity table, stable / in-place / adaptive, all sorts on the same input, n² vs n log n growth, Q&amp;A and MCQ.</span>
            </span>
            <ArrowRight className="size-4 text-fg-subtle group-hover:text-primary" />
          </Card>
        </Link>
      </section>

      <McqQuiz questions={mixed} title="Mixed MCQ test — all algorithms" shuffleQuestions collapsible />
    </>
  );
}

function AlgorithmPage({ algo, trail }: { readonly algo: AlgorithmDef; readonly trail: readonly MaterialFolder[] }) {
  const base = folderHref(trail);
  const i = ALGORITHMS.indexOf(algo);
  const prev = ALGORITHMS[i - 1];
  const next = ALGORITHMS[i + 1];

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [algo.id]);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={<Breadcrumbs trail={trail} current={algo.name} />} title={algo.name} description={algo.tagline} />
      <AlgorithmOverview algo={algo} />
      <AlgorithmVisualizer key={algo.id} algo={algo} />
      <QnaList key={`qna-${algo.id}`} items={algo.qna} />
      <McqQuiz key={`mcq-${algo.id}`} questions={algo.mcq} title={`MCQ — ${algo.name}`} />
      <div className="flex flex-wrap justify-between gap-3">
        {prev ? (
          <Link to={`${base}/${prev.id}`} className="inline-flex items-center gap-2 text-sm font-semibold text-fg-muted hover:text-primary">
            <ArrowLeft className="size-4" /> {prev.name}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link to={`${base}/${next.id}`} className="inline-flex items-center gap-2 text-sm font-semibold text-fg-muted hover:text-primary">
            {next.name} <ArrowRight className="size-4" />
          </Link>
        )}
      </div>
    </div>
  );
}

function ComparisonPage({ trail }: { readonly trail: readonly MaterialFolder[] }) {
  const base = folderHref(trail);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={<Breadcrumbs trail={trail} current="Sorting complexity comparison" />}
        title="Sorting complexity comparison"
        description="All sorting algorithms side by side — time, space, stability, and how they behave on real input."
      />
      <SortingComparison base={base} />
      <QnaList items={COMPARISON_QNA} />
      <McqQuiz questions={COMPARISON_MCQ} title="MCQ — Sorting comparison" />
      <Link to={base} className="inline-flex items-center gap-2 text-sm font-semibold text-fg-muted hover:text-primary">
        <ArrowLeft className="size-4" /> Back to Algorithms
      </Link>
    </div>
  );
}
