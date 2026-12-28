import { useState } from 'react';
import { addDeck, renameDeck } from '../data/decks';
import { tellNotSaved } from '../data/problem';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { TextField } from '../ui/TextField';

/** Asks for the name of a new block, or a better one for an old block. */
export function BlockDialog({
  isOpen,
  block,
  onClose,
  onSaved,
}: {
  isOpen: boolean;
  /** Left out for a new one. */
  block?: { id: string; name: string };
  onClose: () => void;
  onSaved: (id: string) => void;
}) {
  const [name, setName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [wasOpen, setWasOpen] = useState(false);
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) setName(block?.name ?? '');
  }

  const save = async () => {
    if (!name.trim() || isSaving) return;
    setIsSaving(true);
    try {
      if (block) await renameDeck(block.id, name);
      onSaved(block ? block.id : await addDeck(name));
    } catch (error) {
      // Stays open, so that the name is not lost.
      tellNotSaved('The block', error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={block ? 'Rename the block' : 'New block'}
      actions={
        <>
          <Button
            title={block ? 'Save' : 'Create'}
            onPress={() => void save()}
            isDisabled={!name.trim()}
          />
          <Button kind="link" title="Cancel" onPress={onClose} />
        </>
      }
    >
      <TextField
        label="Name"
        placeholder="Biology"
        value={name}
        onChangeText={setName}
        maxLength={60}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={() => void save()}
      />
    </Dialog>
  );
}
