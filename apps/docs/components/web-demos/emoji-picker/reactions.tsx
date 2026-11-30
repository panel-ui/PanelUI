'use client';

import { PlusSignIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useState } from 'react';
import { EmojiPicker } from 'panelui-web/emoji-picker';

export default function EmojiPickerReactions() {
  const [given, setGiven] = useState<string[]>(['🎉']);
  return (
    <div className="flex flex-col items-center gap-4">
      <EmojiPicker
        onSelect={({ emoji }) =>
          setGiven((list) => (list.includes(emoji) ? list.filter((each) => each !== emoji) : [...list, emoji]))
        }
      >
        <EmojiPicker.Reactions value={given}>
          <EmojiPicker.Trigger aria-label="More emoji" className="size-10">
            <HugeiconsIcon icon={PlusSignIcon} />
          </EmojiPicker.Trigger>
        </EmojiPicker.Reactions>
        <EmojiPicker.Content side="top" align="center">
          <EmojiPicker.Sphere size={208} />
        </EmojiPicker.Content>
      </EmojiPicker>
      <p className="h-6 text-lg">{given.join(' ')}</p>
    </div>
  );
}
