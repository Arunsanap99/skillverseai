import React, { useState, useEffect } from 'react';
import {
  Layers,
  Sparkles,
  Shuffle,
  ChevronLeft,
  ChevronRight,
  Check,
  RotateCcw,
  Trash2,
  Edit3,
  Bot,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { studyStudioApi } from '../../services/studyAssistantService';
import { toast } from 'sonner';

export const StudyFlashcardsView = ({
  decks = [],
  documents = [],
  courses = [],
  notes = [],
  onRefresh,
  onAskTutorContext,
}) => {
  const readyDocs = documents.filter((d) => d.status === 'ready');

  const [sourceMode, setSourceMode] = useState('document');
  const [documentId, setDocumentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [noteId, setNoteId] = useState('');
  const [selectedText, setSelectedText] = useState('');
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(8);
  const [generating, setGenerating] = useState(false);

  const [activeDeckId, setActiveDeckId] = useState(decks[0]?.id || '');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [shuffledOrder, setShuffledOrder] = useState(null);
  const [editModal, setEditModal] = useState(null);

  useEffect(() => {
    if (!activeDeckId && decks.length > 0) setActiveDeckId(decks[0].id);
  }, [decks, activeDeckId]);

  const activeDeck = decks.find((d) => d.id === activeDeckId) || decks[0] || null;
  const rawCards = activeDeck?.cards || [];
  const cards = shuffledOrder
    ? shuffledOrder.map((id) => rawCards.find((c) => c.id === id)).filter(Boolean)
    : rawCards;
  const currentCard = cards[Math.min(cardIndex, Math.max(0, cards.length - 1))] || null;

  const handleGenerate = async (e) => {
    e.preventDefault();
    try {
      setGenerating(true);
      const deck = await studyStudioApi.generateFlashcards({
        documentId: sourceMode === 'document' ? documentId : '',
        courseId: sourceMode === 'course' ? courseId : '',
        noteId: sourceMode === 'note' ? noteId : '',
        selectedText: sourceMode === 'text' ? selectedText : '',
        topic: topic.trim(),
        count: Number(count) || 8,
      });
      toast.success(`Created deck with ${deck?.cards?.length || 0} flashcards`);
      setActiveDeckId(deck.id);
      setCardIndex(0);
      setFlipped(false);
      setShuffledOrder(null);
      await onRefresh?.();
    } catch (err) {
      toast.error(err?.message || 'Failed to generate flashcards');
    } finally {
      setGenerating(false);
    }
  };

  const handleReview = async (outcome) => {
    if (!activeDeck || !currentCard) return;
    await studyStudioApi.reviewFlashcard(activeDeck.id, currentCard.id, outcome);
    toast.success(outcome === 'known' ? 'Marked Known (scheduled)' : 'Queued for Review Again');
    setFlipped(false);
    if (cardIndex < cards.length - 1) setCardIndex((i) => i + 1);
    await onRefresh?.();
  };

  const handleShuffle = () => {
    const ids = rawCards.map((c) => c.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setShuffledOrder(ids);
    setCardIndex(0);
    setFlipped(false);
  };

  const handleSaveCardEdit = async (e) => {
    e.preventDefault();
    if (!activeDeck || !editModal) return;
    await studyStudioApi.updateFlashcard(activeDeck.id, editModal.id, {
      front: editModal.front,
      back: editModal.back,
    });
    setEditModal(null);
    toast.success('Flashcard updated');
    await onRefresh?.();
  };

  const handleDeleteCard = async (cardId) => {
    if (!activeDeck) return;
    await studyStudioApi.deleteFlashcard(activeDeck.id, cardId);
    setCardIndex(0);
    setFlipped(false);
    toast.success('Card removed');
    await onRefresh?.();
  };

  const knownCount = rawCards.filter((c) => c.status === 'known').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Layers className="w-5 h-5 text-indigo-400" />
          <span>Flashcards &amp; Spaced Repetition</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
          Generate flip cards from PDFs, courses, AI notes, or text excerpts with spaced-repetition intervals
        </p>
      </div>

      {/* Generator */}
      <Card className="p-4 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
        <form onSubmit={handleGenerate} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3 space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Source Type</label>
            <select
              value={sourceMode}
              onChange={(e) => setSourceMode(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
            >
              <option value="document">Uploaded PDF / Document</option>
              <option value="course">Saved Course / Chapter</option>
              <option value="note">AI Notes</option>
              <option value="text">Selected / Pasted Text</option>
            </select>
          </div>

          <div className="md:col-span-4 space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Source Material</label>
            {sourceMode === 'document' && (
              <select
                value={documentId}
                onChange={(e) => setDocumentId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
              >
                <option value="">Select Ready Document...</option>
                {readyDocs.map((d) => (
                  <option key={d.id} value={d.id}>{d.title}</option>
                ))}
              </select>
            )}
            {sourceMode === 'course' && (
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
              >
                <option value="">Select Course...</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            )}
            {sourceMode === 'note' && (
              <select
                value={noteId}
                onChange={(e) => setNoteId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
              >
                <option value="">Select AI Note...</option>
                {notes.map((n) => (
                  <option key={n.id} value={n.id}>{n.title}</option>
                ))}
              </select>
            )}
            {sourceMode === 'text' && (
              <input
                type="text"
                value={selectedText}
                onChange={(e) => setSelectedText(e.target.value)}
                placeholder="Paste excerpt to turn into cards..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
              />
            )}
          </div>

          <div className="md:col-span-3 space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Topic Focus</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Time Complexity"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div className="md:col-span-2 flex gap-2">
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="px-2 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
            >
              {[6, 8, 12, 16].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
            <Button type="submit" variant="primary" size="sm" disabled={generating} className="flex-1 rounded-xl">
              <Sparkles className="w-3.5 h-3.5 mr-1" />
              {generating ? '...' : 'Create'}
            </Button>
          </div>
        </form>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Saved Decks */}
        <Card className="lg:col-span-4 p-4 space-y-3 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Saved Decks ({decks.length})</div>
          <div className="space-y-2 max-h-[460px] overflow-y-auto">
            {decks.map((d) => {
              const total = (d.cards || []).length;
              const known = (d.cards || []).filter((c) => c.status === 'known').length;
              return (
                <div
                  key={d.id}
                  onClick={() => {
                    setActiveDeckId(d.id);
                    setCardIndex(0);
                    setFlipped(false);
                    setShuffledOrder(null);
                  }}
                  className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between gap-2 ${
                    activeDeck?.id === d.id
                      ? 'border-indigo-500/60 bg-indigo-500/10'
                      : 'border-slate-200 dark:border-[#29354D] bg-slate-50 dark:bg-[#161E32]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{d.title}</div>
                    <div className="text-[10px] text-slate-400">{known}/{total} mastered</div>
                  </div>
                  <button
                    type="button"
                    onClick={async (e) => {
                      e.stopPropagation();
                      await studyStudioApi.deleteFlashcardDeck(d.id);
                      if (activeDeckId === d.id) setActiveDeckId('');
                      onRefresh?.();
                    }}
                    className="text-slate-400 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Active Study Card */}
        <Card className="lg:col-span-8 p-5 space-y-4 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
          {!currentCard ? (
            <div className="h-72 flex items-center justify-center text-xs text-slate-500 dark:text-[#B4BFD6]">
              Select or generate a flashcard deck to begin reviewing.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">{activeDeck.title}</h2>
                  <p className="text-[11px] text-slate-400">
                    Card {cardIndex + 1} of {cards.length} • {knownCount} known • Interval: {currentCard.intervalDays || 0}d
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button size="sm" variant="outline" onClick={handleShuffle} className="rounded-xl text-xs">
                    <Shuffle className="w-3.5 h-3.5 mr-1" /> Shuffle
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditModal({ ...currentCard })}
                    className="rounded-xl text-xs"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDeleteCard(currentCard.id)}
                    className="rounded-xl text-xs text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="w-full min-h-[220px] p-6 rounded-2xl border border-indigo-500/30 bg-slate-50 dark:bg-[#161E32] flex flex-col items-center justify-center text-center gap-3 cursor-pointer transition-all"
              >
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400 text-[10px] font-bold uppercase">
                  {flipped ? 'Back (Answer)' : 'Front (Prompt)'} • Click to Flip
                </span>
                <p className="text-base font-bold text-slate-900 dark:text-white max-w-xl">
                  {flipped ? currentCard.back : currentCard.front}
                </p>
                {currentCard.sourcePage && (
                  <span className="text-[11px] text-slate-400">Source Page {currentCard.sourcePage}</span>
                )}
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={cardIndex === 0}
                    onClick={() => {
                      setCardIndex((i) => Math.max(0, i - 1));
                      setFlipped(false);
                    }}
                  >
                    <ChevronLeft className="w-4 h-4" /> Prev
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={cardIndex >= cards.length - 1}
                    onClick={() => {
                      setCardIndex((i) => Math.min(cards.length - 1, i + 1));
                      setFlipped(false);
                    }}
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      onAskTutorContext?.({
                        contextType: 'flashcard',
                        documentId: activeDeck.documentId || '',
                        question: `Explain this flashcard concept in depth: "${currentCard.front}" — "${currentCard.back}"`,
                        contextPayload: currentCard,
                      })
                    }
                  >
                    <Bot className="w-3.5 h-3.5 mr-1" /> Explain
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleReview('review_again')}>
                    <RotateCcw className="w-3.5 h-3.5 mr-1" /> Review Again
                  </Button>
                  <Button size="sm" variant="primary" onClick={() => handleReview('known')}>
                    <Check className="w-3.5 h-3.5 mr-1" /> Known
                  </Button>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      {editModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveCardEdit} className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Edit Flashcard</h3>
            <textarea
              rows={3}
              value={editModal.front}
              onChange={(e) => setEditModal((m) => ({ ...m, front: e.target.value }))}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
            />
            <textarea
              rows={3}
              value={editModal.back}
              onChange={(e) => setEditModal((m) => ({ ...m, back: e.target.value }))}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => setEditModal(null)}>Cancel</Button>
              <Button type="submit" size="sm" variant="primary">Save</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
