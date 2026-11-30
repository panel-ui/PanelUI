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

export default function CitationsStreaming() {
  // How many sources have been found. The answer starts when they all have.
  const [found, setFound] = useState(0);
  const searching = found < FOUND.length;

  useEffect(() => {
    if (!searching) return;
    const timer = window.setTimeout(() => setFound(found + 1), found === 0 ? 1300 : 750);
    return () => window.clearTimeout(timer);
  }, [searching, found]);

  return (
    <Citations sources={FOUND.slice(0, found)} className="max-w-lg">
      <Citations.Status open={searching}>{found === 0 ? 'Searching' : `Found ${found} of 5`}</Citations.Status>
      <Citations.Bubble>
        {searching ? null : (
          <Citations.Content stream>
            <p>
              Three things to read this week:{' '}
              <Citations.Cite source="effect">when an effect can be left out</Citations.Cite>,{' '}
              <Citations.Cite source={['git', 'github', 'atlassian']}>when a rebase is safe</Citations.Cite>, and{' '}
              <Citations.Cite source="mdn">how the browser can animate between two states of a page</Citations.Cite>.
            </p>
            <p>The first is the shortest, and the one most likely to change what you write tomorrow.</p>
          </Citations.Content>
        )}
        <Citations.Tray early>{searching ? 'Finding sources' : 'Taken from'}</Citations.Tray>
      </Citations.Bubble>
    </Citations>
  );
}
