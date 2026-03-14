import React, { useRef, useEffect, memo, useCallback } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import LottieView from 'lottie-react-native';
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
  isActive?: boolean;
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
  isActive = true,
}) => {
  const animationRef = useRef<LottieView>(null);
  const { colors } = useTheme();
  const animationSize = SCREEN_WIDTH * animationScale;
  const fontSize = SCREEN_WIDTH * fontScale;
  const logoFontSize = fontSize * 0.75;
  const logoLineHeight = logoFontSize * 0.95;
  const spaceIndent = logoFontSize * 0.60;
  const marginBottom = SCREEN_HEIGHT * 0.12;

  useEffect(() => {
    if (animationRef.current && isActive) {
      animationRef.current.play(startFrame, endFrame);
      return;
    }
    animationRef.current?.pause();
  }, [startFrame, endFrame, isActive]);

  const handleAnimationFinish = useCallback(() => {
    if (animationRef.current && isActive) {
      animationRef.current.play(startFrame, endFrame);
    }
  }, [startFrame, endFrame, isActive]);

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
          renderMode="AUTOMATIC"
          onAnimationFinish={handleAnimationFinish}
          style={styles.animation}
        />
      </View>
      
      {/* Text in center - this determines the actual layout height */}
      <View style={styles.textContainer}>
        <Text
          allowFontScaling={false}
          maxFontSizeMultiplier={1}
          style={[styles.focusText, { fontSize: logoFontSize, lineHeight: logoLineHeight, color: colors.charcoal }]}
        >
          Focus
        </Text>
        <Text
          allowFontScaling={false}
          maxFontSizeMultiplier={1}
          style={[styles.spaceText, { fontSize: logoFontSize, lineHeight: logoLineHeight, marginLeft: spaceIndent, color: colors.charcoal }]}
        >
          Space
        </Text>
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
  },
  focusText: {
    fontFamily: 'bungee.shade-regular',
    color: '#34495E',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  spaceText: {
    fontFamily: 'bungee.shade-regular',
    color: '#34495E',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
});

export default memo(FocusSpaceLogo);
