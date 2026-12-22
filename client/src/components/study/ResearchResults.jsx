import React, { useId, useState } from 'react';
import { ArrowRight } from 'lucide-react';

function ResearchChoices({ question, choices, onChoose, disabled }) {
  const group = useId();
  const [selected, setSelected] = useState(0);
  return (
    <fieldset className="research-choices not-prose" disabled={disabled}>
      <legend className="sr-only">{question}</legend>
      {choices.map((choice, i) => (
        <label key={i}>
          <input type="radio" name={group} checked={selected === i} onChange={() => setSelected(i)} />
          {choice}
        </label>
      ))}
      <button type="button" onClick={() => onChoose(choices[selected])}>
        Research selected category <ArrowRight size={17} aria-hidden="true" />
      </button>
    </fieldset>
  );
}

function resultRow(item) {
  if (item.indent) return null;
  const [first, ...lines] = item.text.split(/<br\s*\/?>/i);
  const link = first.match(/^(?:\*\*)?\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)(?:\*\*)?/i);
  if (!link || !URL.canParse(link[2])) return null;
  const [, label, href] = link;
  const url = new URL(href);
  if (url.username || url.password) return null;
  const repo = url.hostname === 'github.com' && url.pathname.match(/^\/([\w.-]+\/[\w.-]+)\/?$/);
  const thumbnail = repo
    ? 'https://opengraph.githubassets.com/1/' + repo[1]
    : 'https://www.google.com/s2/favicons?sz=128&domain=' + encodeURIComponent(url.hostname);
  const suffix = first.slice(link[0].length).replace(/\*\*$/, '').trim();
  if (!lines.length && !suffix) return null;
  return {
    num: item.num, label, href, thumbnail, repo,
    subtitle: lines.length ? suffix : '',
    body: lines.length ? lines[0] : suffix.replace(/^[-–—:]\s*/, ''),
    meta: lines.slice(1).join(' • '),
  };
}

// Enrich ordinary Markdown lists only when the answer follows the research format.
export function renderResearchList({ block, previous, last, renderInline }, onChoose, disabled) {
  if (block.type === 'ul') {
    if (!last || !onChoose || previous?.type !== 'heading' || !/[?？]$/.test(previous.text)) return null;
    const choices = block.items.map(item => item.text.match(/^\[ \]\s+(.{1,150})$/)?.[1].trim());
    if (choices.length < 2 || choices.length > 6 || !choices.every(Boolean)) return null;
    return <ResearchChoices key={previous.text} question={previous.text} choices={choices} onChoose={onChoose} disabled={disabled} />;
  }

  const rows = block.items.map(resultRow);
  if (!rows.every(Boolean)) return null;
  return (
    <ol className="research-picks not-prose">
      {rows.map(({ num, label, href, repo, thumbnail, subtitle, body, meta }) => (
        <li key={num + href}>
          <div className={repo ? 'research-preview repo' : 'research-preview'} aria-hidden="true">
            {label.slice(0, 1).toUpperCase()}
            <img loading="lazy" referrerPolicy="no-referrer" src={thumbnail} alt="" onError={e => { e.currentTarget.hidden = true; }} />
          </div>
          <div className="min-w-0">
            <strong>{num}. <a href={href} target="_blank" rel="noopener noreferrer">{label}</a> {renderInline(subtitle)}</strong>
            <p>{renderInline(body)}</p>
            {meta && <small>{renderInline(meta)}</small>}
          </div>
        </li>
      ))}
    </ol>
  );
}
