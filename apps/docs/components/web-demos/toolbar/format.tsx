'use client';

import {
  ArrowTurnBackwardIcon,
  HighlighterIcon,
  Link01Icon,
  SourceCodeIcon,
  TextBoldIcon,
  TextItalicIcon,
  TextStrikethroughIcon,
  TextUnderlineIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useRef, useState } from 'react';
import { Menu } from 'panelui-web/menu';
import { Toolbar } from 'panelui-web/toolbar';

const MARKS = [
  { value: 'bold', label: 'Bold', shortcut: '⌘B', icon: TextBoldIcon, look: 'font-bold' },
  { value: 'italic', label: 'Italic', shortcut: '⌘I', icon: TextItalicIcon, look: 'italic' },
  {
    value: 'underline',
    label: 'Underline',
    shortcut: '⌘U',
    icon: TextUnderlineIcon,
    look: 'underline underline-offset-4',
  },
  { value: 'strike', label: 'Strikethrough', shortcut: '⇧⌘X', icon: TextStrikethroughIcon, look: 'line-through' },
  { value: 'code', label: 'Code', shortcut: '⌘E', icon: SourceCodeIcon, look: 'rounded-md bg-muted px-1.5 font-mono' },
  { value: 'highlight', label: 'Highlight', shortcut: '⇧⌘H', icon: HighlighterIcon, look: 'bg-warning/30' },
];

const BLOCKS: Record<string, { label: string; look: string }> = {
  text: { label: 'Text', look: 'text-base' },
  title: { label: 'Title', look: 'text-2xl font-semibold' },
  heading: { label: 'Heading', look: 'text-lg font-semibold' },
  quote: { label: 'Quote', look: 'border-s-2 ps-3 text-base text-muted-foreground' },
};

export default function ToolbarFormat() {
  const [marks, setMarks] = useState<string[]>(['bold']);
  const [block, setBlock] = useState('text');
  const [view, setView] = useState('format');
  const [link, setLink] = useState('');
  const field = useRef<HTMLInputElement>(null);

  const openLink = () => {
    setView('link');
    requestAnimationFrame(() => field.current?.focus());
  };

  return (
    <div className="flex w-full flex-col items-center gap-8">
      <Toolbar shape="pill" aria-label="Formatting">
        <Toolbar.Handle />
        <Toolbar.Views value={view}>
          <Toolbar.View value="format">
            <Menu>
              <Toolbar.Button label="Turn into" render={<Menu.Trigger />} className="gap-1.5 px-3 text-sm">
                <span>{BLOCKS[block]!.label}</span>
                <Toolbar.Caret />
              </Toolbar.Button>
              <Menu.Content>
                <Menu.RadioGroup value={block} onValueChange={(next) => setBlock(String(next))}>
                  {Object.entries(BLOCKS).map(([value, { label }]) => (
                    <Menu.RadioItem key={value} value={value}>
                      {label}
                    </Menu.RadioItem>
                  ))}
                </Menu.RadioGroup>
              </Menu.Content>
            </Menu>
            <Toolbar.Separator variant="dashed" />
            {MARKS.map(({ value, label, shortcut, icon }) => (
              <Toolbar.Toggle
                key={value}
                label={label}
                shortcut={shortcut}
                pressed={marks.includes(value)}
                onPressedChange={(on) => setMarks(on ? [...marks, value] : marks.filter((each) => each !== value))}
              >
                <HugeiconsIcon icon={icon} />
              </Toolbar.Toggle>
            ))}
            <Toolbar.Separator variant="dashed" />
            <Toolbar.Toggle label="Link" shortcut="⌘K" pressed={link !== ''} onPressedChange={openLink}>
              <HugeiconsIcon icon={Link01Icon} />
            </Toolbar.Toggle>
          </Toolbar.View>
          <Toolbar.View value="link">
            <Toolbar.Button label="Back" onClick={() => setView('format')}>
              <HugeiconsIcon icon={ArrowTurnBackwardIcon} />
            </Toolbar.Button>
            <Toolbar.Field
              ref={field}
              aria-label="Address"
              placeholder="Paste an address"
              value={link}
              onChange={(event) => setLink(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === 'Escape') setView('format');
              }}
            />
            <Toolbar.Button variant="inset" onClick={() => setView('format')}>
              Set link
            </Toolbar.Button>
          </Toolbar.View>
        </Toolbar.Views>
      </Toolbar>
      <p className={BLOCKS[block]!.look}>
        The ferry leaves{' '}
        <span
          className={[
            ...MARKS.filter((mark) => marks.includes(mark.value)).map((mark) => mark.look),
            link && 'text-info underline underline-offset-4',
          ].join(' ')}
        >
          at ten past six
        </span>
        .
      </p>
    </div>
  );
}
