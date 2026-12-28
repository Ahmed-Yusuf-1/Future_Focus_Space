import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import LottieView from 'lottie-react-native';
import { useStillness } from '../ui/useStillness';
import { isLongBreak, minutesOf, type Timer } from './clock';
import { useSecondsLeft } from './timer';

const FOCUS = [
  require('../../assets/animations/Business team.json'),
  require('../../assets/animations/Education.json'),
  require('../../assets/animations/Coworkers make break.json'),
  require('../../assets/animations/Learning.json'),
  require('../../assets/animations/STudy3.json'),
  require('../../assets/animations/Study.json'),
  require('../../assets/animations/Teaching study Two girls with books and a skateboard..json'),
];
const BREAK = [
  require('../../assets/animations/break animations/break.json'),
  require('../../assets/animations/break animations/Home.json'),
  require('../../assets/animations/break animations/relax (1).json'),
  require('../../assets/animations/break animations/Relax (2).json'),
  require('../../assets/animations/break animations/Relax.json'),
  require('../../assets/animations/break animations/walk.json'),
];
const TREE = require('../../assets/animations/Tree.json');

/** A picture for the phase: another one each time, and a tree that grows. */
export function Illustration({ timer }: { timer: Timer }) {
  return (
    <View
      style={styles.box}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {isLongBreak(timer) ? (
        <Tree timer={timer} />
      ) : (
        <Scene
          key={`${timer.phase}-${timer.points}`}
          scenes={timer.phase === 'focus' ? FOCUS : BREAK}
          isPaused={timer.endsAt === null}
        />
      )}
    </View>
  );
}

function Scene({ scenes, isPaused }: { scenes: number[]; isPaused: boolean }) {
  const isStill = useStillness();
  const [scene] = useState(
    () => scenes[Math.floor(Math.random() * scenes.length)],
  );
  return isStill ? (
    <LottieView source={scene} progress={0.5} style={styles.picture} />
  ) : (
    <LottieView
      source={scene}
      autoPlay
      loop
      speed={isPaused ? 0 : 1}
      style={styles.picture}
    />
  );
}

/** Fully grown when the long break is over. */
function Tree({ timer }: { timer: Timer }) {
  const seconds = useSecondsLeft();
  const grown = 1 - Math.min(1, seconds / (minutesOf(timer) * 60));
  return <LottieView source={TREE} progress={grown} style={styles.picture} />;
}

const styles = StyleSheet.create({
  box: { alignItems: 'center' },
  picture: { width: '100%', maxWidth: 360, aspectRatio: 1 },
});
