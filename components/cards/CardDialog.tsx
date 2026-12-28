import { useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { addCard, deleteCard, editCard, type Card } from '../data/decks';
import { tellNotSaved } from '../data/problem';
import { useTheme } from '../ThemeContext';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { TextField, type FieldRef } from '../ui/TextField';

/** Writes a new card, or changes or deletes one. */
export function CardDialog({
  isOpen,
  blockId,
  card,
  onClose,
  onSaved,
  onDeleted,
}: {
  isOpen: boolean;
  /** Where a new card goes. */
  blockId?: string;
  /** Left out for a new one. */
  card?: Card;
  onClose: () => void;
  onSaved: (question: string, answer: string) => void;
  onDeleted?: () => void;
}) {
  const { colors } = useTheme();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [added, setAdded] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const isBusy = useRef(false);
  const questionField = useRef<FieldRef>(null);
  const answerField = useRef<FieldRef>(null);

  const [wasOpen, setWasOpen] = useState(false);
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setAdded(0);
      setIsDeleting(false);
      // A new card that was not finished is still there.
      if (card) {
        setQuestion(card.question);
        setAnswer(card.answer);
      }
    }
  }

  const isComplete = !!question.trim() && !!answer.trim();
  const save = async (another: boolean) => {
    // A second tap would save it twice.
    if (!isComplete || isBusy.current) return;
    isBusy.current = true;
    try {
      if (card) await editCard(card.id, question, answer);
      else if (blockId) await addCard(blockId, question, answer);
      onSaved(question.trim(), answer.trim());
      if (!card) {
        setQuestion('');
        setAnswer('');
      }
      if (!another) return onClose();
      setAdded((count) => count + 1);
      questionField.current?.focus();
    } catch (error) {
      // Stays open, so that nothing has to be typed again.
      tellNotSaved('The card', error);
    } finally {
      isBusy.current = false;
    }
  };
  const remove = async () => {
    if (!card) return;
    try {
      await deleteCard(card.id);
      onClose();
      onDeleted?.();
    } catch (error) {
      tellNotSaved('The change', error);
    }
  };

  const text = [styles.text, { color: colors.text }];
  if (isDeleting)
    return (
      <Dialog
        isOpen={isOpen}
        onClose={onClose}
        title="Delete this card?"
        actions={
          <>
            <Button title="Keep it" onPress={() => setIsDeleting(false)} />
            <Button
              kind="plain"
              title="Delete it"
              onPress={() => void remove()}
            />
          </>
        }
      >
        <Text style={text}>{card?.question}</Text>
      </Dialog>
    );

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={card ? 'Change the card' : 'New card'}
      actions={
        <>
          <Button
            title="Save"
            onPress={() => void save(false)}
            isDisabled={!isComplete}
          />
          {card ? (
            <Button
              kind="link"
              title="Delete this card"
              onPress={() => setIsDeleting(true)}
            />
          ) : (
            <Button
              kind="plain"
              title="Save and write another"
              onPress={() => void save(true)}
              isDisabled={!isComplete}
            />
          )}
        </>
      }
    >
      <TextField
        ref={questionField}
        label="Question"
        placeholder="What does ATP do?"
        value={question}
        onChangeText={setQuestion}
        maxLength={500}
        multiline
        autoFocus={!card}
      />
      <TextField
        ref={answerField}
        label="Answer"
        placeholder="It carries energy in cells."
        value={answer}
        onChangeText={setAnswer}
        maxLength={1000}
        multiline
      />
      {added > 0 && (
        <Text accessibilityLiveRegion="polite" style={text}>
          {added === 1 ? 'Saved.' : `Saved. ${added} new cards.`}
        </Text>
      )}
    </Dialog>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: 'Lato_400Regular', fontSize: 16, lineHeight: 23 },
});
