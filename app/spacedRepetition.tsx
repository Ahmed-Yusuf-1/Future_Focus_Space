import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router/react-navigation';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../components/ThemeContext';
import { useNavigationGuard } from '../components/useNavigationGuard';
import { CouldNotRead } from '../components/data/CouldNotRead';
import { addDeck, deleteDeck, readDecks, type Deck } from '../components/data/decks';
import { tellNotSaved } from '../components/data/problem';
import { Ionicons } from '@expo/vector-icons';


export default function SpacedRepetitionPage() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const runGuardedNavigation = useNavigationGuard();
  const { colors } = useTheme();

  const [blocks, setBlocks] = useState<Deck[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [isCreateBlockOpen, setIsCreateBlockOpen] = useState(false);
  const [newBlockName, setNewBlockName] = useState('');

  const loadBlocks = useCallback(async () => {
    try {
      setBlocks(await readDecks());
      setStatus('ready');
    } catch (error) {
      console.warn('Could not read the blocks', error);
      setStatus('failed');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadBlocks();
    }, [loadBlocks]),
  );

  const openCreateBlock = () => {
    setNewBlockName('');
    setIsCreateBlockOpen(true);
  };

  const handleCreateBlock = async () => {
    if (!newBlockName.trim()) return;

    try {
      setBlocks(await addDeck(newBlockName));
      setIsCreateBlockOpen(false);
    } catch (error) {
      // The dialog stays open, so that the name is not lost.
      tellNotSaved('The block', error);
    }
  };

  const handleDeleteBlock = async (blockId: string) => {
    Alert.alert(
      'Delete Block',
      'Are you sure you want to delete this block? This will permanently remove all cards inside it.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setBlocks(await deleteDeck(blockId));
            } catch (error) {
              tellNotSaved('The change', error);
            }
          },
        },
      ],
    );
  };

  const openBlock = (blockId: string) => {
    runGuardedNavigation(() =>
      router.push({ pathname: '/spacedRepetitionBlock', params: { blockId } }),
    );
  };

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
          <Text style={[styles.heroTitle, { color: colors.text }]}>Spaced<Text style={styles.heroTitleItalic}> repetition.</Text></Text>
          <Text style={[styles.heroSubtitle, { color: colors.text }]}>
            Create blocks here, then open a block to create and review flashcards.
          </Text>
        </View>

        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Blocks</Text>

          {status === 'failed' ? (
            <CouldNotRead what="Your blocks" onRetry={() => void loadBlocks()} />
          ) : status === 'loading' ? (
            <View style={styles.loaderState}>
              <ActivityIndicator size="large" color={colors.text} />
            </View>
          ) : (
            <>
              <View style={styles.blockGrid}>
                {blocks.map((block) => (
                  <View key={block.id} style={styles.blockTileContainer}>
                    <Pressable
                      onPress={() => openBlock(block.id)}
                      style={[
                        styles.blockTile,
                        {
                          backgroundColor: colors.card,
                          borderColor: colors.cardBorder,
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Open block ${block.name}`}
                      testID={`block-${block.id}`}
                    >
                      <Text style={[styles.blockTitle, { color: colors.text }]} numberOfLines={2}>
                        {block.name}
                      </Text>
                      <Text style={[styles.blockMeta, { color: colors.textSecondary }]}>
                        {block.cardCount} {block.cardCount === 1 ? 'card' : 'cards'}
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => handleDeleteBlock(block.id)}
                      style={styles.deleteBlockBtn}
                    >
                      <Ionicons name="trash-outline" size={16} color={colors.textSecondary} />
                    </Pressable>
                  </View>
                ))}

                <Pressable
                  onPress={openCreateBlock}
                  style={[
                    styles.blockTile,
                    styles.addTile,
                    { borderColor: colors.cardBorder, backgroundColor: colors.iconContainerBg },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Create a new block"
                  testID="add-block-button"
                >
                  <Text style={[styles.addTilePlus, { color: colors.text }]}>+</Text>
                  <Text style={[styles.addTileText, { color: colors.text }]}>Create Block</Text>
                </Pressable>
              </View>

              {blocks.length === 0 ? (
                <View style={[styles.emptyState, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>No Blocks Yet</Text>
                  <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>Create a block from the grid to begin your spaced repetition deck.</Text>
                </View>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={isCreateBlockOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsCreateBlockOpen(false)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: colors.modalOverlay }]}>
          <View style={[styles.modalCard, { backgroundColor: colors.bone, borderColor: colors.cardBorder }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Create New Block</Text>
            <TextInput
              value={newBlockName}
              onChangeText={setNewBlockName}
              placeholder="Block name (e.g. Biology)"
              placeholderTextColor={colors.placeholder}
              style={[
                styles.modalInput,
                {
                  color: colors.text,
                  borderColor: colors.inputBorder,
                  backgroundColor: colors.inputBg,
                },
              ]}
              maxLength={45}
              autoFocus
            />

            <View style={styles.modalButtons}>
              <Pressable
                onPress={() => setIsCreateBlockOpen(false)}
                style={[styles.modalButton, { borderColor: colors.cardBorder, backgroundColor: colors.card }]}
                accessibilityRole="button"
                accessibilityLabel="Cancel creating block"
              >
                <Text style={[styles.modalButtonText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleCreateBlock}
                disabled={!newBlockName.trim()}
                style={[
                  styles.modalButton,
                  styles.modalButtonPrimary,
                  {
                    backgroundColor: newBlockName.trim() ? colors.dark : colors.progressBg,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Create block"
                testID="confirm-create-block-button"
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
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    marginBottom: 12,
  },
  loaderState: {
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blockGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  blockTileContainer: {
    width: '31.5%',
    aspectRatio: 1,
    marginBottom: 10,
  },
  blockTile: {
    width: '100%',
    height: '100%',
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
    justifyContent: 'space-between',
  },
  deleteBlockBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    padding: 6,
    zIndex: 10,
  },
  blockTitle: {
    fontSize: 15,
    fontFamily: 'PlayfairDisplay_400Regular',
  },
  blockMeta: {
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
  },
  addTile: {
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addTilePlus: {
    fontSize: 28,
    fontFamily: 'PlayfairDisplay_400Regular',
    lineHeight: 30,
  },
  addTileText: {
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  emptyState: {
    marginTop: 6,
    borderWidth: 1,
    borderRadius: 14,
    padding: 18,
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
