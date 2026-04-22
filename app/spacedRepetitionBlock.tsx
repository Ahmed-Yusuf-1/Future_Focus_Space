import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../components/ThemeContext';
import {
  appendCardToBlock,
  CardReviewLevel,
  readSpacedRepetitionBlocks,
  setCardReviewLevel,
  SpacedRepetitionBlock,
  SpacedRepetitionCard,
} from '../components/spacedRepetitionStorage';

const FLIP_DURATION_MS = 360;
const SWIPE_THRESHOLD = 45;
const SWIPE_VELOCITY_THRESHOLD = 0.2;
const SWIPE_OUT_DURATION_MS = 190;
const SCREEN_WIDTH = Dimensions.get('window').width;

const pickRandomId = (ids: string[]) => ids[Math.floor(Math.random() * ids.length)];

const chooseNextCardId = (
  cards: SpacedRepetitionCard[],
  currentCardId: string,
  seenCardIds: string[],
) => {
  const candidateIds = cards.map((card) => card.id).filter((id) => id !== currentCardId);
  if (candidateIds.length === 0) {
    return currentCardId;
  }

  const unseenCandidateIds = candidateIds.filter((id) => !seenCardIds.includes(id));
  const sourceIds = unseenCandidateIds.length > 0 ? unseenCandidateIds : candidateIds;

  return pickRandomId(sourceIds);
};

const getReviewColor = (
  reviewLevel: CardReviewLevel | undefined,
  colors: ReturnType<typeof useTheme>['colors'],
) => {
  if (reviewLevel === 'good') return colors.blue;
  if (reviewLevel === 'hard') return colors.beige;
  if (reviewLevel === 'difficult') return colors.drawerBg;

  return colors.green;
};

const getReviewTextColor = (
  reviewLevel: CardReviewLevel | undefined,
  colors: ReturnType<typeof useTheme>['colors'],
) => {
  if (reviewLevel === 'difficult') return colors.white;

  return colors.text;
};

const getReviewLabelColor = (
  reviewLevel: CardReviewLevel | undefined,
  colors: ReturnType<typeof useTheme>['colors'],
) => {
  if (reviewLevel === 'difficult') return 'rgba(255,255,255,0.72)';

  return colors.textSecondary;
};

