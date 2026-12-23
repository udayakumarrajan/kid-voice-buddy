import { useEffect, useRef } from "react";
import { Figure } from "../character/Figure";
import { CHARACTER_LIST, type CharacterArt, type CharacterId } from "../character/art";
import { ScrollArea } from "./ScrollArea";
import { CloseIcon } from "./icons";

interface ButtonProps {
  art: CharacterArt;
  onClick(): void;
}

/** Shows who is here now, and opens the picker. */
export function FriendsButton({ art, onClick }: ButtonProps) {
  return (
    <button type="button" className="friends-button" style={{ background: art.colors.card }} onClick={onClick}
      aria-label="Choose a friend">
      <svg viewBox="190 200 620 620" aria-hidden="true"><Figure art={art} /></svg>
    </button>
  );
}

interface PickerProps {
  current: CharacterId;
  onPick(id: CharacterId): void;
  onClose(): void;
}

export function FriendsPicker({ current, onPick, onClose }: PickerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog ref={dialog} className="friends" aria-labelledby="friends-title" onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <h1 id="friends-title">Who do you want to talk to?</h1>
      <ScrollArea>
        <div className="friend-cards">
          {CHARACTER_LIST.map((art) => (
            <button key={art.id} type="button" className="friend" aria-pressed={art.id === current}
              style={{ background: art.colors.card }} onClick={() => onPick(art.id)}>
              <svg viewBox="60 60 880 860" aria-hidden="true"><Figure art={art} /></svg>
              <span>{art.name}</span>
            </button>
          ))}
        </div>
      </ScrollArea>
      <button type="button" className="friends-close" aria-label="Close" onClick={onClose}><CloseIcon /></button>
    </dialog>
  );
}
