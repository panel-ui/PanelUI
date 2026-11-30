'use client';

import { useState } from 'react';
import { EmojiPicker } from 'panelui-web/emoji-picker';

export default function EmojiPickerFan() {
  const [text, setText] = useState('');
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4">
      <EmojiPicker onSelect={({ emoji }) => setText((value) => value + emoji)}>
        <EmojiPicker.Field
          aria-label="Message"
          placeholder="Message"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <EmojiPicker.Fan size={320} />
      </EmojiPicker>
    </div>
  );
}
