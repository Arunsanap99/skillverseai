import React, { useState, useRef } from 'react';
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  ArrowRight,
  ShieldCheck,
  FileCheck2,
  Clock,
  Layers,
} from 'lucide-react';
import { useResumeStore } from '../../stores/useResumeStore';
import { parseResumeText } from '../../utils/resumeParser';
import { api } from '../../services/api';
import { cn } from '../../utils/cn';

export const UploadResumeModal = ({ isOpen, onClose }) => {
  const { importParsedResume, setViewMode } = useResumeStore();

  const [activeTab, setActiveTab] = useState('file'); // 'file' | 'paste'
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [pastedText, setPastedText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processStep, setProcessStep] = useState(1);
  const [parsedResult, setParsedResult] = useState(null);
  const [resumeTitle, setResumeTitle] = useState('Imported Resume');
  const [error, setError] = useState(null);

  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelected(e.target.files[0]);
    }
  };

  const handleFileSelected = (file) => {
    setError(null);
    if (file.size > 10 * 1024 * 1024) {
      setError('File size exceeds the 10MB limit. Please upload a smaller file.');
      return;
    }
    const validExts = ['.pdf', '.docx', '.txt', '.json'];
    const hasValidExt = validExts.some((ext) => file.name.toLowerCase().endsWith(ext));
    if (!hasValidExt) {
      setError('Supported formats: PDF, DOCX, TXT, or JSON documents.');
      return;
    }
    setSelectedFile(file);
    const baseName = file.name.replace(/\.[^/.]+$/, '');
    setResumeTitle(baseName ? `${baseName} (Imported)` : 'Imported Resume');
  };

  const extractPdfTextInBrowser = async (file) => {
    const pdfjsLib = await import('pdfjs-dist');
    const data = new Uint8Array(await file.arrayBuffer());
    const doc = await pdfjsLib.getDocument({ data, useWorkerFetch: false, isEvalSupported: false }).promise;
    const pages = [];
    for (let i = 1; i <= doc.numPages; i += 1) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => item.str || '').join(' '));
    }
    return pages.join('\n\n').trim();
  };

  const runRealParsing = async (rawContent) => {
    setProcessStep(2);
    const parsed = parseResumeText(rawContent);
    setProcessStep(3);
    setParsedResult(parsed);
    setIsProcessing(false);
  };

  const handleStartUpload = async () => {
    setError(null);
    if (activeTab === 'file') {
      if (!selectedFile) {
        setError('Please choose or drop a resume file first.');
        return;
      }

      const lower = selectedFile.name.toLowerCase();
      setIsProcessing(true);
      setProcessStep(1);

      try {
        let extractedText = '';

        if (lower.endsWith('.json')) {
          const raw = await selectedFile.text();
          const parsedJson = JSON.parse(raw);
          setProcessStep(3);
          setParsedResult(parsedJson && typeof parsedJson === 'object' ? parsedJson : parseResumeText(raw));
          setIsProcessing(false);
          return;
        }

        if (lower.endsWith('.txt') || lower.endsWith('.md')) {
          extractedText = await selectedFile.text();
        } else {
          // Real server-side PDF/DOCX extraction (pdf-parse v2 + mammoth)
          const formData = new FormData();
          formData.append('file', selectedFile);
          try {
            const resp = await api.post('/resume/parse', formData, {
              headers: { 'Content-Type': 'multipart/form-data' },
              timeout: 30000,
            });
            extractedText = resp?.data?.text || '';
          } catch (serverErr) {
            if (lower.endsWith('.pdf') && serverErr?.code !== 'SCANNED_PDF_DETECTED') {
              // Fallback to real browser-side pdfjs-dist extraction if backend is waking/offline
              extractedText = await extractPdfTextInBrowser(selectedFile);
            } else {
              throw serverErr;
            }
          }
        }

        if (!extractedText || extractedText.trim().length < 20) {
          throw new Error(
            'Could not extract enough readable text. If this is a scanned/image PDF, please paste the text directly or upload a text-based PDF/DOCX.'
          );
        }

        await runRealParsing(extractedText);
      } catch (err) {
        setIsProcessing(false);
        setError(err?.message || 'Failed to extract data from resume. You can also paste the text directly.');
      }
    } else {
      if (!pastedText.trim()) {
        setError('Please paste your resume text to continue.');
        return;
      }
      setIsProcessing(true);
      setProcessStep(1);
      try {
        await runRealParsing(pastedText);
      } catch (err) {
        setIsProcessing(false);
        setError('Failed to parse pasted resume text.');
      }
    }
  };

  const handleConfirmAndSave = () => {
    if (!parsedResult) return;
    importParsedResume(parsedResult, resumeTitle);
    setViewMode('editor');
    handleCloseModal();
  };

  const handleCloseModal = () => {
    setSelectedFile(null);
    setPastedText('');
    setParsedResult(null);
    setIsProcessing(false);
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#1C2639] border border-[#DCE3EE] dark:border-[#303C50] rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                Upload & Parse Resume
              </h3>
              <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
                Extract your credentials into an ATS-compliant SkillVerse format
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCloseModal}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#222E45] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Fact Banner (Resume.io inspired) */}
        <div className="px-6 py-2.5 bg-indigo-50/70 dark:bg-indigo-500/[0.06] border-b border-indigo-100 dark:border-indigo-500/20 flex items-center gap-2 text-xs text-indigo-700 dark:text-indigo-300">
          <Clock className="w-4 h-4 flex-shrink-0 text-indigo-500" />
          <span>
            <strong>Recruiter Fact:</strong> Recruiters spend an average of 7 seconds scanning a resume. Our parser organizes your experience to highlight key signals instantly.
          </span>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          {!parsedResult && !isProcessing && (
            <>
              {/* Tab Selector */}
              <div className="choice-buttons flex items-center">
                <button
                  type="button"
                  onClick={() => setActiveTab('file')}
                  className={cn(
                    'flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer text-center',
                    activeTab === 'file'
                      ? 'bg-white dark:bg-[#1C2639] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  Upload File (PDF / DOCX)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('paste')}
                  className={cn(
                    'flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer text-center',
                    activeTab === 'paste'
                      ? 'bg-white dark:bg-[#1C2639] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  Paste Resume Text
                </button>
              </div>

              {activeTab === 'file' ? (
                /* Drag & Drop Box */
                <div
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    'p-8 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200',
                    dragActive
                      ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-500/10 scale-[1.01]'
                      : selectedFile
                      ? 'border-emerald-500/60 bg-emerald-50/30 dark:bg-emerald-500/[0.05]'
                      : 'border-slate-300 dark:border-[#303C50] hover:border-indigo-500/60 bg-slate-50/50 dark:bg-[#1B2436]'
                  )}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.doc,.txt,.json"
                    onChange={handleFileInputChange}
                    className="hidden"
                  />

                  {selectedFile ? (
                    <div className="space-y-2">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/30">
                        <FileCheck2 className="w-6 h-6" />
                      </div>
                      <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate max-w-sm">
                        {selectedFile.name}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-[#B4BFD6] font-mono">
                        {(selectedFile.size / 1024).toFixed(1)} KB • Click to change file
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto border border-indigo-500/20">
                        <Upload className="w-6 h-6" />
                      </div>
                      <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        Drop your resume here, or <span className="text-indigo-600 dark:text-indigo-400 underline">browse</span>
                      </h4>
                      <p className="text-xs text-slate-400 font-mono">
                        PDF, DOCX, TXT, or JSON (max 10MB)
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                /* Paste Raw Text Box */
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-[#A8B5CA]">
                    Paste your resume text below:
                  </label>
                  <textarea
                    rows={8}
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder="Paste entire text of your resume here (Contact, Summary, Experience, Education, Skills)..."
                    className="w-full bg-slate-50 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] rounded-xl p-3 text-xs text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 leading-relaxed font-sans"
                  />
                </div>
              )}
            </>
          )}

          {/* Processing State with Step Indicators */}
          {isProcessing && (
            <div className="p-8 text-center space-y-5">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto border border-indigo-500/30">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>

              <div className="space-y-1">
                <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Extracting Resume Data
                </h4>
                <p className="text-xs text-slate-400">
                  Organizing sections for maximum ATS parseability...
                </p>
              </div>

              <div className="max-w-xs mx-auto space-y-2 text-left font-mono text-xs text-slate-600 dark:text-[#B4BFD6]">
                <div className={cn('flex items-center gap-2', processStep >= 1 ? 'text-indigo-600 dark:text-indigo-400 font-bold' : 'opacity-40')}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>1. Parsing contact & personal details</span>
                </div>
                <div className={cn('flex items-center gap-2', processStep >= 2 ? 'text-indigo-600 dark:text-indigo-400 font-bold' : 'opacity-40')}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>2. Structuring work experience & metrics</span>
                </div>
                <div className={cn('flex items-center gap-2', processStep >= 3 ? 'text-indigo-600 dark:text-indigo-400 font-bold' : 'opacity-40')}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>3. Categorizing tech stack & education</span>
                </div>
              </div>
            </div>
          )}

          {/* Parsed Extraction Review Screen */}
          {parsedResult && !isProcessing && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-500/[0.06] border border-emerald-500/30 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                      Extraction Completed Successfully
                    </h4>
                    <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80">
                      Review parsed sections before creating your new resume
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-full">
                  100% Parsed
                </span>
              </div>

              {/* Resume Title Input */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-[#B4BFD6]">
                  New Resume Document Title:
                </label>
                <input
                  type="text"
                  value={resumeTitle}
                  onChange={(e) => setResumeTitle(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] rounded-xl px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] font-bold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Extraction Summary Breakdown Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-center">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#1B2436] border border-slate-200/70 dark:border-[#303C50]">
                  <span className="text-[10px] text-slate-400 block">Candidate</span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate block">
                    {parsedResult.fullName}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#1B2436] border border-slate-200/70 dark:border-[#303C50]">
                  <span className="text-[10px] text-slate-400 block">Roles</span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {parsedResult.experience?.length || 0} Entries
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#1B2436] border border-slate-200/70 dark:border-[#303C50]">
                  <span className="text-[10px] text-slate-400 block">Education</span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {parsedResult.education?.length || 0} Degrees
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#1B2436] border border-slate-200/70 dark:border-[#303C50]">
                  <span className="text-[10px] text-slate-400 block">Skills</span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {parsedResult.skills?.reduce((acc, c) => acc + (c.skills?.length || 0), 0) || 0} Found
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-between gap-3 bg-slate-50/50 dark:bg-white/[0.01]">
          <button
            type="button"
            onClick={handleCloseModal}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
          >
            Cancel
          </button>

          {!parsedResult ? (
            <button
              type="button"
              disabled={isProcessing || (activeTab === 'file' ? !selectedFile : !pastedText.trim())}
              onClick={handleStartUpload}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.02]"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Parse Resume</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleConfirmAndSave}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer hover:scale-[1.02]"
            >
              <span>Save & Open in Builder</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

