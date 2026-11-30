'use client';

import { AtlassianLogo, GitHubLogo, GitLogo } from '@/components/site-logos';
import { Citations, type CitationSource } from 'panelui-web/citations';

const SOURCES: CitationSource[] = [
  { id: 'git', site: 'Git', title: 'Pro Git: Rebasing', icon: <GitLogo /> },
  { id: 'atlassian', site: 'Atlassian', title: 'Merging vs. rebasing', icon: <AtlassianLogo /> },
  { id: 'github', site: 'GitHub Docs', title: 'About Git rebase', icon: <GitHubLogo /> },
];

export default function CitationsThumb() {
  return (
    <Citations sources={SOURCES} className="w-72">
      <Citations.Bubble>
        <Citations.Content className="text-sm leading-6">
          <Citations.Cite source="git">Rebase for a straight history; merge on shared branches.</Citations.Cite>
        </Citations.Content>
        <Citations.Tray>Taken from</Citations.Tray>
      </Citations.Bubble>
    </Citations>
  );
}
