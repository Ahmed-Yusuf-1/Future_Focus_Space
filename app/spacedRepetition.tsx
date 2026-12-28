import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { BlockDialog } from '@/components/cards/BlockDialog';
import { CouldNotRead } from '@/components/data/CouldNotRead';
import { readDecks, type Deck } from '@/components/data/decks';
import { useReading } from '@/components/data/useReading';
import { whenDue } from '@/components/fsrsService';
import { useTheme } from '@/components/ThemeContext';
import { BigButton } from '@/components/ui/BigButton';
import { Page, Section } from '@/components/ui/Page';
import { FoldRow, LinkRow } from '@/components/ui/Row';
import { useNavigationGuard } from '@/components/useNavigationGuard';

const ABOUT = `You remember something longer when you recall it just before you would forget it. So each card comes back after a while: soon when you forgot it, later and later when you knew it.

Make a block for each subject and write one question on each card. Then look in every day. A few minutes are enough, and only the cards that are due are shown.`;

/** All blocks of flashcards, and what is due today. */
export default function SpacedRepetition() {
  const { colors } = useTheme();
  const router = useRouter();
  const goOnce = useNavigationGuard();
  const { status, value: blocks, at, reload } = useReading(readBlocks);
  const [isNaming, setIsNaming] = useState(false);

  const due = blocks?.reduce((sum, block) => sum + block.dueCount, 0) ?? 0;
  const openBlock = (blockId: string) =>
    goOnce(() =>
      router.push({ pathname: '/spacedRepetitionBlock', params: { blockId } }),
    );

  return (
    <>
      <Page
        tag="Retention Method"
        title="Spaced"
        accent="repetition."
        about="Cards that come back just before you forget them."
      >
        {due > 0 && (
          <View style={styles.review}>
            <BigButton
              title={`Review ${due} ${due === 1 ? 'card' : 'cards'}`}
              onPress={() => goOnce(() => router.push('/review'))}
              icon={(color) => (
                <MaterialCommunityIcons
                  name="cards-outline"
                  size={20}
                  color={color}
                />
              )}
            />
          </View>
        )}
        <Section title="Blocks">
          {status === 'failed' ? (
            <CouldNotRead what="Your blocks" onRetry={() => void reload()} />
          ) : !blocks ? (
            <ActivityIndicator size="large" color={colors.text} />
          ) : (
            <>
              {blocks.map((block) => (
                <LinkRow
                  key={block.id}
                  icon={
                    <MaterialCommunityIcons
                      name="cards-outline"
                      size={20}
                      color={colors.text}
                    />
                  }
                  title={block.name}
                  about={describe(block, at)}
                  onPress={() => openBlock(block.id)}
                />
              ))}
              <LinkRow
                icon={<Feather name="plus" size={20} color={colors.text} />}
                title={blocks.length ? 'New block' : 'Create your first block'}
                about={blocks.length ? undefined : 'One for each subject'}
                onPress={() => setIsNaming(true)}
              />
              <FoldRow
                icon={
                  <Ionicons
                    name="information-circle"
                    size={20}
                    color={colors.text}
                  />
                }
                title="How does it work?"
                more={ABOUT}
              />
            </>
          )}
        </Section>
      </Page>
      <BlockDialog
        isOpen={isNaming}
        onClose={() => setIsNaming(false)}
        onSaved={(id) => {
          setIsNaming(false);
          openBlock(id);
        }}
      />
    </>
  );
}

const readBlocks = () => readDecks();

function describe({ cardCount, dueCount, nextDue }: Deck, now: number) {
  if (cardCount === 0) return 'No cards yet';
  const cards = `${cardCount} ${cardCount === 1 ? 'card' : 'cards'}`;
  if (dueCount > 0) return `${cards}, ${dueCount} to review now`;
  return `${cards}, next one ${whenDue(nextDue ?? 0, now)}`;
}

const styles = StyleSheet.create({
  review: { marginTop: 20 },
});
