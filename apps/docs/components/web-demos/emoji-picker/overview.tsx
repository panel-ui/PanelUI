'use client';

import { useState } from 'react';
import { EmojiPicker } from 'panelui-web/emoji-picker';

export default function EmojiPickerOverview() {
  const [text, setText] = useState('');
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-3">
      <EmojiPicker onSelect={({ emoji }) => setText((value) => value + emoji)}>
        <EmojiPicker.Sphere />
        <EmojiPicker.Field
          aria-label="Message"
          placeholder="Message"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </EmojiPicker>
    </div>
  );
}
