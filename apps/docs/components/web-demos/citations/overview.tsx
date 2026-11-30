'use client';

import { useEffect, useState } from 'react';
import { AtlassianLogo, GitHubLogo, GitLogo } from '@/components/site-logos';
import { Citations, type CitationSource } from 'panelui-web/citations';
import type { ThinkingOrbsState } from 'panelui-web/thinking-orbs';

const SOURCES: CitationSource[] = [
  {
    id: 'git',
    site: 'Git',
    title: 'Pro Git: Rebasing',
    url: 'https://git-scm.com/book/en/v2/Git-Branching-Rebasing',
    icon: <GitLogo />,
    kind: 'Summary',
    quote: (
      <>
        The result is the same either way, but a rebased branch <mark>reads as a linear history</mark>.
      </>
    ),
  },
  {
    id: 'atlassian',
    site: 'Atlassian',
    title: 'Merging vs. rebasing',
    url: 'https://www.atlassian.com/git/tutorials/merging-vs-rebasing',
    icon: <AtlassianLogo />,
    kind: 'Summary',
    quote: (
      <>
        A merge is <mark>non-destructive</mark>: the existing branches are left as they are.
      </>
    ),
  },
  {
    id: 'github',
    site: 'GitHub Docs',
    title: 'About Git rebase',
    url: 'https://docs.github.com/en/get-started/using-git/about-git-rebase',
    icon: <GitHubLogo />,
    kind: 'Summary',
    quote: (
      <>
        Rebasing commits you have <mark>already pushed</mark> makes things difficult for everyone else using them.
      </>
    ),
  },
];

/** What is done before there is an answer, and for how long. */
const RUN: { state: ThinkingOrbsState; says: string; lasts: number }[] = [
  { state: 'searching', says: 'Searching the web', lasts: 1700 },
  { state: 'reading', says: 'Reading 3 pages', lasts: 1600 },
];

/** The step being done, and whether the answer has started. */
function useRun() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (at >= RUN.length) return;
    const timer = window.setTimeout(() => setAt(at + 1), RUN[at]!.lasts);
    return () => window.clearTimeout(timer);
  }, [at]);
  return { step: RUN[Math.min(at, RUN.length - 1)]!, answering: at >= RUN.length };
}

export default function CitationsOverview() {
  const { step, answering } = useRun();
  return (
    <Citations sources={SOURCES} className="max-w-lg">
      <Citations.Status state={step.state} open={!answering}>
        {step.says}
      </Citations.Status>
      {answering ? (
        <Citations.Bubble>
          <Citations.Content stream>
            <p>
              <Citations.Cite source="git">Rebase to keep a branch&apos;s history in one straight line.</Citations.Cite>{' '}
              <Citations.Cite source="atlassian">
                Merge when other people share the branch, because a merge changes nothing that is already there.
              </Citations.Cite>{' '}
              <Citations.Cite source={['github', 'git']}>
                Once commits are pushed and somebody may have built on them, leave them as they are.
              </Citations.Cite>
            </p>
          </Citations.Content>
          <Citations.Tray>Taken from</Citations.Tray>
        </Citations.Bubble>
      ) : null}
    </Citations>
  );
}
