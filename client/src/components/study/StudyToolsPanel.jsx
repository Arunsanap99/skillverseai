import React, { useState } from 'react';
import { GlobalLoader } from '../common/GlobalLoader';
import { BookOpen, BrainCircuit, Layers, Network, Calendar, CheckCircle2, RotateCw, Loader2 } from 'lucide-react';
import api from '../../services/api';
import { Button } from '../ui/Button';
import { toast } from 'sonner';

export const StudyToolsPanel = ({ defaultTopic = 'Database Normalization', contextText = '' }) => {
  const [activeTool, setActiveTool] = useState('notes');
  const [topic, setTopic] = useState(defaultTopic);
  const [loading, setLoading] = useState(false);

  const [notes, setNotes] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [cards, setCards] = useState([]);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [mindMap, setMindMap] = useState(null);
  const [plan, setPlan] = useState([]);

  const runGenerate = async () => {
    if (!topic.trim()) return toast.error('Enter a topic first');
    setLoading(true);
    try {
      if (activeTool === 'notes') {
        const res = await api.post('/study/generate-notes', { topic, format: 'Exam Revision Notes', context: contextText });
        setNotes(res.data?.data);
      } else if (activeTool === 'quiz') {
        const res = await api.post('/study/generate-quiz', { topic, count: 5, difficulty: 'Medium', context: contextText });
        setQuiz(res.data?.data);
        setAnswers({});
        setQuizSubmitted(false);
      } else if (activeTool === 'flashcards') {
        const res = await api.post('/study/generate-flashcards', { topic, count: 6, context: contextText });
        setCards(res.data?.data?.cards || []);
        setCardIdx(0);
        setFlipped(false);
      } else if (activeTool === 'mindmap') {
        const res = await api.post('/study/generate-mindmap', { topic, context: contextText });
        setMindMap(res.data?.data?.tree || null);
      } else if (activeTool === 'planner') {
        const res = await api.post('/study/generate-plan', { subjects: [topic], dailyHours: 2, days: 7 });
        setPlan(res.data?.data?.plan || []);
      }
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Generation failed');
    } finally {
      setLoading(false);
    }
  };

  const tools = [
    { id: 'notes', label: 'AI Notes', Icon: BookOpen },
    { id: 'quiz', label: 'Quiz', Icon: BrainCircuit },
    { id: 'flashcards', label: 'Flashcards', Icon: Layers },
    { id: 'mindmap', label: 'Mind Map', Icon: Network },
    { id: 'planner', label: 'Planner', Icon: Calendar },
  ];

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-[#24324E] bg-white dark:bg-[#11182B] p-4 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {tools.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTool(id)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
              activeTool === id
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-[#1A2540] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#223052]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Enter topic or chapter..."
          className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#161D2E] text-sm text-slate-900 dark:text-white"
        />
        <Button onClick={runGenerate} disabled={loading} className="shrink-0">
          {loading ? <GlobalLoader variant="button" inline className="mr-1.5" /> : null}
          Generate
        </Button>
      </div>

      {activeTool === 'notes' && notes && (
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#161D2E] border border-slate-200 dark:border-[#24324E] text-sm whitespace-pre-wrap text-slate-800 dark:text-slate-200">
          {notes.content}
        </div>
      )}

      {activeTool === 'quiz' && quiz?.questions?.length > 0 && (
        <div className="space-y-3">
          {quiz.questions.map((q, idx) => (
            <div key={q.id || idx} className="p-3 rounded-xl border border-slate-200 dark:border-[#24324E] space-y-2">
              <p className="text-sm font-medium text-slate-900 dark:text-white">{idx + 1}. {q.question}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(q.options || []).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => !quizSubmitted && setAnswers((p) => ({ ...p, [q.id]: opt }))}
                    className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                      answers[q.id] === opt
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-[#24324E] text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {quizSubmitted && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  Answer: {q.correctAnswer} — {q.explanation}
                </p>
              )}
            </div>
          ))}
          {!quizSubmitted && (
            <Button onClick={() => setQuizSubmitted(true)} className="w-full sm:w-auto">
              Submit Quiz
            </Button>
          )}
        </div>
      )}

      {activeTool === 'flashcards' && cards.length > 0 && (
        <div className="space-y-3">
          <div
            onClick={() => setFlipped((f) => !f)}
            className="p-6 rounded-2xl border border-indigo-500/30 bg-indigo-500/5 text-center cursor-pointer min-h-[140px] flex flex-col items-center justify-center gap-2"
          >
            <span className="text-[11px] uppercase tracking-wider text-indigo-500">{flipped ? 'Answer' : 'Question'} ({cardIdx + 1}/{cards.length})</span>
            <p className="text-base font-medium text-slate-900 dark:text-white">
              {flipped ? cards[cardIdx].back : cards[cardIdx].front}
            </p>
            <span className="inline-flex items-center gap-1 text-xs text-slate-500"><RotateCw className="w-3 h-3" /> Tap to flip</span>
          </div>
          <div className="flex flex-wrap gap-2 justify-center">
            {['Again', 'Hard', 'Good', 'Easy'].map((rating) => (
              <Button
                key={rating}
                variant="outline"
                size="sm"
                onClick={() => {
                  setFlipped(false);
                  setCardIdx((i) => (i + 1) % cards.length);
                  toast.success(`Marked "${rating}"`);
                }}
              >
                {rating}
              </Button>
            ))}
          </div>
        </div>
      )}

      {activeTool === 'mindmap' && mindMap && (
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#161D2E] border border-slate-200 dark:border-[#24324E] space-y-2">
          <p className="text-sm font-bold text-indigo-600 dark:text-indigo-400">{mindMap.label}</p>
          <div className="pl-4 border-l-2 border-indigo-500/30 space-y-2">
            {(mindMap.children || []).map((branch, i) => (
              <div key={i}>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{branch.label}</p>
                <div className="pl-3 flex flex-wrap gap-1.5 mt-1">
                  {(branch.children || []).map((leaf, j) => (
                    <span key={j} className="px-2 py-0.5 rounded-md bg-white dark:bg-[#11182B] border border-slate-200 dark:border-[#24324E] text-xs text-slate-600 dark:text-slate-300">
                      {leaf.label}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTool === 'planner' && plan.length > 0 && (
        <div className="space-y-2">
          {plan.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPlan((prev) => prev.map((p) => (p.id === item.id ? { ...p, completed: !p.completed } : p)))}
              className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-[#24324E] text-left cursor-pointer"
            >
              <div>
                <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{item.day} · {item.subject}</span>
                <p className={`text-sm ${item.completed ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>{item.task}</p>
              </div>
              <CheckCircle2 className={`w-5 h-5 shrink-0 ${item.completed ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600'}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
