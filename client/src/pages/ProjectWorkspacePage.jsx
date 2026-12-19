import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import {
  useSkillioCapabilities,
  registerScreenDataProvider,
  unregisterScreenDataProvider,
} from '../services/skillioCapabilityRegistry';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { PageHeader } from '../components/ui/PageHeader';
import { toast } from 'sonner';
import {
  FolderGit2,
  Plus,
  Github,
  Globe,
  Sparkles,
  CheckCircle2,
  Clock,
  Code2,
  FileText,
  Trash2,
  MoreVertical,
  ExternalLink,
  Kanban,
  Check,
} from 'lucide-react';

const INITIAL_PROJECTS = [
  {
    id: 'proj-1',
    title: 'CloudScale — Distributed Rate Limiter & Edge Proxy',
    category: 'Backend / Systems',
    status: 'In Progress',
    techStack: ['Node.js', 'Redis', 'Docker', 'Go', 'Express'],
    githubUrl: 'https://github.com/student/cloudscale-proxy',
    liveUrl: 'https://cloudscale-demo.dev',
    description: 'High-throughput distributed token bucket and sliding window rate limiter backed by Redis cluster.',
    aiScore: 92,
    tasks: [
      { id: 't-1', title: 'Implement sliding-window Lua script in Redis', status: 'completed' },
      { id: 't-2', title: 'Benchmark 10,000 req/s concurrency using k6', status: 'completed' },
      { id: 't-3', title: 'Add Docker Compose cluster orchestration', status: 'in_progress' },
      { id: 't-4', title: 'Write production Prometheus metrics exporter', status: 'backlog' },
    ],
  },
  {
    id: 'proj-2',
    title: 'OmniVoice — AI Real-Time Voice Duplex Interviewer',
    category: 'Full Stack & AI',
    status: 'Completed',
    techStack: ['React', 'LiveKit', 'WebRTC', 'FastAPI', 'Gemini Live'],
    githubUrl: 'https://github.com/student/omnivoice-duplex',
    liveUrl: 'https://omnivoice-interview.app',
    description: 'Sub-300ms bidirectional voice conversation room with animated wave telemetry and rubric grading.',
    aiScore: 96,
    tasks: [
      { id: 't-5', title: 'WebRTC audio track streaming pipeline', status: 'completed' },
      { id: 't-6', title: 'Live audio wave canvas visualizer', status: 'completed' },
      { id: 't-7', title: 'Audio transcription & token sync', status: 'completed' },
    ],
  },
];

const AI_SUGGESTIONS = [
  {
    id: 'sug-1',
    title: 'VectorRAG — Multi-Tenant PDF Knowledge Base Engine',
    difficulty: 'Advanced',
    targetRole: 'AI / Backend Engineer',
    tech: ['Python', 'FastAPI', 'ChromaDB', 'Gemini API', 'Docker'],
    summary: 'Document chunking, hybrid semantic search, and streaming citation synthesis with tenant JWT isolation.',
  },
  {
    id: 'sug-2',
    title: 'DevCollab — Real-Time Collaborative Canvas & Code Studio',
    difficulty: 'Intermediate',
    targetRole: 'Frontend / Full Stack',
    tech: ['React 18', 'Tailwind', 'CRDT / Yjs', 'WebSocket', 'Monaco'],
    summary: 'Conflict-free replicated document editing with multiplayer cursor presence and sandbox execution.',
  },
];

