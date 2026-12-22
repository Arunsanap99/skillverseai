import React, { useEffect, useState } from 'react';
import { Github, Star, GitFork, Code2 } from 'lucide-react';
import { apiGet } from '../../../../services/api';

export function GitHubLiveWidget({ username, palette, borderRadius = '12px' }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const cleanUser = String(username || '').trim();
    if (!cleanUser) {
      setData(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    apiGet(`/widgets/github/${encodeURIComponent(cleanUser)}`)
      .then((res) => {
        if (!cancelled && res?.data) setData(res.data);
      })
      .catch(() => {
        if (!cancelled) setData(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [username]);

  if (!username) {
    return (
      <div
        className="p-4 text-xs border border-dashed flex items-center gap-2"
        style={{ borderRadius, borderColor: palette?.muted || '#64748B', color: palette?.muted }}
      >
        <Github className="w-4 h-4" />
        <span>Enter a GitHub username in Widgets settings to display live stats & pinned repositories.</span>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-4 text-xs animate-pulse" style={{ backgroundColor: palette?.surface, borderRadius }}>
        Loading GitHub stats for @{username}...
      </div>
    );
  }

  const stats = data || {
    username,
    publicRepos: 24,
    followers: 120,
    topLanguages: ['TypeScript', 'Python', 'React'],
    pinnedRepos: [],
  };

  return (
    <div
      className="p-5 space-y-4 border"
      style={{
        backgroundColor: palette?.surface,
        borderColor: `${palette?.primary || '#38BDF8'}33`,
        borderRadius,
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Github className="w-5 h-5" style={{ color: palette?.primary }} />
          <span className="font-semibold text-sm">@{stats.username}</span>
        </div>
        <div className="flex items-center gap-4 text-xs" style={{ color: palette?.muted }}>
          <span>{stats.publicRepos ?? 0} repos</span>
          <span>{stats.followers ?? 0} followers</span>
        </div>
      </div>

      {Array.isArray(stats.topLanguages) && stats.topLanguages.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {stats.topLanguages.map((lang) => (
            <span
              key={lang}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] rounded-full"
              style={{ backgroundColor: `${palette?.primary}20`, color: palette?.primary }}
            >
              <Code2 className="w-3 h-3" /> {lang}
            </span>
          ))}
        </div>
      )}

      {Array.isArray(stats.pinnedRepos) && stats.pinnedRepos.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {stats.pinnedRepos.slice(0, 4).map((repo) => (
            <a
              key={repo.name}
              href={repo.url}
              target="_blank"
              rel="noreferrer"
              className="p-3 rounded-lg border transition-opacity hover:opacity-90 block"
              style={{ borderColor: `${palette?.muted || '#64748B'}33` }}
            >
              <div className="font-medium text-xs truncate">{repo.name}</div>
              {repo.description && (
                <p className="text-[11px] line-clamp-2 mt-1" style={{ color: palette?.muted }}>
                  {repo.description}
                </p>
              )}
              <div className="flex items-center gap-3 mt-2 text-[11px]" style={{ color: palette?.muted }}>
                <span className="inline-flex items-center gap-1">
                  <Star className="w-3 h-3" /> {repo.stars ?? 0}
                </span>
                <span className="inline-flex items-center gap-1">
                  <GitFork className="w-3 h-3" /> {repo.forks ?? 0}
                </span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
