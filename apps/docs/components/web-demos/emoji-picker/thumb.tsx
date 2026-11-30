import { EmojiPicker } from 'panelui-web/emoji-picker';

export default function EmojiPickerThumb() {
  return (
    <EmojiPicker>
      <EmojiPicker.Reactions emojis={['👍', '❤️', '😂', '🎉']}>
        <EmojiPicker.Trigger className="size-10" />
      </EmojiPicker.Reactions>
    </EmojiPicker>
  );
}
