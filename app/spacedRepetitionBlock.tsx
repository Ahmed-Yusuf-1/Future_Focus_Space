import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BlockDialog } from '@/components/cards/BlockDialog';
import { CardDialog } from '@/components/cards/CardDialog';
import { CouldNotRead } from '@/components/data/CouldNotRead';
import {
  deleteDeck,
  readCards,
  readDeck,
  type Card,
  type Deck,
} from '@/components/data/decks';
import { tellNotSaved } from '@/components/data/problem';
import { useReading } from '@/components/data/useReading';
import { whenDue } from '@/components/fsrsService';
import { useTheme } from '@/components/ThemeContext';
import { BigButton } from '@/components/ui/BigButton';
import { Button } from '@/components/ui/Button';
import { Confirm } from '@/components/ui/Confirm';
import { Page, Section } from '@/components/ui/Page';
import { LinkRow } from '@/components/ui/Row';
import { TextField } from '@/components/ui/TextField';
import { useNavigationGuard } from '@/components/useNavigationGuard';

/** So many cards are shown at first, and with every "Show more". */
const PORTION = 30;
/** From here on looking through them is slower than searching. */
const NEEDS_SEARCH = 8;

/** One block: review it, and write, find, change and delete its cards. */
export default function Block() {
  const params = useLocalSearchParams();
  const blockId = typeof params.blockId === 'string' ? params.blockId : '';
  const { colors } = useTheme();
  const router = useRouter();
  const goOnce = useNavigationGuard();

  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(PORTION);
  const read = useCallback(async () => {
    const [block, cards] = await Promise.all([
      readDeck(blockId),
      readCards(blockId, { search, limit }),
    ]);
    return { block, cards };
  }, [blockId, search, limit]);
  const { status, value, at, reload } = useReading(read);

  const [open, setOpen] = useState<
    'new card' | 'card' | 'name' | 'delete' | null
  >(null);
  const [picked, setPicked] = useState<Card>();
  const close = () => setOpen(null);
  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace('/spacedRepetition');

  const block = value?.block;
  const remove = async () => {
    try {
      await deleteDeck(blockId);
      goBack();
    } catch (error) {
      tellNotSaved('The change', error);
    }
  };

  return (
    <>
      <Page
        tag="Block"
        title={block?.name ?? 'Block'}
        about={block ? describe(block, at) : undefined}
      >
        {status === 'failed' ? (
          <View style={styles.first}>
            <CouldNotRead what="This block" onRetry={() => void reload()} />
          </View>
        ) : !value ? (
          <ActivityIndicator
            size="large"
            color={colors.text}
            style={styles.first}
          />
        ) : !block ? (
          <View style={styles.first}>
            <Text style={[styles.text, { color: colors.text }]}>
              This block does not exist any more.
            </Text>
            <Button title="Back" onPress={goBack} />
          </View>
        ) : (
          <>
            <View style={styles.first}>
              {block.dueCount > 0 && (
                <BigButton
                  title={`Review ${block.dueCount} ${block.dueCount === 1 ? 'card' : 'cards'}`}
                  onPress={() =>
                    goOnce(() =>
                      router.push({ pathname: '/review', params: { blockId } }),
                    )
                  }
                  icon={(color) => (
                    <MaterialCommunityIcons
                      name="cards-outline"
                      size={20}
                      color={color}
                    />
                  )}
                />
              )}
              <BigButton
                title="New card"
                tone="blue"
                onPress={() => setOpen('new card')}
                icon={(color) => (
                  <Feather name="plus" size={20} color={color} />
                )}
              />
            </View>

            {block.cardCount > 0 && (
              <Section title="Cards">
                {block.cardCount >= NEEDS_SEARCH && (
                  <TextField
                    label="Find a card"
                    icon="search"
                    value={search}
                    onChangeText={(text) => {
                      setSearch(text);
                      setLimit(PORTION);
                    }}
                    autoCorrect={false}
                    returnKeyType="search"
                  />
                )}
                {value.cards.map((card) => (
                  <CardRow
                    key={card.id}
                    card={card}
                    now={at}
                    onPress={() => {
                      setPicked(card);
                      setOpen('card');
                    }}
                  />
                ))}
                {value.cards.length === 0 && (
                  <Text style={[styles.text, { color: colors.text }]}>
                    No card has these words in it.
                  </Text>
                )}
                {value.cards.length === limit && (
                  <Button
                    kind="link"
                    title="Show more"
                    onPress={() => setLimit((shown) => shown + PORTION)}
                  />
                )}
              </Section>
            )}

            <Section title="This block">
              <LinkRow
                icon={<Feather name="edit-3" size={18} color={colors.text} />}
                title="Rename"
                onPress={() => setOpen('name')}
              />
              <LinkRow
                icon={<Feather name="trash-2" size={18} color={colors.text} />}
                title="Delete"
                onPress={() => setOpen('delete')}
              />
            </Section>
          </>
        )}
      </Page>

      <CardDialog
        isOpen={open === 'new card'}
        blockId={blockId}
        onClose={close}
        onSaved={() => void reload()}
      />
      <CardDialog
        isOpen={open === 'card'}
        card={picked}
        onClose={close}
        onSaved={() => void reload()}
        onDeleted={() => void reload()}
      />
      {block && (
        <>
          <BlockDialog
            isOpen={open === 'name'}
            block={block}
            onClose={close}
            onSaved={() => {
              close();
              void reload();
            }}
          />
          <Confirm
            isOpen={open === 'delete'}
            title={`Delete “${block.name}”?`}
            text={
              block.cardCount === 0
                ? 'It has no cards.'
                : `Its ${block.cardCount === 1 ? 'card goes' : `${block.cardCount} cards go`} with it. This cannot be undone.`
            }
            yes="Delete it"
            no="Keep it"
            onYes={() => void remove()}
            onClose={close}
          />
        </>
      )}
    </>
  );
}

function describe({ cardCount, dueCount, nextDue }: Deck, now: number) {
  if (cardCount === 0)
    return 'Write a question and its answer. You can review it right away.';
  const cards = `${cardCount} ${cardCount === 1 ? 'card' : 'cards'}.`;
  return dueCount > 0
    ? cards
    : `${cards} All caught up. The next one comes back ${whenDue(nextDue ?? 0, now)}.`;
}

function CardRow({
  card,
  now,
  onPress,
}: {
  card: Card;
  now: number;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const due = card.reps === 0 ? 'New' : `Comes back ${whenDue(card.due, now)}`;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${card.question}. ${due}`}
      accessibilityHint="Changes or deletes this card"
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.cardBorder },
        pressed && styles.pressed,
      ]}
    >
      <Text numberOfLines={2} style={[styles.text, { color: colors.text }]}>
        {card.question}
      </Text>
      <Text style={[styles.small, { color: colors.textSecondary }]}>{due}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  first: { marginTop: 20, gap: 14 },
  text: { fontFamily: 'Lato_400Regular', fontSize: 16, lineHeight: 23 },
  small: { fontFamily: 'Lato_400Regular', fontSize: 14, lineHeight: 19 },
  card: {
    minHeight: 64,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: 'center',
    gap: 2,
  },
  pressed: { opacity: 0.6 },
});
