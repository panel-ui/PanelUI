'use client';

import { ArrowDown01Icon, ArrowUp01Icon, Exchange01Icon, Search01Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useMemo, useState } from 'react';
import { Toolbar } from 'panelui-web/toolbar';

const START =
  'The tide turns at noon. Low Tide is the best hour for the caves, and the tidepools by the pier fill again as the tide comes in.';

export default function ToolbarFind() {
  const [text, setText] = useState(START);
  const [query, setQuery] = useState('tide');
  const [replacement, setReplacement] = useState('water');
  const [exact, setExact] = useState(false);
  const [whole, setWhole] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [at, setAt] = useState(0);

  const pattern = useMemo(() => {
    if (!query) return null;
    const plain = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(whole ? `\\b${plain}\\b` : plain, exact ? 'g' : 'gi');
  }, [query, exact, whole]);
  const found = useMemo(() => (pattern ? [...text.matchAll(pattern)] : []), [pattern, text]);
  const current = found.length ? Math.min(at, found.length - 1) : -1;
  const step = (by: number) => setAt((current + by + found.length) % Math.max(1, found.length));

  let end = 0;
  return (
    <div className="flex w-full flex-col items-center gap-6">
      <Toolbar shape="pill" aria-label="Find">
        <Toolbar.Handle />
        <Toolbar.Views value={replacing ? 'replace' : 'find'}>
          <Toolbar.View value="find">
            <HugeiconsIcon icon={Search01Icon} className="ms-2 size-4 shrink-0 text-muted-foreground" />
            <Toolbar.Field
              aria-label="Find"
              placeholder="Find"
              className="w-32 ps-2"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setAt(0);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') step(event.shiftKey ? -1 : 1);
              }}
            />
            <Toolbar.Text aria-live="polite" className="min-w-14 justify-end">
              {current + 1} / {found.length}
            </Toolbar.Text>
            <Toolbar.Button label="Previous" shortcut="⇧↵" disabled={found.length === 0} onClick={() => step(-1)}>
              <HugeiconsIcon icon={ArrowUp01Icon} />
            </Toolbar.Button>
            <Toolbar.Button label="Next" shortcut="↵" disabled={found.length === 0} onClick={() => step(1)}>
              <HugeiconsIcon icon={ArrowDown01Icon} />
            </Toolbar.Button>
            <Toolbar.Separator variant="dashed" />
            <Toolbar.Toggle
              label="Match case"
              pressed={exact}
              onPressedChange={setExact}
              className="text-sm font-medium"
            >
              Aa
            </Toolbar.Toggle>
            <Toolbar.Toggle
              label="Whole word"
              pressed={whole}
              onPressedChange={setWhole}
              className="text-sm font-medium"
            >
              <span className="underline decoration-2 underline-offset-4">ab</span>
            </Toolbar.Toggle>
            <Toolbar.Separator variant="dashed" />
            <Toolbar.Button label="Replace" onClick={() => setReplacing(true)}>
              <HugeiconsIcon icon={Exchange01Icon} />
            </Toolbar.Button>
          </Toolbar.View>
          <Toolbar.View value="replace">
            <Toolbar.Button label="Back to find" className="px-3 text-sm" onClick={() => setReplacing(false)}>
              {query || 'Find'}
            </Toolbar.Button>
            <Toolbar.Text className="px-0">to</Toolbar.Text>
            <Toolbar.Field
              aria-label="Replace with"
              placeholder="Replace with"
              className="w-32 ps-2"
              value={replacement}
              onChange={(event) => setReplacement(event.target.value)}
            />
            <Toolbar.Text aria-live="polite" className="min-w-14 justify-end">
              {current + 1} / {found.length}
            </Toolbar.Text>
            <Toolbar.Button
              variant="inset"
              disabled={current < 0}
              onClick={() => {
                const match = found[current]!;
                setText(text.slice(0, match.index) + replacement + text.slice(match.index + match[0].length));
              }}
            >
              Replace
            </Toolbar.Button>
            <Toolbar.Button
              variant="inset"
              disabled={current < 0}
              onClick={() => pattern && setText(text.replace(pattern, replacement))}
            >
              All
            </Toolbar.Button>
          </Toolbar.View>
        </Toolbar.Views>
      </Toolbar>
      <p className="max-w-md text-sm leading-6 text-muted-foreground">
        {found.map((match, index) => {
          const before = text.slice(end, match.index);
          end = match.index + match[0].length;
          return (
            <span key={match.index}>
              {before}
              <mark
                className={`rounded-[3px] ${index === current ? 'bg-info text-white' : 'bg-info/20 text-foreground'}`}
              >
                {match[0]}
              </mark>
            </span>
          );
        })}
        {text.slice(end)}
      </p>
    </div>
  );
}
