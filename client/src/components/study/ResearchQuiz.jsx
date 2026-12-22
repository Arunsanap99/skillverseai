import React, { useState } from 'react';
import { quizItems } from './quizItems';
import { StudyMarkdownRenderer } from './StudyMarkdownRenderer';

function Question({ item }) {
  const [choices, setChoices] = useState([]);
  const [draft, setDraft] = useState('');
  const [checked, setChecked] = useState(false);
  const correct = item.correct.length === choices.length && item.correct.every(k => choices.includes(k));
  return (
    <fieldset className="not-prose min-w-0 space-y-2">
      <legend className="mb-2 font-semibold">{item.number}. {item.label}</legend>
      {item.multiple && <p className="text-xs text-app-muted">Select all that apply</p>}
      {item.options.length ? item.options.map(({ letter, text }) => (
        <label key={letter} className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 text-sm ${choices.includes(letter) ? 'border-indigo-500 bg-indigo-500/10' : 'border-app-border hover:bg-app-hover'}`}>
          <input type={item.multiple ? 'checkbox' : 'radio'} name={item.multiple ? undefined : item.name}
            className="mt-1 shrink-0 accent-indigo-600" checked={choices.includes(letter)}
            onChange={e => {
              setChecked(false);
              setChoices(!item.multiple ? [letter] : e.target.checked ? [...choices, letter] : choices.filter(v => v !== letter));
            }} />
          <span>{letter}. {text}</span>
        </label>
      )) : (
        <textarea rows={2} aria-label={'Answer to question ' + item.number} placeholder="Type your answer" value={draft}
          className="w-full rounded-xl border border-app-border bg-app-card p-3 text-sm text-app-text"
          onChange={e => { setChecked(false); setDraft(e.target.value); }} />
      )}
      {item.answer && <button type="button" className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
        disabled={!choices.length && !draft.trim()} onClick={() => setChecked(true)}>
        {item.correct.length ? 'Check answer' : 'Compare answer'}
      </button>}
      {checked && <div role="status" className="rounded-lg bg-app-hover p-3 text-sm">
        <strong>{item.correct.length ? correct ? 'Correct' : 'Incorrect' : 'Sample answer'}</strong>
        <StudyMarkdownRenderer content={item.answer} />
      </div>}
    </fieldset>
  );
}

export function ResearchQuiz({ questions, answers }) {
  const id = React.useId();
  const items = quizItems(questions, answers);
  return items.length ? <div className="space-y-6">
    {items.map(item => <Question key={item.number} item={{ ...item, name: id + item.number }} />)}
  </div> : <StudyMarkdownRenderer content={questions} />;
}
