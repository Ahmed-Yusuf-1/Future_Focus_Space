import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import LottieView from 'lottie-react-native';
import { organicTheme } from '../app/(tabs)/main';
import { useTheme } from './ThemeContext';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Scale factors based on screen width (base design: 390px wide, e.g. iPhone 14)
const widthScale = SCREEN_WIDTH / 390;
const heightScale = SCREEN_HEIGHT / 844;
const scale = Math.min(widthScale, heightScale);

interface FocusSpaceLogoProps {
  /** Animation size as a fraction of screen width (0-1). Default 0.85 = 85% of screen width */
  animationScale?: number;
  /** Font size as a fraction of screen width (0-1). Default 0.12 = 12% of screen width */
  fontScale?: number;
  startFrame?: number;
  endFrame?: number;
  speed?: number;
}

/**
 * Focus Space Logo Component
 * Sizes are responsive - based on screen dimensions.
 * animationScale/fontScale are fractions of screen width.
 */
export const FocusSpaceLogo: React.FC<FocusSpaceLogoProps> = ({ 
  animationScale = 0.85,
  fontScale = 0.12,
  startFrame = 40,
  endFrame = 90,
  speed = .35,
}) => {
  const animationRef = useRef<LottieView>(null);
  const { colors } = useTheme();
  const animationSize = SCREEN_WIDTH * animationScale;
  const fontSize = SCREEN_WIDTH * fontScale;
  const marginBottom = SCREEN_HEIGHT * 0.06;

  useEffect(() => {
    if (animationRef.current) {
      animationRef.current.play(startFrame, endFrame);
    }
  }, [startFrame, endFrame]);

  const handleAnimationFinish = () => {
    if (animationRef.current) {
      animationRef.current.play(startFrame, endFrame);
    }
  };

  return (
    <View style={[styles.container, { marginBottom }]} pointerEvents="box-none">
      {/* Beat animation - positioned absolutely, pointerEvents none so it doesn't block touches */}
      <View 
        style={[styles.animationWrapper, { width: animationSize, height: animationSize }]}
        pointerEvents="none"
      >
        <LottieView
          ref={animationRef}
          source={require('../assets/animations/Splash animations/beat.json')}
          loop={false}
          speed={speed}
          onAnimationFinish={handleAnimationFinish}
          style={styles.animation}
        />
      </View>
      
      {/* Text in center - this determines the actual layout height */}
      <View style={styles.textContainer}>
        <Text style={[styles.focusText, { fontSize, color: colors.charcoal }]}>Focus</Text>
        <Text style={[styles.spaceText, { fontSize: fontSize * 0.95, marginTop: fontSize * -0.1, color: colors.charcoal }]}>    Space</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 0,
  },
  animationWrapper: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: -1,
  },
  animation: {
    width: '100%',
    height: '100%',
    opacity: .2
  },
  textContainer: {
    alignItems: 'flex-start',
    justifyContent: 'center',
    zIndex: 1,
  },
  focusText: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    color: organicTheme.charcoal,
  },
  spaceText: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    color: organicTheme.charcoal,
    marginTop: -10,
  },
});

export default FocusSpaceLogo;
