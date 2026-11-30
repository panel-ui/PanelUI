'use client';

import { useEffect, useState } from 'react';
import { AtlassianLogo, GitHubLogo, GitLogo, MdnLogo, ReactLogo } from '@/components/site-logos';
import { Citations, type CitationSource } from 'panelui-web/citations';

const FOUND: CitationSource[] = [
  {
    id: 'effect',
    site: 'React',
    title: 'You might not need an effect',
    url: 'https://react.dev/learn/you-might-not-need-an-effect',
    icon: <ReactLogo />,
  },
  {
    id: 'git',
    site: 'Git',
    title: 'Pro Git: Rebasing',
    url: 'https://git-scm.com/book/en/v2/Git-Branching-Rebasing',
    icon: <GitLogo />,
  },
  {
    id: 'mdn',
    site: 'MDN',
    title: 'View Transition API',
    url: 'https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API',
    icon: <MdnLogo />,
  },
  {
    id: 'github',
    site: 'GitHub Docs',
    title: 'About Git rebase',
    url: 'https://docs.github.com/en/get-started/using-git/about-git-rebase',
    icon: <GitHubLogo />,
  },
  {
    id: 'atlassian',
    site: 'Atlassian',
    title: 'Merging vs. rebasing',
    url: 'https://www.atlassian.com/git/tutorials/merging-vs-rebasing',
    icon: <AtlassianLogo />,
  },
];

const ANSWER =
  'Three things to read this week: when an effect can be left out, when a rebase is safe, and how the browser can animate between two states of a page.';

export default function CitationsStreaming() {
  // How many sources have been found, then how much of the answer has been written.
  const [found, setFound] = useState(0);
  const [written, setWritten] = useState(0);
  const searching = found < FOUND.length;
  const writing = !searching && written < ANSWER.length;

  useEffect(() => {
    if (!searching) return;
    const timer = window.setTimeout(() => setFound(found + 1), found === 0 ? 1300 : 750);
    return () => window.clearTimeout(timer);
  }, [searching, found]);
  useEffect(() => {
    if (!writing) return;
    const timer = window.setTimeout(() => setWritten(written + 3), 26);
    return () => window.clearTimeout(timer);
  }, [writing, written]);

  return (
    <Citations sources={FOUND.slice(0, found)} className="max-w-lg">
      <Citations.Status state={searching ? 'searching' : writing ? 'writing' : 'done'}>
        {searching ? (found === 0 ? 'Searching' : `Found ${found} of 5`) : writing ? 'Writing' : 'Done'}
      </Citations.Status>
      <Citations.Bubble>
        {/* Room for the whole answer from the start, so the tray does not move as it arrives. */}
        <Citations.Content className="min-h-32">
          <p>{ANSWER.slice(0, written)}</p>
        </Citations.Content>
        <Citations.Tray>{searching ? 'Finding sources' : 'Found'}</Citations.Tray>
      </Citations.Bubble>
    </Citations>
  );
}
