'use client';

import { ClaudeMark, GeminiMark, MistralMark, OpenAIMark } from '@/components/model-logos';
import {
  ModelPicker,
  type ModelPickerEffortLevel,
  type ModelPickerItem,
  type ModelPickerProvider,
} from 'panelui-web/model-picker';
import { Usage } from 'panelui-web/usage';

const PROVIDERS: ModelPickerProvider[] = [
  { value: 'openai', label: 'OpenAI', icon: <OpenAIMark /> },
  { value: 'anthropic', label: 'Anthropic', icon: <ClaudeMark /> },
  { value: 'google', label: 'Google', icon: <GeminiMark /> },
  { value: 'mistral', label: 'Mistral', icon: <MistralMark /> },
];

const MODELS: ModelPickerItem[] = [
  { value: 'gpt-5.5', label: 'GPT-5.5', provider: 'openai', contextWindow: 400_000 },
  { value: 'claude-opus-5.5', label: 'Claude Opus 5.5', provider: 'anthropic', contextWindow: 1_000_000 },
  { value: 'claude-sonnet-5.5', label: 'Claude Sonnet 5.5', provider: 'anthropic', contextWindow: 1_000_000 },
  { value: 'gemini-3.1-pro', label: 'Gemini 3.1 Pro', provider: 'google', contextWindow: 1_000_000 },
  {
    value: 'gemini-3-flash',
    label: 'Gemini 3 Flash',
    provider: 'google',
    contextWindow: 1_000_000,
    supportsEffort: false,
  },
  {
    value: 'mistral-large-3',
    label: 'Mistral Large 3',
    provider: 'mistral',
    contextWindow: 256_000,
    supportsEffort: false,
  },
];

const EFFORTS: ModelPickerEffortLevel[] = [
  { value: 'low', label: 'Low', description: 'Answers at once, for quick asks' },
  { value: 'medium', label: 'Medium', description: 'Thinks briefly before answering' },
  { value: 'high', label: 'High', description: 'Works longer on hard problems' },
  { value: 'max', label: 'Max', description: 'Takes as long as it needs' },
];

const CONTEXT = [
  { label: 'System prompt', value: 9_400 },
  { label: 'Files', value: 41_800 },
  { label: 'Messages', value: 56_600 },
];

export default function ModelPickerRailEffort() {
  return (
    <ModelPicker
      items={MODELS}
      providers={PROVIDERS}
      efforts={EFFORTS}
      defaultEffort="medium"
      defaultValue="claude-sonnet-5.5"
      defaultFavorites={['claude-opus-5.5', 'claude-sonnet-5.5', 'gpt-5.5', 'gemini-3-flash']}
    >
      <ModelPicker.Trigger appearance="outline" showEffort />
      <ModelPicker.Content>
        <ModelPicker.Footer>
          <ModelPicker.Effort />
          <Usage limit={200_000} segments={CONTEXT}>
            <Usage.Trigger className="ms-auto" />
            <Usage.Content align="end">
              <Usage.Summary label="Context window" unit="tokens" />
              <Usage.Breakdown />
            </Usage.Content>
          </Usage>
        </ModelPicker.Footer>
      </ModelPicker.Content>
    </ModelPicker>
  );
}
