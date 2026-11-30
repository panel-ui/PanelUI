'use client';

import { useState } from 'react';
import { EmojiPicker } from 'panelui-web/emoji-picker';

export default function EmojiPickerInline() {
  const [last, setLast] = useState('');
  return (
    <div className="flex flex-col items-center gap-2">
      <EmojiPicker
        onSelect={({ emoji, name }) => setLast(`${emoji} ${name}`)}
        defaultRecents={['🍉', '🚲', '👋', '🎧', '🪴']}
      >
        <EmojiPicker.Sphere />
      </EmojiPicker>
      <p className="h-5 text-sm text-muted-foreground">{last ? `Chosen: ${last}` : 'Turn it and press one'}</p>
    </div>
  );
}
