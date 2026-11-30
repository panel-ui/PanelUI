'use client';

import { useState } from 'react';
import { EmojiPicker, type EmojiCategory } from 'panelui-web/emoji-picker';

const CATEGORIES: EmojiCategory[] = [
  {
    value: 'sky',
    label: 'Sky',
    icon: '⛅',
    emojis: [
      '☀️ sun',
      '🌤️ mostly sunny',
      '⛅ part cloud',
      '🌦️ showers',
      '🌧️ rain',
      '⛈️ storm',
      '🌩️ lightning',
      '🌨️ snow',
      '🌪️ tornado',
      '🌫️ fog',
      '🌈 rainbow',
      '☔ umbrella',
    ].map(entry),
  },
  {
    value: 'garden',
    label: 'Garden',
    icon: '🌷',
    emojis: [
      '🌱 seedling',
      '🪴 potted plant',
      '🌷 tulip',
      '🌻 sunflower',
      '🌼 blossom',
      '🌹 rose',
      '🌿 herb',
      '🍀 clover',
      '🌵 cactus',
      '🍄 mushroom',
      '🐝 bee',
      '🦋 butterfly',
      '🐞 ladybird',
      '🐌 snail',
    ].map(entry),
  },
  {
    value: 'harvest',
    label: 'Harvest',
    icon: '🍓',
    emojis: [
      '🍓 strawberry',
      '🍅 tomato',
      '🥕 carrot',
      '🌽 maize',
      '🫑 pepper',
      '🥒 cucumber',
      '🥬 greens',
      '🧅 onion',
      '🥔 potato',
      '🍎 apple',
      '🍐 pear',
      '🍑 peach',
      '🍒 cherries',
      '🎃 pumpkin',
    ].map(entry),
  },
];

function entry(line: string) {
  const [emoji, ...name] = line.split(' ');
  return { emoji: emoji!, name: name.join(' ') };
}

export default function EmojiPickerCustom() {
  const [last, setLast] = useState('');
  return (
    <div className="flex flex-col items-center gap-2">
      <EmojiPicker categories={CATEGORIES} onSelect={({ emoji, name }) => setLast(`${emoji} ${name}`)}>
        <EmojiPicker.Sphere showTones={false} placeholder="Garden" />
      </EmojiPicker>
      <p className="h-5 text-sm text-muted-foreground">{last ? `Chosen: ${last}` : ''}</p>
    </div>
  );
}
