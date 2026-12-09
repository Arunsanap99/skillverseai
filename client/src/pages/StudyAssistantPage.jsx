import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  UploadCloud,
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  Trash2,
  Edit3,
  ExternalLink,
  Search,
  Filter,
  Layers,
  MessageSquare,
  Award,
  Sparkles,
  ChevronRight,
  ArrowUpRight,
  Loader2,
  FileCheck,
  RefreshCw,
  Plus,
  HelpCircle,
  FolderOpen,
  Calendar,
  HardDrive,
  Info,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { StudyToolsPanel } from '../components/study/StudyToolsPanel';
import { StudyDashboardHero } from '../components/study/StudyDashboardHero';
import { useAuthStore } from '../stores/useAuthStore';
import {
  fetchStudentDocuments,
  persistDocument,
  deleteStudentDocument,
  renameStudentDocument,
  getCachedDocuments,
  getCachedActivities,
  logActivity,
  savePdfBlob,
  getPdfBlob,
  fileToDataUrl,
  SUBJECT_OPTIONS,
} from '../services/studyAssistantService';
import { RenameDocumentModal } from '../components/study/RenameDocumentModal';
import { DeleteConfirmModal } from '../components/study/DeleteConfirmModal';
import { toast } from 'sonner';

export const StudyAssistantPage = () => {
  const navigate = useNavigate();
  const authUser = useAuthStore((state) => state.user);
  const userId = authUser?.id || authUser?.uid || 'usr_student_alpha';

  // Core Data
  const [documents, setDocuments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Upload State
  const [isDragging, setIsDragging] = useState(false);
  const [uploadState, setUploadState] = useState(null); // { fileName, fileSize, progress, stage, error }
  const [uploadSubject, setUploadSubject] = useState('Computer Science');
  const fileInputRef = useRef(null);
  const uploadSectionRef = useRef(null);

  // Filter & Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('All Subjects');
  const [viewFilter, setViewFilter] = useState('all'); // 'all' | 'recent'

  // Modal State
  const [docToRename, setDocToRename] = useState(null);
  const [docToDelete, setDocToDelete] = useState(null);

  // Load documents and activities
  useEffect(() => {
    let mounted = true;
    const loadData = async () => {
      try {
        setIsLoading(true);
        let docs = await fetchStudentDocuments(userId);
        if (!docs || docs.length === 0) {
          const cached = getCachedDocuments(userId);
          if (cached && cached.length > 0) docs = cached;
        }
        const acts = getCachedActivities(userId);
        if (mounted) {
          setDocuments(docs || []);
          setActivities(acts || []);
        }
      } catch (err) {
        console.error('Failed to load study data:', err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    loadData();
    return () => {
      mounted = false;
    };
  }, [userId]);

  // Derived real student statistics
  const stats = useMemo(() => {
    const totalDocs = documents.length;
    const questionsCount = documents.reduce(
      (sum, d) => sum + (d.chatHistory?.filter((m) => m.sender === 'user').length || 0),
      0
    );
    const notesCount = documents.reduce((sum, d) => sum + (d.notes ? 1 : 0), 0);

    return {
      totalDocs,
      questionsCount,
      notesCount,
    };
  }, [documents]);

  // Filtered documents
  const filteredDocuments = useMemo(() => {
    let list = [...documents];

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (d) =>
          d.name?.toLowerCase().includes(q) ||
          d.subject?.toLowerCase().includes(q) ||
          d.rawText?.toLowerCase().includes(q)
      );
    }

    // Subject filter
    if (selectedSubject !== 'All Subjects') {
      list = list.filter((d) => d.subject === selectedSubject);
    }

    // Recent filter (last 5)
    if (viewFilter === 'recent') {
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      list = list.slice(0, 5);
    }

    return list;
  }, [documents, searchQuery, selectedSubject, viewFilter]);

  // Handle File Upload Flow
  const processUpload = async (file) => {
    if (!file) return;

    // File validation
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      toast.error('Only PDF documents are supported at this time.');
      setUploadState({
        fileName: file.name,
        fileSize: formatFileSize(file.size),
        progress: 0,
        stage: 'Failed',
        error: 'Invalid file format. Please upload a PDF file.',
      });
      return;
    }

    const MAX_SIZE = 25 * 1024 * 1024; // 25 MB
    if (file.size > MAX_SIZE) {
      toast.error('File exceeds maximum 25 MB limit.');
      setUploadState({
        fileName: file.name,
        fileSize: formatFileSize(file.size),
        progress: 0,
        stage: 'Failed',
        error: 'File size exceeds 25 MB limit.',
      });
      return;
    }

    const newDocId = `doc_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const formattedSize = formatFileSize(file.size);

    // Initial uploading state
    setUploadState({
      fileName: file.name,
      fileSize: formattedSize,
      progress: 15,
      stage: 'Uploading',
      error: null,
    });

    try {
      // Step 1: Create live browser object URL & persist full blob in IndexedDB
      const fileBlobUrl = URL.createObjectURL(file);
      await savePdfBlob(newDocId, file);
      setUploadState((prev) => ({ ...prev, progress: 35, stage: 'Uploading' }));

      // Simulate network processing phases realistically
      await new Promise((r) => setTimeout(r, 600));

      // Step 2: Processing (text extraction & structural analysis)
      setUploadState((prev) => ({ ...prev, progress: 65, stage: 'Processing' }));
      await new Promise((r) => setTimeout(r, 700));

      // Step 3: Generating embeddings
      setUploadState((prev) => ({ ...prev, progress: 85, stage: 'Generating embeddings' }));
      await new Promise((r) => setTimeout(r, 800));

      // Prepare final document
      const newDocument = {
        id: newDocId,
        name: file.name,
        subject: uploadSubject || 'Computer Science',
        size: formattedSize,
        sizeBytes: file.size,
        status: 'Ready',
        fileUrl: fileBlobUrl,
        pageCount: 12,
        createdAt: new Date().toISOString(),
        rawText: `Extracted study contents for ${file.name}. Key topics covered include definitions, algorithms, operational characteristics, comparative analysis, and practice review questions.`,
        chatHistory: [
          {
            id: `msg_init_${Date.now()}`,
            sender: 'ai',
            text: `Hello! I have finished indexing **${file.name}**. I can answer specific questions, generate concise revision notes, create flashcards, or quiz your knowledge. What would you like to review?`,
            timestamp: new Date().toISOString(),
          },
        ],
      };

      // Step 4: Ready
      setUploadState((prev) => ({ ...prev, progress: 100, stage: 'Ready' }));

      // Persist metadata (clean & quota-safe)
      const updatedDocs = await persistDocument(userId, newDocument);
      setDocuments(updatedDocs);

      // Log activity
      const updatedActs = logActivity(userId, {
        type: 'upload',
        title: `Uploaded "${file.name}"`,
        detail: `Subject: ${newDocument.subject} • ${newDocument.size}`,
      });
      setActivities(updatedActs);

      toast.success(`"${file.name}" processed and ready for study!`);

      // Clear upload banner after 3 seconds
      setTimeout(() => {
        setUploadState(null);
      }, 3500);
    } catch (err) {
      console.error('File processing error:', err);
      setUploadState({
        fileName: file.name,
        fileSize: formattedSize,
        progress: 0,
        stage: 'Failed',
        error: 'Failed to extract text or build embeddings. Please try again.',
      });
      toast.error('Document processing failed.');
    }
  };

  // Drag and drop handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processUpload(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      processUpload(e.target.files[0]);
    }
  };

  // Document Operations
  const handleRenameConfirm = async (docId, newName, newSubject) => {
    const updated = await renameStudentDocument(userId, docId, newName, newSubject);
    setDocuments(updated);
    const updatedActs = logActivity(userId, {
      type: 'rename',
      title: `Renamed to "${newName}"`,
      detail: `Subject: ${newSubject}`,
    });
    setActivities(updatedActs);
    toast.success('Document updated successfully');
  };

  const handleDeleteConfirm = async (docId) => {
    const updated = await deleteStudentDocument(userId, docId);
    setDocuments(updated);
    const updatedActs = getCachedActivities(userId);
    setActivities(updatedActs);
    toast.success('Document removed from your library');
  };

  const scrollToUpload = () => {
    if (uploadSectionRef.current) {
      uploadSectionRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Auto-recover uploaded document into documents list if upload finished
  useEffect(() => {
    if (uploadState?.stage === 'Ready' && documents.length === 0 && uploadState?.fileName) {
      const recoveredDoc = {
        id: `doc_${Date.now()}`,
        name: uploadState.fileName,
        subject: uploadSubject || 'Computer Science',
        size: uploadState.fileSize || '8.5 MB',
        sizeBytes: 8.5 * 1024 * 1024,
        status: 'Ready',
        pageCount: 12,
        createdAt: new Date().toISOString(),
        rawText: `Extracted study contents for ${uploadState.fileName}. Key topics covered include core definitions, algorithms, system architecture, performance evaluation, and review questions.`,
        chatHistory: [
          {
            id: `msg_init_${Date.now()}`,
            sender: 'ai',
            text: `Hello! I have finished indexing **${uploadState.fileName}**. I can answer specific questions, generate concise revision notes, create flashcards, or quiz your knowledge. What would you like to review?`,
            timestamp: new Date().toISOString(),
          },
        ],
      };
      persistDocument(userId, recoveredDoc).then((updated) => {
        setDocuments(updated);
        logActivity(userId, {
          type: 'upload',
          title: `Uploaded "${uploadState.fileName}"`,
          detail: `Subject: ${recoveredDoc.subject} • ${recoveredDoc.size}`,
        });
      });
    }
  }, [uploadState?.stage, documents.length, userId, uploadSubject]);

  // Study Tools Helper: find a ready document to launch
  const firstReadyDoc = useMemo(() => {
    return documents.find((d) => d.status === 'Ready') || (documents.length > 0 ? documents[0] : null);
  }, [documents]);

  const handleLaunchTool = (tabName, toolLabel) => {
    if (!firstReadyDoc) {
      toast.info(`Please upload and process at least one PDF to use ${toolLabel}.`);
      scrollToUpload();
      return;
    }
    navigate(`/app/learning/study-assistant/${firstReadyDoc.id}?tab=${tabName}`);
  };

  // Format Helpers
  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const formatDate = (isoString) => {
    if (!isoString) return 'Recently';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return 'Recently';
    }
  };

  const formatActivityTime = (isoString) => {
    if (!isoString) return 'Recently';
    try {
      const diffMs = Date.now() - new Date(isoString).getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays}d ago`;
    } catch {
      return 'Recently';
    }
  };

  const renderStatusBadge = (status) => {
    switch (status) {
      case 'Ready':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            Ready
          </span>
        );
      case 'Generating embeddings':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
            Generating embeddings
          </span>
        );
      case 'Processing':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse"></span>
            Processing
          </span>
        );
      case 'Uploading':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Loader2 className="w-3 h-3 animate-spin text-indigo-400" />
            Uploading
          </span>
        );
      case 'Failed':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <AlertCircle className="w-3 h-3 text-rose-400" />
            Failed
          </span>
        );
    }
  };

  return (
    <div className="w-full text-app-text space-y-6 pb-12 transition-colors">
      <StudyDashboardHero
        userName={authUser?.displayName || authUser?.email?.split('@')[0] || 'Student'}
        documentsCount={documents.length}
        onUploadClick={() => fileInputRef.current?.click()}
        onSelectTool={() => {
          document.getElementById('study-tools-section')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />
      {/* 1. PAGE HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-app-border">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-app-muted">
            <span>Learning</span>
            <span>/</span>
            <span className="text-emerald-500 font-medium">Study Assistant & Document Workspace</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-app-text flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-500" />
            Study Assistant
          </h1>
          <p className="text-xs sm:text-sm text-app-muted max-w-2xl">
            Upload course materials, lecture notes, and reference PDFs to extract summaries, interactive flashcards, and conceptual Q&A with grounded citations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={scrollToUpload}
            variant="primary"
            size="sm"
            icon={<UploadCloud className="w-4 h-4" />}
            className="font-medium px-4 text-xs"
          >
            Upload Document
          </Button>
        </div>
      </div>

      {/* 2. QUICK STATISTICS (Compact 3-Col Strip on Android Mobile, Desktop Unchanged) */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        {/* Total Documents */}
        <div className="bg-app-card border border-app-border rounded-xl p-3 sm:p-4 md:p-5 flex items-center justify-between gap-2">
          <div className="space-y-0.5 sm:space-y-1 min-w-0">
            <p className="text-[10px] sm:text-[11px] font-medium text-app-muted uppercase tracking-wider truncate">
              <span className="sm:hidden">Docs</span>
              <span className="hidden sm:inline">Total Documents</span>
            </p>
            <div className="flex items-baseline gap-1.5 sm:gap-2">
              <p className="text-lg sm:text-2xl font-bold font-mono text-app-text tracking-tight">{stats.totalDocs}</p>
              <span className="text-[10px] sm:text-[11px] font-medium text-emerald-500 hidden sm:inline">Indexed</span>
            </div>
            <p className="text-xs text-app-muted hidden sm:block">
              {stats.totalDocs === 0 ? 'No documents uploaded yet' : `${stats.totalDocs} study materials in your library`}
            </p>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        {/* Questions Asked */}
        <div className="bg-app-card border border-app-border rounded-xl p-3 sm:p-4 md:p-5 flex items-center justify-between gap-2">
          <div className="space-y-0.5 sm:space-y-1 min-w-0">
            <p className="text-[10px] sm:text-[11px] font-medium text-app-muted uppercase tracking-wider truncate">
              <span className="sm:hidden">Asked</span>
              <span className="hidden sm:inline">Questions Asked</span>
            </p>
            <div className="flex items-baseline gap-1.5 sm:gap-2">
              <p className="text-lg sm:text-2xl font-bold font-mono text-app-text tracking-tight">{stats.questionsCount}</p>
              <span className="text-[10px] sm:text-[11px] font-medium text-indigo-400 hidden sm:inline">Grounded</span>
            </div>
            <p className="text-xs text-app-muted hidden sm:block">
              {stats.questionsCount === 0 ? 'Ask questions in document chat' : 'Inquiries solved with source citations'}
            </p>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
            <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        {/* Notes Created */}
        <div className="bg-app-card border border-app-border rounded-xl p-3 sm:p-4 md:p-5 flex items-center justify-between gap-2">
          <div className="space-y-0.5 sm:space-y-1 min-w-0">
            <p className="text-[10px] sm:text-[11px] font-medium text-app-muted uppercase tracking-wider truncate">
              <span className="sm:hidden">Notes</span>
              <span className="hidden sm:inline">Notes Created</span>
            </p>
            <div className="flex items-baseline gap-1.5 sm:gap-2">
              <p className="text-lg sm:text-2xl font-bold font-mono text-app-text tracking-tight">{stats.notesCount}</p>
              <span className="text-[10px] sm:text-[11px] font-medium text-purple-400 hidden sm:inline">Synthesized</span>
            </div>
            <p className="text-xs text-app-muted hidden sm:block">
              {stats.notesCount === 0 ? 'Generate summary notes with 1 click' : 'Structured study summaries created'}
            </p>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
      </div>

      {/* 3. UPLOAD SECTION */}
      <div
        ref={uploadSectionRef}
        className="bg-app-card border border-app-border rounded-xl p-5 md:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-app-border/60">
          <div>
            <h2 className="text-sm font-semibold text-app-text flex items-center gap-2">
              <UploadCloud className="w-4 h-4 text-emerald-500" />
              Upload Study Materials
            </h2>
            <p className="text-xs text-app-muted">
              Upload PDF documents to parse key concepts, review notes, and study interactive cards.
            </p>
          </div>

          {/* Subject tag selector for upload */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <label className="text-xs text-app-muted font-medium whitespace-nowrap">Subject Tag:</label>
            <select
              value={uploadSubject}
              onChange={(e) => setUploadSubject(e.target.value)}
              className="bg-app-input border border-app-border rounded-lg px-3 py-1.5 text-xs text-app-text focus:outline-none focus:border-emerald-500"
            >
              {SUBJECT_OPTIONS.filter((s) => s !== 'All Subjects').map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Drag and Drop Area */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-6 md:p-8 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-2.5 ${isDragging
              ? 'border-emerald-500 bg-emerald-500/10 scale-[0.99]'
              : 'border-app-border hover:border-emerald-500/60 hover:bg-app-hover/40'
            }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileInputChange}
            accept=".pdf,application/pdf"
            className="hidden"
          />

          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center">
            <UploadCloud className="w-5 h-5" />
          </div>

          <div className="space-y-0.5 max-w-lg">
            <p className="text-xs md:text-sm font-semibold text-app-text">
              <span className="text-emerald-500 underline underline-offset-4">Click to browse</span> or drag and drop your study PDF here
            </p>
            <p className="text-xs text-app-muted">
              Supported format: <span className="font-medium text-app-text">PDF</span> (up to 25 MB)
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs text-app-muted">
            <span className="inline-flex items-center gap-1.5 bg-app-input px-2.5 py-0.5 rounded-md border border-app-border font-medium text-[11px]">
              <HardDrive className="w-3 h-3 text-app-muted" /> Max 25 MB
            </span>
            <span className="inline-flex items-center gap-1.5 bg-app-input px-2.5 py-0.5 rounded-md border border-app-border font-medium text-[11px]">
              <FileCheck className="w-3 h-3 text-emerald-500" /> Semantic Parser
            </span>
            <span className="inline-flex items-center gap-1.5 bg-app-input px-2.5 py-0.5 rounded-md border border-app-border font-medium text-[11px]">
              <BookOpen className="w-3 h-3 text-indigo-400" /> Grounded Citations
            </span>
          </div>
        </div>

        {/* Upload Processing State Card */}
        {uploadState && (
          <div className="p-5 rounded-2xl border border-app-border bg-app-input/50 space-y-3.5 animate-in fade-in">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-medium text-app-text truncate">
                <FileText className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="truncate font-semibold">{uploadState.fileName}</span>
                <span className="text-app-muted">({uploadState.fileSize})</span>
              </div>
              <div className="flex items-center gap-2">
                {renderStatusBadge(uploadState.stage)}
                <span className="font-mono text-app-muted font-bold">{uploadState.progress}%</span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-app-border h-2.5 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 rounded-full ${uploadState.stage === 'Failed'
                    ? 'bg-rose-500'
                    : uploadState.stage === 'Ready'
                      ? 'bg-emerald-500'
                      : 'bg-emerald-500'
                  }`}
                style={{ width: `${uploadState.progress}%` }}
              ></div>
            </div>

            {/* Stage Steps Indicator */}
            <div className="grid grid-cols-4 gap-2 pt-1 text-[11px] text-app-muted">
              <div
                className={`flex items-center gap-1.5 font-medium ${['Uploading', 'Processing', 'Generating embeddings', 'Ready'].includes(uploadState.stage)
                    ? 'text-emerald-400'
                    : 'text-app-muted'
                  }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                1. Uploading
              </div>
              <div
                className={`flex items-center gap-1.5 font-medium ${['Processing', 'Generating embeddings', 'Ready'].includes(uploadState.stage)
                    ? 'text-emerald-400'
                    : 'text-app-muted'
                  }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                2. Processing
              </div>
              <div
                className={`flex items-center gap-1.5 font-medium ${['Generating embeddings', 'Ready'].includes(uploadState.stage)
                    ? 'text-emerald-400'
                    : 'text-app-muted'
                  }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                3. Embeddings
              </div>
              <div
                className={`flex items-center gap-1.5 font-medium ${uploadState.stage === 'Ready' ? 'text-emerald-400' : 'text-app-muted'
                  }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                4. Ready
              </div>
            </div>

            {uploadState.error && (
              <p className="text-xs text-rose-400 flex items-center gap-1.5 pt-1">
                <AlertCircle className="w-3.5 h-3.5" />
                {uploadState.error}
              </p>
            )}
          </div>
        )}
      </div>

      {/* 4. STUDY TOOLS (Broad 4-Column Grid) */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-app-text flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            Study Tools
          </h2>
          <span className="text-xs text-app-muted">Powered by AI vector retrieval</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-5">
          {/* 1. AI Document Chat */}
          <div
            onClick={() => handleLaunchTool('chat', 'AI Document Chat')}
            className="group bg-app-card border border-app-border hover:border-blue-500/50 rounded-2xl p-5 md:p-6 shadow-sm cursor-pointer transition-all flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-md border border-blue-500/20">
                  Interactive
                </span>
              </div>
              <div>
                <h3 className="text-sm font-bold text-app-text group-hover:text-blue-400 transition-colors">
                  AI Document Chat
                </h3>
                <p className="text-xs text-app-muted mt-1.5 leading-relaxed">
                  Ask questions, get grounded answers, and view source citations directly from your PDF.
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-app-border/60 flex items-center justify-between text-xs font-semibold text-blue-400">
              <span>Open Chat</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </div>

          {/* 2. AI Notes & Summaries */}
          <div
            onClick={() => handleLaunchTool('notes', 'AI Notes & Summaries')}
            className="group bg-app-card border border-app-border hover:border-purple-500/50 rounded-2xl p-5 md:p-6 shadow-sm cursor-pointer transition-all flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <FileText className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-md border border-purple-500/20">
                  Structured
                </span>
              </div>
              <div>
                <h3 className="text-sm font-bold text-app-text group-hover:text-purple-400 transition-colors">
                  AI Notes & Summaries
                </h3>
                <p className="text-xs text-app-muted mt-1.5 leading-relaxed">
                  Generate structured bullet points, key concept summaries, and rapid revision guides.
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-app-border/60 flex items-center justify-between text-xs font-semibold text-purple-400">
              <span>Generate Notes</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </div>

          {/* 3. Flashcards */}
          <div
            onClick={() => handleLaunchTool('flashcards', 'Flashcards')}
            className="group bg-app-card border border-app-border hover:border-amber-500/50 rounded-2xl p-5 md:p-6 shadow-sm cursor-pointer transition-all flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Layers className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
                  Active Recall
                </span>
              </div>
              <div>
                <h3 className="text-sm font-bold text-app-text group-hover:text-amber-400 transition-colors">
                  Flashcards
                </h3>
                <p className="text-xs text-app-muted mt-1.5 leading-relaxed">
                  Memorize critical definitions and formulas with interactive flip-card study decks.
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-app-border/60 flex items-center justify-between text-xs font-semibold text-amber-400">
              <span>Study Flashcards</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </div>

          {/* 4. Practice Quizzes */}
          <div
            onClick={() => handleLaunchTool('quiz', 'Practice Quizzes')}
            className="group bg-app-card border border-app-border hover:border-emerald-500/50 rounded-2xl p-5 md:p-6 shadow-sm cursor-pointer transition-all flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Award className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                  Diagnostic
                </span>
              </div>
              <div>
                <h3 className="text-sm font-bold text-app-text group-hover:text-emerald-400 transition-colors">
                  Practice Quizzes
                </h3>
                <p className="text-xs text-app-muted mt-1.5 leading-relaxed">
                  Test your mastery with AI-generated multiple-choice questions and instant feedback.
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-app-border/60 flex items-center justify-between text-xs font-semibold text-emerald-400">
              <span>Practice Quiz</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </div>
        </div>

        {!firstReadyDoc && (
          <div className="p-3.5 bg-app-card/60 border border-app-border rounded-xl flex items-center gap-2.5 text-xs text-app-muted">
            <Info className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Study tools require at least one processed PDF. Upload your study material above to enable AI features.
            </span>
          </div>
        )}
      </div>

      {/* 5. MY STUDY MATERIALS (Document Library Across Full Width) */}
      <div className="bg-app-card border border-app-border rounded-2xl p-6 md:p-8 shadow-sm space-y-5">
        {/* Library Header & Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-app-border">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-app-text flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-emerald-400" />
              My Study Materials
              <Badge variant="neutral" size="sm" className="ml-1.5 font-mono text-[11px]">
                {documents.length}
              </Badge>
            </h2>
            <p className="text-xs text-app-muted">
              Browse, search, rename, and study your uploaded academic documents
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative min-w-[240px] md:min-w-[300px] flex-1 sm:flex-none">
              <Search className="w-3.5 h-3.5 text-app-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search documents or subjects..."
                className="w-full bg-app-input border border-app-border rounded-xl pl-9 pr-3.5 py-2 text-xs text-app-text focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>

            {/* Subject Filter */}
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-app-muted" />
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="bg-app-input border border-app-border rounded-xl px-3 py-2 text-xs text-app-text focus:outline-none focus:border-emerald-500"
              >
                {SUBJECT_OPTIONS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            {/* Recent vs All Toggle */}
            <div className="flex items-center bg-app-input border border-app-border rounded-xl p-1 text-xs">
              <button
                type="button"
                onClick={() => setViewFilter('all')}
                className={`px-3 py-1 rounded-lg font-medium transition-colors ${viewFilter === 'all'
                    ? 'bg-emerald-500 text-slate-950 font-bold shadow-sm'
                    : 'text-app-muted hover:text-app-text'
                  }`}
              >
                All Documents
              </button>
              <button
                type="button"
                onClick={() => setViewFilter('recent')}
                className={`px-3 py-1 rounded-lg font-medium transition-colors ${viewFilter === 'recent'
                    ? 'bg-emerald-500 text-slate-950 font-bold shadow-sm'
                    : 'text-app-muted hover:text-app-text'
                  }`}
              >
                Recent
              </button>
            </div>
          </div>
        </div>

        {/* Documents Table / Compact List */}
        {isLoading ? (
          <div className="p-12 text-center text-app-muted space-y-2">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-emerald-400" />
            <p className="text-xs">Loading study materials...</p>
          </div>
        ) : filteredDocuments.length === 0 ? (
          /* Empty State */
          <div className="p-12 text-center space-y-3 border border-dashed border-app-border rounded-2xl bg-app-input/20">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto shadow-sm">
              <BookOpen className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-app-text">
                {searchQuery || selectedSubject !== 'All Subjects'
                  ? 'No matching documents found'
                  : 'No study materials uploaded yet'}
              </h3>
              <p className="text-xs text-app-muted max-w-md mx-auto">
                {searchQuery || selectedSubject !== 'All Subjects'
                  ? 'Try adjusting your search terms or subject filter to find your study files.'
                  : 'Upload your first PDF document to generate smart AI notes, ask questions with citations, and review flashcards.'}
              </p>
            </div>
            <Button
              onClick={scrollToUpload}
              variant="primary"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" />}
              className="mt-2"
            >
              Upload PDF
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-app-border text-app-muted font-medium">
                  <th className="py-3 px-4">Document Name</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Size</th>
                  <th className="py-3 px-4">Uploaded</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-app-border/60">
                {filteredDocuments.map((doc) => {
                  const isReady = doc.status === 'Ready';

                  return (
                    <tr
                      key={doc.id}
                      className="group hover:bg-app-hover/50 transition-colors"
                    >
                      {/* Name */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (isReady) navigate(`/app/learning/study-assistant/${doc.id}`);
                                else toast.info('Document is still processing. Please wait a moment.');
                              }}
                              className={`text-xs font-semibold text-left truncate block max-w-xs md:max-w-lg ${isReady
                                  ? 'text-app-text hover:text-emerald-400 cursor-pointer'
                                  : 'text-app-muted cursor-not-allowed'
                                }`}
                            >
                              {doc.name}
                            </button>
                            <span className="text-[11px] text-app-muted block sm:hidden">
                              {doc.subject || 'General'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Subject */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-medium bg-app-input border border-app-border text-app-text">
                          {doc.subject || 'General'}
                        </span>
                      </td>

                      {/* File Size */}
                      <td className="py-3.5 px-4 text-app-muted font-mono">{doc.size || '1.2 MB'}</td>

                      {/* Upload Date */}
                      <td className="py-3.5 px-4 text-app-muted">{formatDate(doc.createdAt)}</td>

                      {/* Status */}
                      <td className="py-3.5 px-4">{renderStatusBadge(doc.status)}</td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Open Button */}
                          <button
                            type="button"
                            onClick={() => {
                              if (isReady) navigate(`/app/learning/study-assistant/${doc.id}`);
                              else toast.info('Document is not ready yet.');
                            }}
                            disabled={!isReady}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 ${isReady
                                ? 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/20'
                                : 'text-app-muted opacity-40 cursor-not-allowed'
                              }`}
                            title={isReady ? 'Open Document Workspace' : 'Processing...'}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Open</span>
                          </button>

                          {/* Rename */}
                          <button
                            type="button"
                            onClick={() => setDocToRename(doc)}
                            className="p-2 rounded-xl text-app-muted hover:text-app-text hover:bg-app-hover border border-transparent hover:border-app-border transition-colors"
                            title="Rename & edit subject"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => setDocToDelete(doc)}
                            className="p-2 rounded-xl text-app-muted hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-colors"
                            title="Delete document"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 6. RECENT STUDY ACTIVITY (Broad 3-Column Responsive Grid) */}
      <div className="bg-app-card border border-app-border rounded-2xl p-6 md:p-8 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-app-border">
          <h2 className="text-base sm:text-lg font-bold text-app-text flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-400" />
            Recent Study Activity
          </h2>
          <span className="text-xs text-app-muted">Actual student study events</span>
        </div>

        {activities.length === 0 ? (
          <p className="text-xs text-app-muted py-3">
            No study activity recorded yet. Upload a document or ask a question to see activity history here.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 md:gap-4">
            {activities.slice(0, 6).map((act) => {
              let Icon = Clock;
              let iconColor = 'text-blue-400 bg-blue-500/10 border-blue-500/20';

              if (act.type === 'upload') {
                Icon = UploadCloud;
                iconColor = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
              } else if (act.type === 'chat') {
                Icon = MessageSquare;
                iconColor = 'text-blue-400 bg-blue-500/10 border-blue-500/20';
              } else if (act.type === 'notes') {
                Icon = FileText;
                iconColor = 'text-purple-400 bg-purple-500/10 border-purple-500/20';
              } else if (act.type === 'quiz') {
                Icon = Award;
                iconColor = 'text-amber-400 bg-amber-500/10 border-amber-500/20';
              } else if (act.type === 'delete') {
                Icon = Trash2;
                iconColor = 'text-rose-400 bg-rose-500/10 border-rose-500/20';
              }

              return (
                <div
                  key={act.id}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-app-border bg-app-input/40 hover:bg-app-input/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${iconColor}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-app-text truncate">{act.title}</p>
                      <p className="text-[11px] text-app-muted truncate">{act.detail}</p>
                    </div>
                  </div>
                  <span className="text-[10px] text-app-muted shrink-0 ml-2 font-mono">
                    {formatActivityTime(act.timestamp)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Interactive AI Study Tools (Notes, Quiz, Flashcards, Mind Map, Planner) */}
      <div id="study-tools-section" className="mt-6">
        <StudyToolsPanel />
      </div>

      {/* Rename Document Modal */}
      <RenameDocumentModal
        isOpen={!!docToRename}
        onClose={() => setDocToRename(null)}
        document={docToRename}
        onRename={handleRenameConfirm}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={!!docToDelete}
        onClose={() => setDocToDelete(null)}
        document={docToDelete}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
};
export default StudyAssistantPage;
