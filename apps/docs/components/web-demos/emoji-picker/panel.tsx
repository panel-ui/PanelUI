'use client';

import { useState } from 'react';
import { EmojiPicker } from 'panelui-web/emoji-picker';

export default function EmojiPickerPanel() {
  const [icon, setIcon] = useState('🪴');
  return (
    <EmojiPicker onSelect={({ emoji }) => setIcon(emoji)}>
      <EmojiPicker.Trigger className="size-14 rounded-2xl border text-3xl" aria-label={`Icon: ${icon}`}>
        {icon}
      </EmojiPicker.Trigger>
      <EmojiPicker.Content side="bottom" align="center">
        <EmojiPicker.Panel />
      </EmojiPicker.Content>
    </EmojiPicker>
  );
}
