'use client';

import { ClaudeMark, DeepSeekMark, GeminiMark, OpenAIMark } from '@/components/model-logos';
import { ModelPicker, type ModelPickerItem, type ModelPickerProvider } from 'panelui-web/model-picker';

const PROVIDERS: ModelPickerProvider[] = [
  { value: 'anthropic', label: 'Anthropic', icon: <ClaudeMark /> },
  { value: 'openai', label: 'OpenAI', icon: <OpenAIMark /> },
  { value: 'google', label: 'Google', icon: <GeminiMark /> },
  { value: 'deepseek', label: 'DeepSeek', icon: <DeepSeekMark />, status: 'limited' },
];

/** What each model's share of the week has gone on. */
const week = (limit: number, chat: number, agents: number, resets: string) => ({
  limit,
  label: 'This week',
  unit: 'tokens',
  note: `Resets ${resets}`,
  segments: [
    { label: 'Agents', value: agents },
    { label: 'Chat', value: chat },
  ],
});

const MODELS: ModelPickerItem[] = [
  {
    value: 'claude-opus-5.5',
    label: 'Claude Opus 5.5',
    provider: 'anthropic',
    usage: week(4_000_000, 610_000, 2_420_000, 'Thursday at 09:00'),
  },
  {
    value: 'claude-sonnet-5.5',
    label: 'Claude Sonnet 5.5',
    provider: 'anthropic',
    usage: week(12_000_000, 1_900_000, 2_300_000, 'Thursday at 09:00'),
  },
  {
    value: 'claude-haiku-5.5',
    label: 'Claude Haiku 5.5',
    provider: 'anthropic',
    usage: { limit: 40_000_000, state: 'idle', label: 'This week', unit: 'tokens', note: 'Not used this week' },
  },
  {
    value: 'gpt-5.5',
    label: 'GPT-5.5',
    provider: 'openai',
    usage: week(5_000_000, 940_000, 3_720_000, 'Saturday at 12:00'),
  },
  {
    value: 'gemini-3.1-pro',
    label: 'Gemini 3.1 Pro',
    provider: 'google',
    usage: week(8_000_000, 320_000, 480_000, 'Monday at 08:00'),
  },
  {
    value: 'deepseek-v4',
    label: 'DeepSeek V4',
    provider: 'deepseek',
    disabled: true,
    note: 'Rate-limited until 14:00',
  },
];

export default function ModelPickerRailUsage() {
  return (
    <ModelPicker
      items={MODELS}
      providers={PROVIDERS}
      defaultValue="claude-opus-5.5"
      defaultFavorites={['claude-opus-5.5', 'claude-sonnet-5.5', 'gpt-5.5', 'gemini-3.1-pro']}
    >
      <ModelPicker.Trigger appearance="outline" />
      <ModelPicker.Content />
    </ModelPicker>
  );
}
