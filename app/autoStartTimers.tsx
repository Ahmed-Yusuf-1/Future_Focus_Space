/**
 * autoStartTimers.tsx — Settings screen for Pomodoro auto-start behaviour.
 *
 * Lets the user configure:
 *  - Whether sessions auto-start when a break ends (and vice-versa)
 *  - The default Pomodoro session duration (25 or 50 minutes)
 *
 * Preferences are loaded from and written to AsyncStorage via the
 * autoStartSettings and pomodoroSettings modules.
 */
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, StatusBar, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '@/components/ThemeContext';
import {
  getAutoStartBreakEnabled,
  getAutoStartSessionEnabled,
  setAutoStartBreakEnabled,
  setAutoStartSessionEnabled,
} from '@/components/autoStartSettings';
import {
  getDefaultPomodoroDuration,
  setDefaultPomodoroDuration,
  PomodoroDefaultDuration,
} from '@/components/pomodoroSettings';
import { organicTheme } from '@/components/OrganicCard';
import { useFonts, PlayfairDisplay_400Regular, PlayfairDisplay_400Regular_Italic } from '@expo-google-fonts/playfair-display';
import { Lato_400Regular } from '@expo-google-fonts/lato';

export default function AutoStartTimers() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [autoSessionEnabled, setAutoSessionEnabled] = useState(true);
  const [autoBreakEnabled, setAutoBreakEnabledState] = useState(true);
  const [defaultDuration, setDefaultDuration] = useState<PomodoroDefaultDuration>(25);

  const [fontsLoaded] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_400Regular_Italic,
    Lato_400Regular,
  });

  useEffect(() => {
    const loadSettings = async () => {
      const [sessionEnabled, breakEnabled] = await Promise.all([
        getAutoStartSessionEnabled(),
        getAutoStartBreakEnabled(),
      ]);
      const duration = await getDefaultPomodoroDuration();

      setAutoSessionEnabled(sessionEnabled);
      setAutoBreakEnabledState(breakEnabled);
      setDefaultDuration(duration);
    };

    loadSettings();
  }, []);

  const handleSessionToggle = async (enabled: boolean) => {
    setAutoSessionEnabled(enabled);
    await setAutoStartSessionEnabled(enabled);
  };

  const handleBreakToggle = async (enabled: boolean) => {
    setAutoBreakEnabledState(enabled);
    await setAutoStartBreakEnabled(enabled);
  };

  const handleDefaultDurationSelect = async (duration: PomodoroDefaultDuration) => {
    const normalized = await setDefaultPomodoroDuration(duration);
    setDefaultDuration(normalized);
  };

  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: colors.gradientStart }} />;
  }

  return (
    <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} style={styles.container}>
      <StatusBar barStyle={colors.statusBar} />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <View style={[styles.headerSection, { paddingTop: insets.top + 20 }]}> 
          <Text style={[styles.heroTitle, { color: colors.text }]}>Auto Start</Text>
          <Text style={[styles.heroSubtitle, { color: colors.text }]}>Choose which phase starts automatically at 00:00.</Text>
        </View>

        <View style={styles.sectionContainer}>
          <View style={[styles.settingCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}> 
            <View style={[styles.settingIconContainer, { backgroundColor: colors.iconBadge }]}> 
              <MaterialIcons name="timer" size={20} color={colors.text} />
            </View>
            <View style={styles.settingTextContainer}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>Default Session Length</Text>
              <Text style={[styles.settingDescription, { color: colors.text }]}>Choose the default for new Pomodoro sessions</Text>

              <View style={styles.durationOptionsRow}>
                <TouchableOpacity
                  onPress={() => handleDefaultDurationSelect(25)}
                  style={[
                    styles.durationOptionButton,
                    {
                      backgroundColor: defaultDuration === 25 ? colors.green : colors.iconBadge,
                      borderColor: colors.cardBorder,
                    },
                  ]}
                >
                  <Text style={[styles.durationOptionLabel, { color: colors.text }]}>25 min</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleDefaultDurationSelect(50)}
                  style={[
                    styles.durationOptionButton,
                    {
                      backgroundColor: defaultDuration === 50 ? colors.green : colors.iconBadge,
                      borderColor: colors.cardBorder,
                    },
                  ]}
                >
                  <Text style={[styles.durationOptionLabel, { color: colors.text }]}>50 min</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={[styles.settingCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}> 
            <View style={[styles.settingIconContainer, { backgroundColor: colors.iconBadge }]}> 
              <MaterialIcons name="play-circle-outline" size={20} color={colors.text} />
            </View>
            <View style={styles.settingTextContainer}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>Start Auto Session</Text>
              <Text style={[styles.settingDescription, { color: colors.text }]}>When break ends, automatically start next focus session</Text>
            </View>
            <Switch
              value={autoSessionEnabled}
              onValueChange={handleSessionToggle}
              trackColor={{ false: colors.switchTrackOff, true: colors.green }}
              thumbColor={autoSessionEnabled ? colors.charcoal : '#f4f3f4'}
            />
          </View>

          <View style={[styles.settingCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}> 
            <View style={[styles.settingIconContainer, { backgroundColor: colors.iconBadge }]}> 
              <MaterialIcons name="free-breakfast" size={20} color={colors.text} />
            </View>
            <View style={styles.settingTextContainer}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>Start Auto Break</Text>
              <Text style={[styles.settingDescription, { color: colors.text }]}>When session ends, automatically start break</Text>
            </View>
            <Switch
              value={autoBreakEnabled}
              onValueChange={handleBreakToggle}
              trackColor={{ false: colors.switchTrackOff, true: colors.green }}
              thumbColor={autoBreakEnabled ? colors.charcoal : '#f4f3f4'}
            />
          </View>
        </View>
      </ScrollView>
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
    paddingBottom: 12,
  },
  heroTitle: {
    fontSize: 38,
    fontFamily: 'PlayfairDisplay_400Regular',
    color: organicTheme.dark,
  },
  heroSubtitle: {
    fontSize: 15,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    opacity: 0.7,
    marginTop: 8,
    lineHeight: 22,
  },
  sectionContainer: {
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  settingCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  settingIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  settingTextContainer: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    fontFamily: 'Lato_400Regular',
    fontWeight: '600',
    color: organicTheme.dark,
  },
  settingDescription: {
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    opacity: 0.7,
    marginTop: 2,
    lineHeight: 17,
  },
  durationOptionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  durationOptionButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationOptionLabel: {
    fontSize: 13,
    fontFamily: 'Lato_400Regular',
    fontWeight: '600',
  },
});