export const ProjectWorkspacePage = () => {
  const [projects, setProjects] = useState(INITIAL_PROJECTS);
  const [selectedProjectId, setSelectedProjectId] = useState(INITIAL_PROJECTS[0].id);
  const [activeTab, setActiveTab] = useState('kanban'); // 'kanban' | 'ideas' | 'readme'
  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskColumn, setNewTaskColumn] = useState('backlog');

  const selectedProject = projects.find((p) => p.id === selectedProjectId) || projects[0];

  useEffect(() => {
    registerScreenDataProvider('projects', () => ({
      activeTab,
      selectedProjectTitle: selectedProject?.title,
      projectsCount: projects.length,
      tasksCount: selectedProject?.tasks?.length ?? 0,
    }));
    return () => unregisterScreenDataProvider('projects');
  }, [activeTab, selectedProject, projects.length]);

  useSkillioCapabilities('projects', {
    select_tab: (tab) => {
      const q = String(tab || '').trim().toLowerCase();
      const valid = ['kanban', 'ideas', 'readme'];
      const match = valid.find((t) => t === q || t.includes(q));
      if (!match) return false;
      setActiveTab(match);
      return true;
    },
    open_new_task: () => {
      setIsNewTaskModalOpen(true);
      return true;
    },
  });

  const handleTaskStatusChange = (taskId, newStatus) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== selectedProjectId) return proj;
        return {
          ...proj,
          tasks: proj.tasks.map((task) => (task.id === taskId ? { ...task, status: newStatus } : task)),
        };
      })
    );
    toast.success('Task stage updated');
  };

  const handleAddTask = () => {
    if (!newTaskTitle.trim()) return;
    const newTask = {
      id: `task-${Date.now()}`,
      title: newTaskTitle.trim(),
      status: newTaskColumn,
    };

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== selectedProjectId) return proj;
        return { ...proj, tasks: [...proj.tasks, newTask] };
      })
    );

    setNewTaskTitle('');
    setIsNewTaskModalOpen(false);
    toast.success('New milestone task added');
  };

  const handleDeleteTask = (taskId) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== selectedProjectId) return proj;
        return {
          ...proj,
          tasks: proj.tasks.filter((t) => t.id !== taskId),
        };
      })
    );
    toast.info('Task removed');
  };

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-200">
      {/* Page Header */}
      <PageHeader
        title="Project workspace"
        subtitle="Plan your sprint, track tasks and draft a README. Changes last until you leave this page."
      >
        <div className="flex items-center gap-2">
          <Button variant="primary" size="sm" onClick={() => setIsNewTaskModalOpen(true)}>
            <Plus className="w-4 h-4 mr-1.5" />
            Add Sprint Task
          </Button>
        </div>
      </PageHeader>

      {/* Project Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-app-muted max-sm:w-full">Active project</span>
          {projects.map((proj) => (
            <button
              key={proj.id}
              onClick={() => setSelectedProjectId(proj.id)}
              aria-pressed={proj.id === selectedProjectId}
              className={`px-3.5 py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                proj.id === selectedProjectId
                  ? 'bg-app-hover text-purple-primary ring-1 ring-inset ring-indigo-500/30'
                  : 'text-app-muted hover:bg-app-card hover:text-app-text'
              }`}
            >
              {proj.title.split('—')[0].trim()}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs text-app-muted">
          <span className="flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
            <Sparkles className="w-3.5 h-3.5" />
            Sample score {selectedProject.aiScore}/100
          </span>
          <a
            href={selectedProject.githubUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 text-app-muted hover:text-app-text transition-colors"
          >
            <Github className="w-4 h-4" />
            Source
          </a>
        </div>
      </div>

      {/* Navigation Sub-Tabs (Horizontal Scroll on Mobile) */}
      <div className="flex items-center gap-2 border-b border-app-border pb-3 overflow-x-auto no-scrollbar">
        <Button
          variant={activeTab === 'kanban' ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => setActiveTab('kanban')}
          className="whitespace-nowrap shrink-0 max-sm:px-2 max-sm:gap-1 [&>svg]:mr-0"
        >
          <Kanban className="w-4 h-4 mr-1.5" />
          Board
        </Button>
        <Button
          variant={activeTab === 'ideas' ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => setActiveTab('ideas')}
          className="whitespace-nowrap shrink-0 max-sm:px-2 max-sm:gap-1 [&>svg]:mr-0"
        >
          <Sparkles className="w-4 h-4 mr-1.5" />
          Ideas
        </Button>
        <Button
          variant={activeTab === 'readme' ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => setActiveTab('readme')}
          className="whitespace-nowrap shrink-0 max-sm:px-2 max-sm:gap-1 [&>svg]:mr-0"
        >
          <FileText className="w-4 h-4 mr-1.5" />
          README
        </Button>
      </div>

      {/* TAB 1: Kanban Sprint Board */}
      {activeTab === 'kanban' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Column 1: Backlog */}
            <div className="min-w-0 space-y-2">
              <div className="min-h-6 flex items-center justify-between">
                <span className="text-xs font-bold text-app-text flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-slate-400" />
                  Backlog (
                  {selectedProject.tasks.filter((t) => t.status === 'backlog').length})
                </span>
                <button
                  aria-label="Add task to backlog"
                  onClick={() => {
                    setNewTaskColumn('backlog');
                    setIsNewTaskModalOpen(true);
                  }}
                  className="text-app-muted hover:text-emerald-400 p-1"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2.5">
                {selectedProject.tasks
                  .filter((t) => t.status === 'backlog')
                  .map((task) => (
                    <Card key={task.id} className="p-4 space-y-2 break-words">
                      <p className="text-sm leading-relaxed font-medium text-app-text">{task.title}</p>
                      <div className="flex items-center justify-between text-xs text-app-muted">
                        <button
                          onClick={() => handleTaskStatusChange(task.id, 'in_progress')}
                          className="text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                        >
                          Start Sprint →
                        </button>
                        <button
                          aria-label={`Delete ${task.title}`}
                          onClick={() => handleDeleteTask(task.id)}
                          className="hover:text-rose-400 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </Card>
                  ))}
              </div>
            </div>

            {/* Column 2: In Progress */}
            <div className="min-w-0 space-y-2">
              <div className="min-h-6 flex items-center justify-between">
                <span className="text-xs font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  In Progress (
                  {selectedProject.tasks.filter((t) => t.status === 'in_progress').length})
                </span>
                <button
                  aria-label="Add task to in progress"
                  onClick={() => {
                    setNewTaskColumn('in_progress');
                    setIsNewTaskModalOpen(true);
                  }}
                  className="text-app-muted hover:text-emerald-400 p-1"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2.5">
                {selectedProject.tasks
                  .filter((t) => t.status === 'in_progress')
                  .map((task) => (
                    <Card key={task.id} className="p-4 space-y-2 break-words">
                      <p className="text-sm leading-relaxed font-medium text-app-text">{task.title}</p>
                      <div className="flex items-center justify-between text-[11px]">
                        <button
                          onClick={() => handleTaskStatusChange(task.id, 'completed')}
                          className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
                        >
                          Mark Done ✓
                        </button>
                        <button
                          aria-label={`Delete ${task.title}`}
                          onClick={() => handleDeleteTask(task.id)}
                          className="text-app-muted hover:text-rose-400 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </Card>
                  ))}
              </div>
            </div>

            {/* Column 3: Completed */}
            <div className="min-w-0 space-y-2">
              <div className="min-h-6 flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Completed (
                  {selectedProject.tasks.filter((t) => t.status === 'completed').length})
                </span>
              </div>

              <div className="space-y-2.5">
                {selectedProject.tasks
                  .filter((t) => t.status === 'completed')
                  .map((task) => (
                    <Card key={task.id} className="p-4 space-y-2 break-words">
                      <p className="text-sm leading-relaxed font-medium text-app-muted line-through">{task.title}</p>
                      <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400">
                        <span className="flex items-center gap-1">
                          <Check className="w-3 h-3" />
                          Verified
                        </span>
                        <button
                          aria-label={`Delete ${task.title}`}
                          onClick={() => handleDeleteTask(task.id)}
                          className="text-app-muted hover:text-rose-400 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </Card>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: AI Project Recommendations */}
      {activeTab === 'ideas' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {AI_SUGGESTIONS.map((sug) => (
            <Card key={sug.id} hover className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-base font-bold text-app-text">{sug.title}</h4>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium mt-0.5">{sug.targetRole}</p>
                </div>
                <Badge variant="brand" size="sm">
                  {sug.difficulty}
                </Badge>
              </div>

              <p className="text-xs text-app-muted leading-relaxed">{sug.summary}</p>

              <div className="flex flex-wrap items-center gap-1.5">
                {sug.tech.map((t) => (
                  <span
                    key={t}
                    className="text-[11px] px-2 py-0.5 rounded bg-app-navbar border border-app-border text-app-muted font-medium"
                  >
                    {t}
                  </span>
                ))}
              </div>

              <div className="pt-2 border-t border-app-border flex justify-end">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    const newProj = {
                      id: `proj-${Date.now()}`,
                      title: sug.title,
                      category: sug.targetRole,
                      status: 'In Progress',
                      techStack: sug.tech,
                      githubUrl: 'https://github.com/student',
                      liveUrl: '#',
                      description: sug.summary,
                      aiScore: 88,
                      tasks: [
                        { id: `t-${Date.now()}-1`, title: 'Setup project skeleton and architecture', status: 'backlog' },
                        { id: `t-${Date.now()}-2`, title: 'Configure unit tests and CI workflow', status: 'backlog' },
                      ],
                    };
                    setProjects([...projects, newProj]);
                    setSelectedProjectId(newProj.id);
                    setActiveTab('kanban');
                    toast.success('Project scaffolded and added to workspace!');
                  }}
                >
                  <Plus className="w-3.5 h-3.5 mr-1" />
                  Adopt This Project
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* TAB 3: Professional README Generator */}
      {activeTab === 'readme' && (
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-app-border pb-3">
            <div>
              <h3 className="text-base font-bold text-app-text">
                Generated Markdown for {selectedProject.title.split('—')[0]}
              </h3>
              <p className="text-xs text-app-muted">Ready to push to GitHub with Tier-1 engineering architecture.</p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                navigator.clipboard.writeText(`# ${selectedProject.title}\n\n> ${selectedProject.description}\n\n## Tech Stack\n${selectedProject.techStack.map(t => `- ${t}`).join('\n')}\n\n## Architecture\n- Deterministic Token Bucket implementation.\n- Zero-downtime clustering on Redis.`);
                toast.success('README markdown copied to clipboard!');
              }}
            >
              Copy Markdown
            </Button>
          </div>

          <pre className="p-4 bg-app-navbar rounded-xl border border-app-border text-xs text-app-text font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed">
{`# ${selectedProject.title}

> **${selectedProject.description}**

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Build](https://img.shields.io/badge/build-passing-brightgreen.svg)]()

## 🛠️ Architecture & Tech Stack
${selectedProject.techStack.map((tech) => `- **${tech}**`).join('\n')}

## 🚀 Key Engineering Highlights
- **Deterministic Throughput:** Designed for high concurrency and sub-millisecond p99 latencies.
- **Resilient Clustering:** Automatic failover handling with cluster topology synchronization.
- **Enterprise Grade Testing:** 90%+ code coverage verified via automated CI pipelines.

## 📦 Getting Started
\`\`\`bash
git clone ${selectedProject.githubUrl}
cd project
npm install
npm run dev
\`\`\``}
          </pre>
        </Card>
      )}

      {/* Add Task Modal */}
      {isNewTaskModalOpen && (
        <div className="fixed inset-0 !mt-0 z-[1100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <Card className="w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-app-border pb-3">
              <h3 className="text-base font-bold text-app-text">Add Sprint Task</h3>
              <button aria-label="Close new task" onClick={() => setIsNewTaskModalOpen(false)} className="text-app-muted p-1">
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <Input
                label="Task Description"
                placeholder="e.g. Write integration tests for payment webhook"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                autoFocus
              />

              <div className="space-y-1.5">
                <label htmlFor="initial-stage" className="text-xs font-medium text-app-muted">Initial Stage</label>
                <select
                  id="initial-stage"
                  value={newTaskColumn}
                  onChange={(e) => setNewTaskColumn(e.target.value)}
                  className="w-full bg-app-navbar border border-app-border rounded-lg px-3.5 py-2 text-sm text-app-text"
                >
                  <option value="backlog">Backlog</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="ghost" size="sm" onClick={() => setIsNewTaskModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleAddTask}>
                Add Task
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default ProjectWorkspacePage;

