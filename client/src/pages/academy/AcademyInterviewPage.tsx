import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquareText, Play, CheckCircle2, AlertTriangle, ExternalLink, Award } from 'lucide-react';
import { apiFetch } from '../../api/client';

export const AcademyInterviewPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [category, setCategory] = useState('ALL');
  const [mode, setMode] = useState<'study' | 'mock'>('study');
  const [selectedId, setSelectedId] = useState<string>('');
  const [mockAnswers, setMockAnswers] = useState<Record<string, string>>({});
  const [mockResult, setMockResult] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    const res = await apiFetch(`/academy/interview?category=${category}`);
    setData(res);
    if (res.questions?.length > 0 && !res.questions.some((q: any) => q.id === selectedId)) {
      setSelectedId(res.questions[0].id);
    }
  }, [category, selectedId]);

  useEffect(() => {
    load();
  }, [category]);

  const submitMock = async () => {
    if (!data?.questions) return;
    const mockSubset = data.questions.slice(0, 5);
    setSubmitting(true);
    try {
      const res = await apiFetch('/academy/interview/mock-submit', {
        method: 'POST',
        body: JSON.stringify({
          categoryFilter: category,
          responses: mockSubset.map((q: any) => ({
            questionId: q.id,
            answerText: mockAnswers[q.id] || '',
          })),
        }),
      });
      setMockResult(res);
      await load();
    } finally {
      setSubmitting(false);
    }
  };

  if (!data) return <div className="p-8 text-sm text-slate-400">Loading SOC Lead Interview Preparation Engine...</div>;

  const selectedQ = data.questions.find((q: any) => q.id === selectedId) || data.questions[0];
  const mockSubset = data.questions.slice(0, 5);

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <MessageSquareText className="w-4 h-4" />
            SOC LEAD ACADEMY · Enterprise Interview Preparation Engine
          </div>
          <h1 className="text-xl font-bold text-white mt-0.5">7-Category SOC Operations Lead Interview Bank & Scored Mock Mode</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-2.5 py-2 text-xs rounded bg-slate-900 border border-slate-700 text-white"
          >
            <option value="ALL">All 7 Categories ({data.questions.length})</option>
            {data.categories.map((c: string) => (
              <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>
            ))}
          </select>
          <button
            onClick={() => setMode('study')}
            className={`px-3 py-2 rounded text-xs font-semibold border ${mode === 'study' ? 'bg-cyan-600 text-white border-cyan-500' : 'bg-slate-900 text-slate-300 border-slate-700'}`}
          >
            Study Bank
          </button>
          <button
            onClick={() => {
              setMode('mock');
              setMockResult(null);
            }}
            className={`px-3 py-2 rounded text-xs font-semibold border inline-flex items-center gap-1.5 ${
              mode === 'mock' ? 'bg-emerald-600 text-white border-emerald-500' : 'bg-slate-900 text-emerald-300 border-emerald-500/40'
            }`}
          >
            <Play className="w-3.5 h-3.5" /> Scored Mock Interview
          </button>
        </div>
      </div>

      {/* Readiness Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="soc-panel-accent rounded-lg p-3.5 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-cyan-300">Latest Interview Readiness Score</div>
            <div className="text-2xl font-bold font-mono text-white mt-0.5">{data.interviewReadinessScore}%</div>
          </div>
          <Award className="w-7 h-7 text-cyan-400" />
        </div>
        <div className="soc-panel rounded-lg p-3.5">
          <div className="text-[11px] text-slate-400">Mock Sessions Completed</div>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-0.5">{data.recentSessions.length}</div>
        </div>
        <div className="soc-panel rounded-lg p-3.5">
          <div className="text-[11px] text-slate-400">Questions Loaded in Filter</div>
          <div className="text-2xl font-bold font-mono text-white mt-0.5">{data.questions.length}</div>
        </div>
      </div>

      {mode === 'study' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-5 soc-panel rounded-xl p-3 max-h-[72vh] overflow-y-auto space-y-2">
            {data.questions.map((q: any) => (
              <button
                key={q.id}
                onClick={() => setSelectedId(q.id)}
                className={`w-full text-left p-3 rounded-lg border transition-colors ${
                  selectedQ?.id === q.id ? 'bg-cyan-500/15 border-cyan-500/50' : 'bg-slate-900/75 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                  <span className="text-cyan-400">{q.category.replace(/_/g, ' ')}</span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">{q.difficulty}</span>
                </div>
                <div className="text-xs font-semibold text-white line-clamp-2">{q.question}</div>
              </button>
            ))}
          </div>

          <div className="xl:col-span-7 soc-panel rounded-xl p-5 max-h-[72vh] overflow-y-auto space-y-4">
            {selectedQ && (
              <>
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-mono text-cyan-400">{selectedQ.category.replace(/_/g, ' ')} · {selectedQ.difficulty}</span>
                    {selectedQ.practicalDemoRoute && (
                      <Link
                        to={selectedQ.practicalDemoRoute}
                        className="text-xs font-semibold text-cyan-300 hover:underline inline-flex items-center gap-1"
                      >
                        {selectedQ.practicalDemoLabel} <ExternalLink className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                  <h2 className="text-base font-bold text-white leading-snug">{selectedQ.question}</h2>
                </div>

                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs">
                  <div className="text-[10px] font-mono uppercase text-amber-300 mb-1">What the Interviewer Is Testing</div>
                  <p className="text-amber-100">{selectedQ.whatInterviewerTests}</p>
                </div>

                <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-1">
                  <div className="text-[10px] font-mono uppercase text-emerald-300 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Executive Model Answer
                  </div>
                  <p className="text-slate-100 leading-relaxed">{selectedQ.modelAnswer}</p>
                </div>

                <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800 text-xs">
                  <div className="text-[10px] font-mono uppercase text-cyan-400 mb-1">Real-World Enterprise Example</div>
                  <p className="text-slate-300">{selectedQ.realWorldExample}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-800">
                    <div className="text-[10px] font-mono uppercase text-indigo-300 mb-1.5">Likely Follow-Up Questions</div>
                    <ul className="list-disc pl-4 space-y-1 text-slate-300">
                      {selectedQ.followUpQuestions.map((f: string, i: number) => <li key={i}>{f}</li>)}
                    </ul>
                  </div>
                  <div className="p-3 rounded-lg bg-red-500/5 border border-red-500/30">
                    <div className="text-[10px] font-mono uppercase text-red-400 mb-1.5 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> Common Incorrect Answers
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-red-200/90">
                      {selectedQ.commonIncorrectAnswers.map((c: string, i: number) => <li key={i}>{c}</li>)}
                    </ul>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        /* SCORED MOCK INTERVIEW MODE */
        <div className="soc-panel rounded-xl p-5 space-y-4">
          <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white">Scored Mock Interview Session ({mockSubset.length} Questions)</h2>
              <p className="text-xs text-slate-400">
                Write structured SOC Lead responses covering technical mechanics, escalation priorities, and executive governance. Responses are graded against core enterprise rubric criteria and persisted to your readiness score.
              </p>
            </div>
            <button
              onClick={submitMock}
              disabled={submitting}
              className="px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0"
            >
              {submitting ? 'Scoring Session...' : 'Submit & Grade Mock Interview'}
            </button>
          </div>

          {mockResult && (
            <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/40 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-base font-bold text-white">
                  Mock Interview Overall Score: <span className="text-cyan-300 font-mono">{mockResult.overallScore}%</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(mockResult.categoryScores || {}).map(([cat, sc]: [string, any]) => (
                    <span key={cat} className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-emerald-300">
                      {cat}: {sc}%
                    </span>
                  ))}
                </div>
              </div>
              <p className="text-xs text-slate-200">{mockResult.feedbackSummary}</p>
            </div>
          )}

          <div className="space-y-4">
            {mockSubset.map((q: any, idx: number) => {
              const scored = mockResult?.scoredResponses?.find((r: any) => r.questionId === q.id);
              return (
                <div key={q.id} className="p-4 rounded-lg bg-slate-900/75 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-cyan-400">Question {idx + 1} · {q.category.replace(/_/g, ' ')}</span>
                    {scored && <span className="text-emerald-400 font-bold">Score: {scored.score}%</span>}
                  </div>
                  <div className="text-xs font-bold text-white">{q.question}</div>
                  <textarea
                    rows={3}
                    value={mockAnswers[q.id] || ''}
                    onChange={(e) => setMockAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Type your structured SOC Operations Lead response..."
                    className="w-full px-3 py-2 text-xs rounded bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
                  />
                  {scored && (
                    <div className="p-2.5 rounded bg-slate-950 border border-slate-800 text-xs space-y-1">
                      <div className="text-emerald-400 font-mono text-[10px]">
                        Rubric Concepts Covered: {scored.matchedKeywords.join(', ') || 'None'}
                      </div>
                      {scored.missingKeywords.length > 0 && (
                        <div className="text-amber-300 font-mono text-[10px]">
                          Strengthen With: {scored.missingKeywords.join(', ')}
                        </div>
                      )}
                      <div className="text-slate-300 pt-1">
                        <strong className="text-cyan-300">Model Answer:</strong> {scored.modelAnswer}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