export default function SpacedRepetitionBlockPage() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ blockId?: string }>();
  const blockId = typeof params.blockId === 'string' ? params.blockId : '';

  const [blocks, setBlocks] = useState<SpacedRepetitionBlock[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateCardOpen, setIsCreateCardOpen] = useState(false);
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const [currentCardId, setCurrentCardId] = useState<string | null>(null);
  const [seenCardIds, setSeenCardIds] = useState<string[]>([]);
  const [isFlipped, setIsFlipped] = useState(false);

  const flipAnimatedValue = useRef(new Animated.Value(0)).current;
  const swipeAnimatedValue = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  const selectedBlock = useMemo(
    () => blocks.find((block) => block.id === blockId) ?? null,
    [blocks, blockId],
  );

  const currentCard = useMemo(() => {
    if (!selectedBlock || !currentCardId) return null;

    return selectedBlock.cards.find((card) => card.id === currentCardId) ?? null;
  }, [selectedBlock, currentCardId]);

  const stackedPreviewCards = useMemo(() => {
    if (!selectedBlock || !currentCardId) return [];

    const unseen = selectedBlock.cards.filter(
      (card) => card.id !== currentCardId && !seenCardIds.includes(card.id),
    );
    const seen = selectedBlock.cards.filter(
      (card) => card.id !== currentCardId && seenCardIds.includes(card.id),
    );

    return [...unseen, ...seen].slice(0, 2);
  }, [selectedBlock, currentCardId, seenCardIds]);

  const unseenRemainingCount = useMemo(() => {
    if (!selectedBlock) return 0;

    return selectedBlock.cards.filter((card) => !seenCardIds.includes(card.id)).length;
  }, [selectedBlock, seenCardIds]);

  const frontRotateY = flipAnimatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const backRotateY = flipAnimatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '360deg'],
  });

  const swipeRotate = swipeAnimatedValue.x.interpolate({
    inputRange: [-SCREEN_WIDTH, 0, SCREEN_WIDTH],
    outputRange: ['-10deg', '0deg', '10deg'],
    extrapolate: 'clamp',
  });

  const loadBlocks = useCallback(async () => {
    const storedBlocks = await readSpacedRepetitionBlocks();
    setBlocks(storedBlocks);
    setIsLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadBlocks();
    }, [loadBlocks]),
  );

  useEffect(() => {
    if (!selectedBlock || selectedBlock.cards.length === 0) {
      setCurrentCardId(null);
      setSeenCardIds([]);
      setIsFlipped(false);
      flipAnimatedValue.setValue(0);
      swipeAnimatedValue.setValue({ x: 0, y: 0 });
      return;
    }

    const cardIds = selectedBlock.cards.map((card) => card.id);

    if (!currentCardId || !cardIds.includes(currentCardId)) {
      const initialCardId = pickRandomId(cardIds);
      setCurrentCardId(initialCardId);
      setSeenCardIds([initialCardId]);
      setIsFlipped(false);
      flipAnimatedValue.setValue(0);
      swipeAnimatedValue.setValue({ x: 0, y: 0 });
      return;
    }

    if (!seenCardIds.includes(currentCardId)) {
      setSeenCardIds((prev) => [...prev, currentCardId]);
    }
  }, [selectedBlock, currentCardId, seenCardIds, flipAnimatedValue, swipeAnimatedValue]);

  const advanceToNextCard = useCallback(() => {
    if (!selectedBlock || !currentCardId) return;

    const nextCardId = chooseNextCardId(selectedBlock.cards, currentCardId, seenCardIds);

    setCurrentCardId(nextCardId);
    setSeenCardIds((prev) => {
      const withCurrent = prev.includes(currentCardId) ? prev : [...prev, currentCardId];
      const withNext = withCurrent.includes(nextCardId) ? withCurrent : [...withCurrent, nextCardId];

      // Reset the seen cycle after every card is shown once, keeping the new top card as seen.
      if (withNext.length >= selectedBlock.cards.length) {
        return [nextCardId];
      }

      return withNext;
    });

    setIsFlipped(false);
    flipAnimatedValue.setValue(0);
    swipeAnimatedValue.setValue({ x: 0, y: 0 });
  }, [selectedBlock, currentCardId, seenCardIds, flipAnimatedValue, swipeAnimatedValue]);

  const animateCardAdvance = useCallback(
    (direction: 1 | -1) => {
      Animated.timing(swipeAnimatedValue, {
        toValue: { x: direction * SCREEN_WIDTH * 1.05, y: 0 },
        duration: SWIPE_OUT_DURATION_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start(() => {
        advanceToNextCard();
      });
    },
    [advanceToNextCard, swipeAnimatedValue],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > 4 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderMove: Animated.event(
          [null, { dx: swipeAnimatedValue.x, dy: swipeAnimatedValue.y }],
          { useNativeDriver: false },
        ),
        onPanResponderRelease: (_, gesture) => {
          const didPassDistance = Math.abs(gesture.dx) > SWIPE_THRESHOLD;
          const didPassVelocity = Math.abs(gesture.vx) > SWIPE_VELOCITY_THRESHOLD;

          if (didPassDistance || didPassVelocity) {
            const direction = gesture.dx > 0 ? 1 : -1;
            animateCardAdvance(direction);

            return;
          }

          Animated.spring(swipeAnimatedValue, {
            toValue: { x: 0, y: 0 },
            friction: 6,
            tension: 120,
            useNativeDriver: false,
          }).start();
        },
        onPanResponderTerminate: () => {
          Animated.spring(swipeAnimatedValue, {
            toValue: { x: 0, y: 0 },
            friction: 6,
            tension: 120,
            useNativeDriver: false,
          }).start();
        },
      }),
    [animateCardAdvance, swipeAnimatedValue],
  );

  const handleFlipCard = () => {
    if (!currentCard) return;

    const nextFlipState = !isFlipped;

    Animated.timing(flipAnimatedValue, {
      toValue: nextFlipState ? 1 : 0,
      duration: FLIP_DURATION_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    setIsFlipped(nextFlipState);
  };

  const openCreateCard = () => {
    if (!selectedBlock) return;
    setNewQuestion('');
    setNewAnswer('');
    setIsCreateCardOpen(true);
  };

  const handleCreateCard = async () => {
    if (!selectedBlock) return;

    const updatedBlocks = await appendCardToBlock(selectedBlock.id, newQuestion, newAnswer);
    setBlocks(updatedBlocks);
    setIsCreateCardOpen(false);
  };

  const handleReview = async (level: CardReviewLevel) => {
    if (!selectedBlock || !currentCard) return;

    const updatedBlocks = await setCardReviewLevel(selectedBlock.id, currentCard.id, level);
    setBlocks(updatedBlocks);

    // Reuse swipe motion for review buttons to keep interaction feedback consistent.
    const direction: 1 | -1 = level === 'hard' || level === 'difficult' ? -1 : 1;
    animateCardAdvance(direction);
  };

  const currentFrontColor = getReviewColor(currentCard?.reviewLevel, colors);
  const currentFrontTextColor = getReviewTextColor(currentCard?.reviewLevel, colors);
  const currentFrontLabelColor = getReviewLabelColor(currentCard?.reviewLevel, colors);

  if (isLoading) {
    return (
      <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} style={styles.container}>
        <View style={styles.loaderState}>
          <ActivityIndicator size="large" color={colors.text} />
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} style={styles.container}>
      <StatusBar barStyle={colors.statusBar} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.headerSection, { paddingTop: insets.top + 20 }]}>
          <View style={[styles.tagContainer, { borderColor: colors.tagBorder }]}>
            <Text style={[styles.tagText, { color: colors.text }]}>Retention Method</Text>
          </View>
          <Text style={[styles.heroTitle, { color: colors.text }]}>Block<Text style={styles.heroTitleItalic}> cards.</Text></Text>
          <Text style={[styles.heroSubtitle, { color: colors.text }]}> 
            {selectedBlock
              ? `Cards inside ${selectedBlock.name}. Tap to flip and swipe left or right for another question.`
              : 'This block is no longer available.'}
          </Text>
        </View>

        <View style={styles.sectionContainer}>
          {!selectedBlock ? (
            <View style={[styles.emptyState, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>Block Not Found</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>Open another block from the grid and try again.</Text>
            </View>
          ) : (
            <>
              <View style={styles.sectionHeaderRow}>
                <View>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>{selectedBlock.name}</Text>
                  <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}> 
                    {selectedBlock.cards.length} total {selectedBlock.cards.length === 1 ? 'card' : 'cards'} • Tap to flip • Swipe for random unseen
                  </Text>
                </View>

                <Pressable
                  onPress={openCreateCard}
                  style={[styles.inlineButton, { borderColor: colors.cardBorder, backgroundColor: colors.card }]}
                  accessibilityRole="button"
                  accessibilityLabel="Create card in selected block"
                  testID="open-create-card-button"
                >
                  <Text style={[styles.inlineButtonText, { color: colors.text }]}>+ New Card</Text>
                </Pressable>
              </View>

              <Text style={[styles.progressHint, { color: colors.textSecondary }]}>
                {`Unseen cards left this round: ${unseenRemainingCount}`}
              </Text>

              {currentCard ? (
                <View style={styles.deckOuterContainer}>
                  {stackedPreviewCards[1] ? (
                    <View
                      style={[
                        styles.deckCard,
                        styles.previewCardTwo,
                        { backgroundColor: colors.card, borderColor: colors.cardBorder },
                      ]}
                    >
                      <Text style={[styles.previewLabel, { color: colors.textSecondary }]}>Later</Text>
                      <Text style={[styles.previewText, { color: colors.text }]} numberOfLines={3}>
                        {stackedPreviewCards[1].question}
                      </Text>
                    </View>
                  ) : null}

                  {stackedPreviewCards[0] ? (
                    <View
                      style={[
                        styles.deckCard,
                        styles.previewCardOne,
                        { backgroundColor: colors.card, borderColor: colors.cardBorder },
                      ]}
                    >
                      <Text style={[styles.previewLabel, { color: colors.textSecondary }]}>Up Next</Text>
                      <Text style={[styles.previewText, { color: colors.text }]} numberOfLines={3}>
                        {stackedPreviewCards[0].question}
                      </Text>
                    </View>
                  ) : null}

                  <Animated.View
                    {...panResponder.panHandlers}
                    style={[
                      styles.deckCard,
                      styles.activeDeckCard,
                      {
                        transform: [
                          { translateX: swipeAnimatedValue.x },
                          { translateY: swipeAnimatedValue.y },
                          { rotate: swipeRotate },
                        ],
                      },
                    ]}
                  >
                    <Pressable
                      onPress={handleFlipCard}
                      style={styles.flipPressable}
                      accessibilityRole="button"
                      accessibilityLabel="Tap to flip, swipe for next question"
                      testID={`current-card-${currentCard.id}`}
                    >
                      <View style={styles.cardPerspective}>
                        <Animated.View
                          style={[
                            styles.cardFace,
                            {
                              backgroundColor: currentFrontColor,
                              borderColor: colors.cardBorder,
                              transform: [{ rotateY: frontRotateY }],
                            },
                          ]}
                        >
                          <Text style={[styles.faceLabel, { color: currentFrontLabelColor }]}>Question</Text>
                          <Text style={[styles.faceText, { color: currentFrontTextColor }]} numberOfLines={9}>
                            {currentCard.question}
                          </Text>
                        </Animated.View>

                        <Animated.View
                          style={[
                            styles.cardFace,
                            {
                              backgroundColor: colors.drawerBg,
                              borderColor: colors.cardBorder,
                              transform: [{ rotateY: backRotateY }],
                            },
                          ]}
                        >
                          <Text style={[styles.faceLabel, { color: 'rgba(255,255,255,0.72)' }]}>Answer</Text>
                          <Text style={[styles.faceText, { color: colors.white }]} numberOfLines={9}>
                            {currentCard.answer}
                          </Text>
                        </Animated.View>
                      </View>
                    </Pressable>
                  </Animated.View>
                </View>
              ) : (
                <View style={[styles.emptyState, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>No Cards Yet</Text>
                  <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>Add a question and answer to start your stack.</Text>
                </View>
              )}

              {currentCard ? (
                <View style={styles.reviewButtonsRow}>
                  <Pressable
                    onPress={() => handleReview('easy')}
                    style={[
                      styles.reviewButton,
                      {
                        backgroundColor: colors.green,
                        borderColor: colors.cardBorder,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Rate card easy"
                    testID="review-easy-button"
                  >
                    <Text style={[styles.reviewButtonText, { color: colors.text }]}>Easy</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleReview('good')}
                    style={[
                      styles.reviewButton,
                      {
                        backgroundColor: colors.blue,
                        borderColor: colors.cardBorder,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Rate card good"
                    testID="review-good-button"
                  >
                    <Text style={[styles.reviewButtonText, { color: colors.text }]}>Good</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleReview('hard')}
                    style={[
                      styles.reviewButton,
                      {
                        backgroundColor: colors.beige,
                        borderColor: colors.cardBorder,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Rate card hard"
                    testID="review-hard-button"
                  >
                    <Text style={[styles.reviewButtonText, { color: colors.text }]}>Hard</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleReview('difficult')}
                    style={[
                      styles.reviewButton,
                      {
                        backgroundColor: colors.drawerBg,
                        borderColor: colors.drawerBg,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Rate card difficult"
                    testID="review-difficult-button"
                  >
                    <Text style={[styles.reviewButtonText, { color: colors.white }]}>Difficult</Text>
                  </Pressable>
                </View>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={isCreateCardOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsCreateCardOpen(false)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: colors.modalOverlay }]}>
          <View style={[styles.modalCard, { backgroundColor: colors.bone, borderColor: colors.cardBorder }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Create New Card</Text>
            <TextInput
              value={newQuestion}
              onChangeText={setNewQuestion}
              placeholder="Question"
              placeholderTextColor={colors.placeholder}
              style={[
                styles.modalInput,
                {
                  color: colors.text,
                  borderColor: colors.inputBorder,
                  backgroundColor: colors.inputBg,
                },
              ]}
              maxLength={140}
              autoFocus
            />
            <TextInput
              value={newAnswer}
              onChangeText={setNewAnswer}
              placeholder="Answer"
              placeholderTextColor={colors.placeholder}
              style={[
                styles.modalInput,
                styles.answerInput,
                {
                  color: colors.text,
                  borderColor: colors.inputBorder,
                  backgroundColor: colors.inputBg,
                },
              ]}
              maxLength={280}
              multiline
              textAlignVertical="top"
            />

            <View style={styles.modalButtons}>
              <Pressable
                onPress={() => setIsCreateCardOpen(false)}
                style={[styles.modalButton, { borderColor: colors.cardBorder, backgroundColor: colors.card }]}
                accessibilityRole="button"
                accessibilityLabel="Cancel creating card"
              >
                <Text style={[styles.modalButtonText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleCreateCard}
                disabled={!newQuestion.trim() || !newAnswer.trim()}
                style={[
                  styles.modalButton,
                  styles.modalButtonPrimary,
                  {
                    backgroundColor:
                      newQuestion.trim() && newAnswer.trim() ? colors.dark : colors.progressBg,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Create card"
                testID="confirm-create-card-button"
              >
                <Text style={[styles.modalButtonText, { color: colors.white }]}>Create</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  loaderState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSection: {
    paddingHorizontal: 24,
    paddingBottom: 18,
  },
  tagContainer: {
    borderWidth: 1,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 50,
    marginBottom: 14,
  },
  tagText: {
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  heroTitle: {
    fontSize: 34,
    fontFamily: 'PlayfairDisplay_400Regular',
    lineHeight: 38,
  },
  heroTitleItalic: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 34,
  },
  heroSubtitle: {
    fontSize: 15,
    fontFamily: 'Lato_400Regular',
    opacity: 0.72,
    marginTop: 10,
    lineHeight: 22,
  },
  sectionContainer: {
    paddingHorizontal: 24,
    paddingTop: 6,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 24,
    fontFamily: 'PlayfairDisplay_400Regular',
  },
  sectionSubtitle: {
    marginTop: 2,
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
  },
  progressHint: {
    fontSize: 13,
    fontFamily: 'Lato_400Regular',
    marginBottom: 10,
  },
  inlineButton: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  inlineButtonText: {
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  deckOuterContainer: {
    width: '100%',
    minHeight: 480,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  deckCard: {
    width: '92%',
    height: 370,
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  activeDeckCard: {
    position: 'absolute',
    top: 44,
  },
  previewCardOne: {
    position: 'absolute',
    top: 74,
    padding: 16,
    justifyContent: 'flex-end',
    transform: [{ scale: 0.97 }],
    opacity: 0.95,
  },
  previewCardTwo: {
    position: 'absolute',
    top: 98,
    padding: 16,
    justifyContent: 'flex-end',
    transform: [{ scale: 0.94 }],
    opacity: 0.85,
  },
  previewLabel: {
    fontSize: 11,
    fontFamily: 'Lato_400Regular',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
  },
  previewText: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: 'Lato_400Regular',
  },
  flipPressable: {
    flex: 1,
  },
  cardPerspective: {
    flex: 1,
    transform: [{ perspective: 1000 }],
  },
  cardFace: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
    backfaceVisibility: 'hidden',
  },
  faceLabel: {
    fontSize: 11,
    fontFamily: 'Lato_400Regular',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  faceText: {
    textAlign: 'center',
    fontSize: 20,
    lineHeight: 30,
    fontFamily: 'Lato_400Regular',
    paddingHorizontal: 6,
  },
  reviewButtonsRow: {
    marginTop: 8,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  reviewButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewButtonText: {
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  emptyState: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 18,
    marginTop: 4,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: 'PlayfairDisplay_400Regular',
  },
  emptySubtitle: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: 'Lato_400Regular',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  },
  modalTitle: {
    fontSize: 22,
    fontFamily: 'PlayfairDisplay_400Regular',
    marginBottom: 12,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: 'Lato_400Regular',
    marginBottom: 10,
  },
  answerInput: {
    minHeight: 86,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 4,
    gap: 10,
  },
  modalButton: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  modalButtonPrimary: {
    borderWidth: 0,
  },
  modalButtonText: {
    fontSize: 14,
    fontFamily: 'Lato_400Regular',
  },
});
