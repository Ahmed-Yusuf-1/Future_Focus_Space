import { useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Explain } from '@/components/recall/Explain';
import { Quiz } from '@/components/recall/Quiz';
import { Result } from '@/components/recall/Result';
import { isOver } from '@/components/recall/session';
import { Start } from '@/components/recall/Start';
import { useRecall } from '@/components/recall/useRecall';
import { useTheme } from '@/components/ThemeContext';
import { Button } from '@/components/ui/Button';
import { Confirm } from '@/components/ui/Confirm';
import { Page } from '@/components/ui/Page';

/** Studying a topic by remembering it. */
export default function ActiveRecall() {
  const { colors } = useTheme();
  const { topic } = useLocalSearchParams<{ topic?: string }>();
  const { recall, isKnown, create, step, setScores, keepMissed, end } =
    useRecall();
  const [isExplaining, setIsExplaining] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  if (!recall)
    return (
      <Page
        tag="Study Method"
        title="Active"
        accent="recall."
        about="Test yourself, remember better."
      >
        {isKnown ? (
          <Start topic={topic} onStart={create} />
        ) : (
          <ActivityIndicator size="large" color={colors.text} />
        )}
      </Page>
    );

  return (
    <Page tag="Active Recall" title={recall.topic} roomBelowField={96}>
      {!isOver(recall) ? (
        <>
          <Quiz recall={recall} onStep={step} />
          <Button
            kind="link"
            title="Study something else"
            onPress={() => setIsLeaving(true)}
          />
          <Confirm
            isOpen={isLeaving}
            title="Stop here?"
            text="Your answers for this topic are thrown away. If you only leave the page, you can go on later."
            yes="Stop"
            no="Keep going"
            onYes={end}
            onClose={() => setIsLeaving(false)}
          />
        </>
      ) : isExplaining ? (
        <Explain
          recall={recall}
          onScores={(scores) => {
            setScores(scores);
            setIsExplaining(false);
          }}
          onClose={() => setIsExplaining(false)}
        />
      ) : (
        <Result
          recall={recall}
          onStep={step}
          onKeep={() => void keepMissed()}
          onExplain={() => setIsExplaining(true)}
          onEnd={end}
        />
      )}
    </Page>
  );
}
