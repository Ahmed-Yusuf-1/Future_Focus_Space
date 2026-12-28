import React, { useCallback, useMemo, useState } from 'react';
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
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../components/ThemeContext';
import { CouldNotRead } from '../components/data/CouldNotRead';
import { addCard, reviewCard, type Card } from '../components/data/decks';
import { tellNotSaved } from '../components/data/problem';
import { useDueCards } from '../components/useDueCards';
import { Rating, getNextReviewIntervals } from '../components/fsrsService';

const FLIP_DURATION_MS = 360;
const SWIPE_THRESHOLD = 45;
const SWIPE_VELOCITY_THRESHOLD = 0.2;
const SWIPE_OUT_DURATION_MS = 190;
const SCREEN_WIDTH = Dimensions.get('window').width;

export default function SpacedRepetitionBlockPage() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ blockId?: string }>();
  const blockId = typeof params.blockId === 'string' ? params.blockId : '';

  // --- FSRS Integration ---
  const { dueCards, status, refetch, blockName } = useDueCards(blockId);

  // Local session queue to allow cycling/shuffling without immediate storage writes
  const [sessionCards, setSessionCards] = useState<Card[]>(dueCards);

  // Reconcile when storage supplies a new queue, before rendering a stale card.
  const [previousDueCards, setPreviousDueCards] = useState(dueCards);
  if (previousDueCards !== dueCards) {
    setPreviousDueCards(dueCards);
    const currentIds = new Set(dueCards.map(card => card.id));
    const existingIds = new Set(sessionCards.map(card => card.id));
    setSessionCards([
      ...sessionCards.filter(card => currentIds.has(card.id)),
      ...dueCards.filter(card => !existingIds.has(card.id)),
    ]);
  }

  // UI State
  const [isCreateCardOpen, setIsCreateCardOpen] = useState(false);
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const [isFlipped, setIsFlipped] = useState(false);

  // Animation Values
  const [flipAnimatedValue] = useState(() => new Animated.Value(0));
  const [swipeAnimatedValue] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));

  // Current card and stacked preview from the local session queue
  const currentCard = sessionCards.length > 0 ? sessionCards[0] : null;
  const stackedPreviewCards = useMemo(() => sessionCards.slice(1, 3), [sessionCards]);

  // Projected intervals for the buttons
  const intervals = useMemo(() => {
    if (!currentCard) return null;
    return getNextReviewIntervals(currentCard);
  }, [currentCard]);

  const getCardColor = (card: Card | null, isBack: boolean) => {
    // Backend: The Answer part (back) should ALWAYS be the dark blue theme
    if (isBack) return colors.drawerBg;
    
    // Front part dynamic based on history
    if (!card || !card.last_rating) return colors.beige; // Default for new cards
    
    switch (card.last_rating) {
      case Rating.Again: return colors.drawerBg;
      case Rating.Hard: return colors.beige;
      case Rating.Good: return colors.blue;
      case Rating.Easy: return colors.green;
      default: return colors.beige;
    }
  };

  const getCardTextColor = (card: Card | null, isBack: boolean) => {
    // If it's the back (Answer) OR the front was previously rated "Again/Difficult" (dark bg)
    if (isBack || card?.last_rating === Rating.Again) return colors.white;
    return colors.text;
  };

  const getCardLabelColor = (card: Card | null, isBack: boolean) => {
    if (isBack || card?.last_rating === Rating.Again) return 'rgba(255, 255, 255, 0.7)';
    return colors.textSecondary;
  };

  // Interpolations for card movement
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

  // --- Handlers ---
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

  const animateCardAdvance = useCallback(
    (direction: 1 | -1, callback?: () => void | Promise<void>) => {
      Animated.timing(swipeAnimatedValue, {
        toValue: { x: direction * SCREEN_WIDTH * 1.05, y: 0 },
        duration: SWIPE_OUT_DURATION_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start(async () => {
        setIsFlipped(false);
        flipAnimatedValue.setValue(0);
        swipeAnimatedValue.setValue({ x: 0, y: 0 });
        if (callback) await callback();
        void refetch();
      });
    },
    [refetch, swipeAnimatedValue, flipAnimatedValue],
  );

  const handleReview = async (grade: Rating) => {
    if (!currentCard || !blockId) return;
    const direction = grade === Rating.Again ? -1 : 1;
    animateCardAdvance(direction, async () => {
      try {
        await reviewCard(currentCard.id, grade);
      } catch (error) {
        tellNotSaved('This review', error);
      }
    });
  };

  const handleCreateCard = async () => {
    if (!blockId || !newQuestion.trim() || !newAnswer.trim()) return;
    try {
      await addCard(blockId, newQuestion, newAnswer);
    } catch (error) {
      // The dialog stays open, so that nothing has to be typed again.
      tellNotSaved('The card', error);
      return;
    }
    setNewQuestion('');
    setNewAnswer('');
    setIsCreateCardOpen(false);
    void refetch();
  };

  const handleCycle = useCallback((direction: 1 | -1) => {
    if (sessionCards.length <= 1) {
      Animated.spring(swipeAnimatedValue, {
        toValue: { x: 0, y: 0 },
        useNativeDriver: false,
      }).start();
      return;
    }

    Animated.timing(swipeAnimatedValue, {
      toValue: { x: direction * SCREEN_WIDTH * 1.05, y: 0 },
      duration: SWIPE_OUT_DURATION_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      setSessionCards((prev) => {
        const [first, ...rest] = prev;
        return [...rest, first];
      });
      setIsFlipped(false);
      flipAnimatedValue.setValue(0);
      swipeAnimatedValue.setValue({ x: 0, y: 0 });
    });
  }, [sessionCards, swipeAnimatedValue, flipAnimatedValue]);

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
            handleCycle(direction);
            return;
          }

          Animated.spring(swipeAnimatedValue, {
            toValue: { x: 0, y: 0 },
            friction: 6,
            tension: 120,
            useNativeDriver: false,
          }).start();
        },
      }),
    [handleCycle, swipeAnimatedValue],
  );

  if (status === 'failed') {
    return (
      <LinearGradient
        colors={[colors.gradientStart, colors.gradientEnd]}
        style={[styles.container, { justifyContent: 'center', padding: 24 }]}
      >
        <StatusBar barStyle={colors.statusBar} />
        <CouldNotRead what="This block" onRetry={() => void refetch()} />
      </LinearGradient>
    );
  }

  if (status === 'loading') {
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
            {blockName}: Cards inside this block. Tap to flip and swipe for the next question.
          </Text>
        </View>

        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeaderRow}>
            <View>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>{blockName}</Text>
              <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}> 
                {dueCards.length} cards due for review • Tap to flip
              </Text>
            </View>

            <Pressable
              onPress={() => setIsCreateCardOpen(true)}
              style={[styles.inlineButton, { borderColor: colors.cardBorder, backgroundColor: colors.card }]}
            >
              <Text style={[styles.inlineButtonText, { color: colors.text }]}>+ New Card</Text>
            </Pressable>
          </View>

          <Text style={[styles.progressHint, { color: colors.textSecondary }]}>
            {`Review cards left today: ${dueCards.length}`}
          </Text>

          {currentCard ? (
            <View style={styles.deckOuterContainer}>
              {stackedPreviewCards[1] ? (
                <View style={[styles.deckCard, styles.previewCardTwo, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                  <Text style={[styles.previewLabel, { color: colors.textSecondary }]}>Later</Text>
                  <Text style={[styles.previewText, { color: colors.text }]} numberOfLines={3}>
                    {stackedPreviewCards[1].question}
                  </Text>
                </View>
              ) : null}

              {stackedPreviewCards[0] ? (
                <View style={[styles.deckCard, styles.previewCardOne, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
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
                <Pressable onPress={handleFlipCard} style={styles.flipPressable}>
                  <View style={styles.cardPerspective}>
                    <Animated.View
                      style={[
                        styles.cardFace,
                        {
                          backgroundColor: getCardColor(currentCard, false),
                          borderColor: colors.cardBorder,
                          transform: [{ rotateY: frontRotateY }],
                        },
                      ]}
                    >
                      <Text style={[styles.faceLabel, { color: getCardLabelColor(currentCard, false) }]}>Question</Text>
                      <Text style={[styles.faceText, { color: getCardTextColor(currentCard, false) }]} numberOfLines={9}>
                        {currentCard.question}
                      </Text>
                    </Animated.View>

                    <Animated.View
                      style={[
                        styles.cardFace,
                        {
                          backgroundColor: getCardColor(currentCard, true),
                          borderColor: colors.cardBorder,
                          transform: [{ rotateY: backRotateY }],
                        },
                      ]}
                    >
                      <Text style={[styles.faceLabel, { color: getCardLabelColor(currentCard, true) }]}>Answer</Text>
                      <Text style={[styles.faceText, { color: getCardTextColor(currentCard, true) }]} numberOfLines={9}>
                        {currentCard.answer}
                      </Text>
                    </Animated.View>
                  </View>
                </Pressable>
              </Animated.View>
            </View>
          ) : (
            <View style={[styles.emptyState, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>All Caught Up!</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                No more cards due for review in this block.
              </Text>
            </View>
          )}

          {currentCard && (
            <View style={styles.reviewButtonsRow}>
              <Pressable
                onPress={() => handleReview(Rating.Easy)}
                style={[styles.reviewButton, { backgroundColor: colors.green, borderColor: colors.cardBorder }]}
              >
                <Text style={[styles.reviewButtonText, { color: colors.text }]}>Easy</Text>
                {intervals && <Text style={[styles.intervalText, { color: colors.textSecondary }]}>{intervals[Rating.Easy]}</Text>}
              </Pressable>

              <Pressable
                onPress={() => handleReview(Rating.Good)}
                style={[styles.reviewButton, { backgroundColor: colors.blue, borderColor: colors.cardBorder }]}
              >
                <Text style={[styles.reviewButtonText, { color: colors.text }]}>Good</Text>
                {intervals && <Text style={[styles.intervalText, { color: colors.textSecondary }]}>{intervals[Rating.Good]}</Text>}
              </Pressable>

              <Pressable
                onPress={() => handleReview(Rating.Hard)}
                style={[styles.reviewButton, { backgroundColor: colors.beige, borderColor: colors.cardBorder }]}
              >
                <Text style={[styles.reviewButtonText, { color: colors.text }]}>Hard</Text>
                {intervals && <Text style={[styles.intervalText, { color: colors.textSecondary }]}>{intervals[Rating.Hard]}</Text>}
              </Pressable>

              <Pressable
                onPress={() => handleReview(Rating.Again)}
                style={[styles.reviewButton, { backgroundColor: colors.drawerBg, borderColor: colors.drawerBg }]}
              >
                <Text style={[styles.reviewButtonText, { color: colors.white }]}>Difficult</Text>
                {intervals && <Text style={[styles.intervalText, { color: 'rgba(255,255,255,0.6)' }]}>{intervals[Rating.Again]}</Text>}
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>

      <Modal visible={isCreateCardOpen} transparent animationType="fade">
        <View style={[styles.modalOverlay, { backgroundColor: colors.modalOverlay }]}>
          <View style={[styles.modalCard, { backgroundColor: colors.bone, borderColor: colors.cardBorder }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Create New Card</Text>
            <TextInput
              value={newQuestion}
              onChangeText={setNewQuestion}
              placeholder="Question"
              placeholderTextColor={colors.placeholder}
              style={[styles.modalInput, { color: colors.text, borderColor: colors.inputBorder, backgroundColor: colors.inputBg }]}
              maxLength={140}
              autoFocus
            />
            <TextInput
              value={newAnswer}
              onChangeText={setNewAnswer}
              placeholder="Answer"
              placeholderTextColor={colors.placeholder}
              style={[styles.modalInput, styles.answerInput, { color: colors.text, borderColor: colors.inputBorder, backgroundColor: colors.inputBg }]}
              maxLength={280}
              multiline
              textAlignVertical="top"
            />
            <View style={styles.modalButtons}>
              <Pressable onPress={() => setIsCreateCardOpen(false)} style={styles.modalButton}>
                <Text style={[styles.modalButtonText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleCreateCard} style={[styles.modalButton, styles.modalButtonPrimary, { backgroundColor: colors.dark }]}>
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
  container: { flex: 1 },
  scrollView: { flex: 1 },
  loaderState: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerSection: { paddingHorizontal: 24, paddingBottom: 18 },
  tagContainer: { borderWidth: 1, alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 50, marginBottom: 14 },
  tagText: { fontSize: 12, fontFamily: 'Lato_400Regular', textTransform: 'uppercase', letterSpacing: 1.5 },
  heroTitle: { fontSize: 34, fontFamily: 'PlayfairDisplay_400Regular', lineHeight: 38 },
  heroTitleItalic: { fontFamily: 'PlayfairDisplay_400Regular_Italic', fontSize: 34 },
  heroSubtitle: { fontSize: 15, fontFamily: 'Lato_400Regular', opacity: 0.72, marginTop: 10, lineHeight: 22 },
  sectionContainer: { paddingHorizontal: 24, paddingTop: 6 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10, gap: 8 },
  sectionTitle: { fontSize: 24, fontFamily: 'PlayfairDisplay_400Regular' },
  sectionSubtitle: { marginTop: 2, fontSize: 12, fontFamily: 'Lato_400Regular' },
  progressHint: { fontSize: 13, fontFamily: 'Lato_400Regular', marginBottom: 10 },
  inlineButton: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  inlineButtonText: { fontSize: 12, fontFamily: 'Lato_400Regular', textTransform: 'uppercase', letterSpacing: 0.6 },
  deckOuterContainer: { width: '100%', minHeight: 480, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  deckCard: { width: '92%', height: 370, borderRadius: 24, overflow: 'hidden' },
  activeDeckCard: { position: 'absolute', top: 44 },
  previewCardOne: { position: 'absolute', top: 74, padding: 16, justifyContent: 'flex-end', transform: [{ scale: 0.97 }], opacity: 0.95 },
  previewCardTwo: { position: 'absolute', top: 98, padding: 16, justifyContent: 'flex-end', transform: [{ scale: 0.94 }], opacity: 0.85 },
  previewLabel: { fontSize: 11, fontFamily: 'Lato_400Regular', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 },
  previewText: { fontSize: 14, lineHeight: 20, fontFamily: 'Lato_400Regular' },
  flipPressable: { flex: 1 },
  cardPerspective: { flex: 1, transform: [{ perspective: 1000 }] },
  cardFace: { ...StyleSheet.absoluteFill, borderRadius: 24, borderWidth: 1, padding: 24, justifyContent: 'center', alignItems: 'center', backfaceVisibility: 'hidden' },
  faceLabel: { fontSize: 11, fontFamily: 'Lato_400Regular', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8, position: 'absolute', top: 24 },
  faceText: { textAlign: 'center', fontSize: 20, lineHeight: 30, fontFamily: 'Lato_400Regular', paddingHorizontal: 6 },
  deleteCardBtn: { position: 'absolute', top: 16, right: 16, padding: 8, zIndex: 10 },
  reviewButtonsRow: { marginTop: 8, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  reviewButton: { flex: 1, borderWidth: 1, borderRadius: 16, paddingVertical: 8, alignItems: 'center', justifyContent: 'center' },
  reviewButtonText: { fontSize: 12, fontFamily: 'Lato_400Regular', textTransform: 'uppercase', letterSpacing: 0.6 },
  intervalText: { fontSize: 10, fontFamily: 'Lato_400Regular', marginTop: 2 },
  emptyState: { borderWidth: 1, borderRadius: 14, padding: 18, marginTop: 4 },
  emptyTitle: { fontSize: 20, fontFamily: 'PlayfairDisplay_400Regular' },
  emptySubtitle: { marginTop: 6, fontSize: 14, lineHeight: 20, fontFamily: 'Lato_400Regular' },
  modalOverlay: { flex: 1, justifyContent: 'center', padding: 20 },
  modalCard: { borderWidth: 1, borderRadius: 16, padding: 16 },
  modalTitle: { fontSize: 22, fontFamily: 'PlayfairDisplay_400Regular', marginBottom: 12 },
  modalInput: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, fontFamily: 'Lato_400Regular', marginBottom: 10 },
  answerInput: { minHeight: 86 },
  modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 4, gap: 10 },
  modalButton: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 },
  modalButtonPrimary: { borderWidth: 0 },
  modalButtonText: { fontSize: 14, fontFamily: 'Lato_400Regular' },
});
