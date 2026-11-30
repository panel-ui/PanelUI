'use client';

import { useState } from 'react';
import { EmojiPicker } from 'panelui-web/emoji-picker';

const MOODS = ['😀', '😍', '🤔', '😮', '😢', '😡', '🥱', '🥳'];

export default function EmojiPickerDial() {
  const [mood, setMood] = useState('🙂');
  const [open, setOpen] = useState(false);
  return (
    <EmojiPicker
      open={open}
      onOpenChange={setOpen}
      onSelect={({ emoji }) => {
        setMood(emoji);
        setOpen(false);
      }}
    >
      <EmojiPicker.Trigger className="size-14 bg-muted text-2xl" aria-label={`Mood: ${mood}`}>
        {mood}
      </EmojiPicker.Trigger>
      <EmojiPicker.Content over>
        <EmojiPicker.Dial emojis={MOODS} hint="How was it?" />
      </EmojiPicker.Content>
    </EmojiPicker>
  );
}
