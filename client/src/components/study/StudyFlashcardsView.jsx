import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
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
  Volume2,
  Pause,
  Play,
  Square,
  RotateCw,
  Bookmark,
  Maximize2,
  Minimize2,
  Search,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { studyStudioApi } from '../../services/studyAssistantService';
import { useSpeechReader } from '../../hooks/useSpeechReader';
import { toast } from 'sonner';

const BOOKMARKS_KEY = 'skillverse_flashcard_bookmarks_v1';

const loadBookmarks = () => {
  try {
    return JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || '{}') || {};
  } catch {
    return {};
  }
};

export const StudyFlashcardsView = ({
  decks = [],
  documents = [],
  courses = [],
  notes = [],
  onRefresh,
  onAskTutorContext,
}) => {
  const readyDocs = documents.filter((d) => d.status === 'ready');
  const tts = useSpeechReader();

  const [sourceMode, setSourceMode] = useState('document');
  const [documentId, setDocumentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [noteId, setNoteId] = useState('');
  const [selectedText, setSelectedText] = useState('');
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(8);
  const [generating, setGenerating] = useState(false);

  const [activeDeckId, setActiveDeckId] = useState(decks[0]?.id || '');
  const [deckSearch, setDeckSearch] = useState('');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [shuffledOrder, setShuffledOrder] = useState(null);
  const [editModal, setEditModal] = useState(null);
  const [autoRead, setAutoRead] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [bookmarks, setBookmarks] = useState(loadBookmarks);
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState(false);

  const touchStartX = useRef(null);
  const studyContainerRef = useRef(null);

  useEffect(() => {
    if (!activeDeckId && decks.length > 0) setActiveDeckId(decks[0].id);
  }, [decks, activeDeckId]);

  const filteredDecks = useMemo(() => {
    const q = deckSearch.trim().toLowerCase();
    if (!q) return decks;
    return decks.filter((d) => String(d.title || '').toLowerCase().includes(q));
  }, [decks, deckSearch]);

  const activeDeck = decks.find((d) => d.id === activeDeckId) || decks[0] || null;
  const rawCards = activeDeck?.cards || [];
  const deckBookmarks = bookmarks[activeDeck?.id] || [];

  const orderedCards = useMemo(() => {
    const base = shuffledOrder
      ? shuffledOrder.map((id) => rawCards.find((c) => c.id === id)).filter(Boolean)
      : rawCards;
    return showBookmarkedOnly ? base.filter((c) => deckBookmarks.includes(c.id)) : base;
  }, [rawCards, shuffledOrder, showBookmarkedOnly, deckBookmarks]);

  const currentCard = orderedCards[Math.min(cardIndex, Math.max(0, orderedCards.length - 1))] || null;
  const isBookmarked = Boolean(currentCard && deckBookmarks.includes(currentCard.id));

  // Stop audio automatically when switching cards or decks
  useEffect(() => {
    tts.stop();
    if (autoRead && currentCard) {
      tts.speak(flipped ? currentCard.back : currentCard.front);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardIndex, activeDeck?.id, flipped, autoRead]);

  const toggleBookmark = useCallback(() => {
    if (!activeDeck || !currentCard) return;
    setBookmarks((prev) => {
      const existing = prev[activeDeck.id] || [];
      const nextIds = existing.includes(currentCard.id)
        ? existing.filter((id) => id !== currentCard.id)
        : [...existing, currentCard.id];
      const next = { ...prev, [activeDeck.id]: nextIds };
      try {
        localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  }, [activeDeck, currentCard]);

  const goPrev = useCallback(() => {
    setCardIndex((i) => Math.max(0, i - 1));
    setFlipped(false);
  }, []);

  const goNext = useCallback(() => {
    setCardIndex((i) => Math.min(Math.max(0, orderedCards.length - 1), i + 1));
    setFlipped(false);
  }, [orderedCards.length]);

  const handleShuffle = useCallback(() => {
    const ids = rawCards.map((c) => c.id);
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setShuffledOrder(ids);
    setCardIndex(0);
    setFlipped(false);
    toast.success('Deck shuffled');
  }, [rawCards]);

  // Keyboard shortcuts (ignored while typing in inputs/modals)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (editModal) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!currentCard) return;
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === 'ArrowLeft') {
        goPrev();
      } else if (e.key === 'ArrowRight') {
        goNext();
      } else if (e.key.toLowerCase() === 's') {
        handleShuffle();
      } else if (e.key.toLowerCase() === 'b') {
        toggleBookmark();
      } else if (e.key.toLowerCase() === 'v') {
        if (tts.speaking) tts.togglePause();
        else tts.speak(flipped ? currentCard.back : currentCard.front);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editModal, currentCard, flipped, goPrev, goNext, handleShuffle, toggleBookmark, tts]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && studyContainerRef.current?.requestFullscreen) {
        await studyContainerRef.current.requestFullscreen();
        setFullscreen(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setFullscreen(false);
      }
    } catch {
      setFullscreen((f) => !f);
    }
  };

  useEffect(() => {
    const onFsChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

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
    tts.stop();
    await studyStudioApi.reviewFlashcard(activeDeck.id, currentCard.id, outcome);
    toast.success(outcome === 'known' ? 'Marked Known (scheduled)' : 'Queued for Review Again');
    setFlipped(false);
    if (cardIndex < orderedCards.length - 1) setCardIndex((i) => i + 1);
    await onRefresh?.();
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
    tts.stop();
    await studyStudioApi.deleteFlashcard(activeDeck.id, cardId);
    setCardIndex(0);
    setFlipped(false);
    toast.success('Card removed');
    await onRefresh?.();
  };

  const knownCount = rawCards.filter((c) => c.status === 'known').length;
  const masteryPct = rawCards.length ? Math.round((knownCount / rawCards.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Layers className="w-5 h-5 text-indigo-500" />
          <span>AI Flashcards &amp; Spaced Repetition</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
          3D flip cards with EN/HI/MR voice playback, bookmarks, swipe gestures, keyboard shortcuts, and FSRS scheduling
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
                  <option key={d.id} value={d.id}>{d.name}</option>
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
                <option value="">Select Saved Note...</option>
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
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Focus Topic</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. ACID Properties"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div className="md:col-span-1 space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Cards</label>
            <input
              type="number"
              min={3}
              max={20}
              value={count}
              onChange={(e) => setCount(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div className="md:col-span-1">
            <Button type="submit" disabled={generating} className="w-full rounded-xl text-xs h-[34px]">
              <Sparkles className="w-3.5 h-3.5 mr-1" />
              {generating ? '...' : 'Create'}
            </Button>
          </div>
        </form>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Saved Decks */}
        <Card className="lg:col-span-4 p-4 space-y-3 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Saved Decks ({filteredDecks.length})
            </div>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={deckSearch}
              onChange={(e) => setDeckSearch(e.target.value)}
              placeholder="Search decks..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div className="space-y-2 max-h-[440px] overflow-y-auto">
            {filteredDecks.map((d) => {
              const total = (d.cards || []).length;
              const known = (d.cards || []).filter((c) => c.status === 'known').length;
              const pct = total ? Math.round((known / total) * 100) : 0;
              return (
                <div
                  key={d.id}
                  onClick={() => {
                    tts.stop();
                    setActiveDeckId(d.id);
                    setCardIndex(0);
                    setFlipped(false);
                    setShuffledOrder(null);
                    setShowBookmarkedOnly(false);
                  }}
                  className={`p-3 rounded-xl border cursor-pointer space-y-1.5 transition-colors ${
                    activeDeck?.id === d.id
                      ? 'border-indigo-500/60 bg-indigo-50 dark:bg-indigo-500/10'
                      : 'border-slate-200 dark:border-[#29354D] bg-slate-50 dark:bg-[#161E32] hover:border-indigo-300 dark:hover:border-indigo-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{d.title}</div>
                    <button
                      type="button"
                      aria-label="Delete deck"
                      onClick={async (e) => {
                        e.stopPropagation();
                        await studyStudioApi.deleteFlashcardDeck(d.id);
                        if (activeDeckId === d.id) setActiveDeckId('');
                        onRefresh?.();
                      }}
                      className="text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                    <span>{known}/{total} mastered</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-1 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                    <div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            {filteredDecks.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-6">No matching decks found.</p>
            )}
          </div>
        </Card>

        {/* Active Study Card */}
        <div
          ref={studyContainerRef}
          className={`lg:col-span-8 rounded-2xl ${fullscreen ? 'bg-white dark:bg-[#0B1222] p-6 flex flex-col justify-center min-h-screen' : ''}`}
        >
          <Card className="p-5 space-y-4 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
            {!currentCard ? (
              <div className="h-72 flex items-center justify-center text-xs text-slate-500 dark:text-[#B4BFD6]">
                {showBookmarkedOnly
                  ? 'No bookmarked cards in this deck yet.'
                  : 'Select or generate a flashcard deck to begin reviewing.'}
              </div>
            ) : (
              <>
                {/* Deck header & mastery bar */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white">{activeDeck.title}</h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Card {cardIndex + 1} of {orderedCards.length} • {knownCount} known ({masteryPct}%) • Interval: {currentCard.intervalDays || 0}d
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        size="sm"
                        variant={showBookmarkedOnly ? 'primary' : 'outline'}
                        onClick={() => {
                          setShowBookmarkedOnly((v) => !v);
                          setCardIndex(0);
                          setFlipped(false);
                        }}
                        className="rounded-xl text-xs"
                        title="Show bookmarked cards"
                      >
                        <Bookmark className={`w-3.5 h-3.5 mr-1 ${showBookmarkedOnly ? 'fill-current' : ''}`} />
                        {deckBookmarks.length}
                      </Button>
                      <Button size="sm" variant="outline" onClick={handleShuffle} className="rounded-xl text-xs" title="Shuffle (S)">
                        <Shuffle className="w-3.5 h-3.5 mr-1" /> Shuffle
                      </Button>
                      <Button size="sm" variant="outline" onClick={toggleFullscreen} className="rounded-xl text-xs" title="Fullscreen">
                        {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setEditModal({ ...currentCard })} className="rounded-xl text-xs" title="Edit card">
                        <Edit3 className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleDeleteCard(currentCard.id)} className="rounded-xl text-xs text-rose-500" title="Delete card">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 to-cyan-500 rounded-full transition-all duration-300"
                      style={{ width: `${masteryPct}%` }}
                    />
                  </div>
                </div>

                {/* Voice Toolbar (Free Browser SpeechSynthesis: EN / HI / MR) */}
                {tts.supported && (
                  <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-[#161E32] border border-slate-200/80 dark:border-[#29354D]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Volume2 className="w-3.5 h-3.5 text-indigo-500 mr-0.5" />
                      <select
                        aria-label="Voice language"
                        value={tts.lang}
                        onChange={(e) => { tts.stop(); tts.setLang(e.target.value); }}
                        className="px-2 py-1 rounded-lg border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] text-[11px] font-medium text-slate-800 dark:text-white"
                      >
                        <option value="en">English</option>
                        <option value="hi">Hindi</option>
                        <option value="mr">Marathi</option>
                      </select>
                      <select
                        aria-label="Playback speed"
                        value={tts.rate}
                        onChange={(e) => tts.setRate(Number(e.target.value))}
                        className="px-2 py-1 rounded-lg border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] text-[11px] font-medium text-slate-800 dark:text-white"
                      >
                        <option value={0.75}>0.75x</option>
                        <option value={1}>1x</option>
                        <option value={1.25}>1.25x</option>
                        <option value={1.5}>1.5x</option>
                      </select>
                      <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300 ml-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={autoRead}
                          onChange={(e) => setAutoRead(e.target.checked)}
                          className="rounded border-slate-300 text-indigo-600"
                        />
                        Auto-read
                      </label>
                    </div>
                    <div className="flex items-center gap-1">
                      {!tts.speaking ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => tts.speak(flipped ? currentCard.back : currentCard.front)}
                          className="rounded-lg text-[11px] h-7 px-2.5"
                          title="Read aloud (V)"
                        >
                          <Play className="w-3 h-3 mr-1" /> Listen
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" onClick={tts.togglePause} className="rounded-lg text-[11px] h-7 px-2.5">
                          {tts.paused ? <Play className="w-3 h-3 mr-1" /> : <Pause className="w-3 h-3 mr-1" />}
                          {tts.paused ? 'Resume' : 'Pause'}
                        </Button>
                      )}
                      <Button size="sm" variant="outline" onClick={tts.replay} className="rounded-lg text-[11px] h-7 px-2" title="Replay">
                        <RotateCw className="w-3 h-3" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={tts.stop} className="rounded-lg text-[11px] h-7 px-2" title="Stop">
                        <Square className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* 3D Flip Card with Touch Swipe */}
                <div
                  className="relative w-full"
                  style={{ perspective: '1200px' }}
                  onTouchStart={(e) => { touchStartX.current = e.touches[0]?.clientX ?? null; }}
                  onTouchEnd={(e) => {
                    if (touchStartX.current == null) return;
                    const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
                    touchStartX.current = null;
                    if (dx > 60) goPrev();
                    else if (dx < -60) goNext();
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setFlipped((f) => !f)}
                    aria-label={flipped ? 'Show question' : 'Show answer'}
                    className="relative w-full min-h-[250px] text-center cursor-pointer transition-transform duration-500 motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-2xl"
                    style={{
                      transformStyle: 'preserve-3d',
                      transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                    }}
                  >
                    {/* Front face */}
                    <div
                      className="absolute inset-0 p-6 rounded-2xl border border-indigo-200 dark:border-indigo-500/30 bg-gradient-to-br from-white via-indigo-50/40 to-slate-50 dark:from-[#161E32] dark:via-[#18223A] dark:to-[#11182B] shadow-sm flex flex-col items-center justify-center gap-3"
                      style={{ backfaceVisibility: 'hidden' }}
                    >
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 text-[10px] font-bold uppercase tracking-wide">
                        Question • Space / Click to Flip
                      </span>
                      <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white max-w-xl leading-relaxed">
                        {currentCard.front}
                      </p>
                      {currentCard.sourcePage && (
                        <span className="text-[11px] text-slate-400">Source Page {currentCard.sourcePage}</span>
                      )}
                    </div>

                    {/* Back face */}
                    <div
                      className="absolute inset-0 p-6 rounded-2xl border border-emerald-200 dark:border-emerald-500/30 bg-gradient-to-br from-emerald-50/60 via-white to-cyan-50/40 dark:from-[#0F242A] dark:via-[#142033] dark:to-[#11182B] shadow-sm flex flex-col items-center justify-center gap-3"
                      style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                    >
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold uppercase tracking-wide">
                        Answer • Click to Flip Back
                      </span>
                      <p className="text-sm sm:text-base font-medium text-slate-800 dark:text-slate-100 max-w-xl leading-relaxed">
                        {currentCard.back}
                      </p>
                    </div>
                  </button>
                </div>

                {/* Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" disabled={cardIndex === 0} onClick={goPrev}>
                      <ChevronLeft className="w-4 h-4" /> Prev
                    </Button>
                    <Button size="sm" variant="outline" disabled={cardIndex >= orderedCards.length - 1} onClick={goNext}>
                      Next <ChevronRight className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant={isBookmarked ? 'primary' : 'outline'}
                      onClick={toggleBookmark}
                      title="Bookmark card (B)"
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        onAskTutorContext?.({
                          contextType: 'flashcard',
                          documentId: activeDeck.documentId || '',
                          question: `Explain this flashcard concept in depth with an example: "${currentCard.front}" — "${currentCard.back}"`,
                          contextPayload: currentCard,
                        })
                      }
                    >
                      <Bot className="w-3.5 h-3.5 mr-1" /> AI Explain
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleReview('review_again')}>
                      <RotateCcw className="w-3.5 h-3.5 mr-1" /> Review Again
                    </Button>
                    <Button size="sm" variant="primary" onClick={() => handleReview('known')}>
                      <Check className="w-3.5 h-3.5 mr-1" /> Known
                    </Button>
                  </div>
                </div>

                <p className="text-[10px] text-slate-400 text-center">
                  Shortcuts: Space flip • ←/→ navigate • S shuffle • B bookmark • V listen/pause • Swipe left/right on mobile
                </p>
              </>
            )}
          </Card>
        </div>
      </div>

      {editModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveCardEdit} className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Edit Flashcard</h3>
            <textarea
              rows={3}
              value={editModal.front}
              onChange={(e) => setEditModal((m) => ({ ...m, front: e.target.value }))}
              placeholder="Question / Front"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
            />
            <textarea
              rows={3}
              value={editModal.back}
              onChange={(e) => setEditModal((m) => ({ ...m, back: e.target.value }))}
              placeholder="Answer / Back"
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
