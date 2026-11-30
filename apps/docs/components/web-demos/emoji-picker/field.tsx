'use client';

import { useState } from 'react';
import { EmojiPicker } from 'panelui-web/emoji-picker';

export default function EmojiPickerInField() {
  const [text, setText] = useState('');
  return (
    <div className="w-full max-w-sm">
      <EmojiPicker onSelect={({ emoji }) => setText((value) => value + emoji)}>
        <EmojiPicker.Field
          aria-label="Message"
          placeholder="Message"
          value={text}
          onChange={(event) => setText(event.target.value)}
        >
          <EmojiPicker.Trigger />
        </EmojiPicker.Field>
        <EmojiPicker.Content>
          <EmojiPicker.Sphere />
        </EmojiPicker.Content>
      </EmojiPicker>
    </div>
  );
}
