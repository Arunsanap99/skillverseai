import React, { useId, useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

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
  const [first, ...lines] = item.text.split(/<br\s*\/?>/i).map(line => line.trim());
  const link = first.match(/^(?:\*\*)?\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)(?:\*\*)?/i);
  const repo = first.match(/^\*\*([\w.-]+\/[\w.-]+)\b/);
  if (!link && !repo) return null;
  const href = link?.[2];
  let thumbnail;
  if (href) {
    if (!URL.canParse(href)) return null;
    const url = new URL(href);
    if (url.username || url.password) return null;
    const path = url.hostname === 'github.com' && url.pathname.match(/^\/([\w.-]+\/[\w.-]+)\/?$/);
    thumbnail = path
      ? 'https://opengraph.githubassets.com/1/' + path[1]
      : 'https://www.google.com/s2/favicons?sz=128&domain=' + encodeURIComponent(url.hostname);
  }
  const match = link || repo;
  const suffix = first.slice(match[0].length).trim().replace(/^\*\*/, '').replace(/^\s*[-\u2013\u2014:]\s*/, '');
  const detail = suffix.replace(/\*\*$/, end => suffix.indexOf('**') === suffix.length - 2 ? '' : end);
  return { num: item.num, label: match[1], href, thumbnail, detail, body: lines[0], meta: lines.slice(1) };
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
      {rows.map(({ num, label, href, thumbnail, detail, body, meta }, index) => (
        <li key={index}>
          <span className="research-rank">{num}</span>
          <div className="research-pick-content">
            {thumbnail && (
              <a href={href} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true"
                className={thumbnail.includes("githubassets.com/") ? "research-preview repo" : "research-preview"}>
                {label.slice(0, 1).toUpperCase()}
                <img key={thumbnail} src={thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer"
                  onError={event => { event.currentTarget.hidden = true; }} />
              </a>
            )}
            <strong>{href
              ? <a href={href} target="_blank" rel="noopener noreferrer">{label}<ArrowUpRight aria-hidden="true" size={14} /></a>
              : label}</strong>
            {detail && <p>{renderInline(detail)}</p>}
            {body && <p>{renderInline(body)}</p>}
            {meta.map((line, i) => <small key={i}>{renderInline(line)}</small>)}
          </div>
        </li>
      ))}
    </ol>
  );
}
