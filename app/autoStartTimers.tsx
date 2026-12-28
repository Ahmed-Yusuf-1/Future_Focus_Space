import { MaterialIcons } from '@expo/vector-icons';
import { tellNotSaved } from '@/components/data/problem';
import {
  changeSetting,
  useSettings,
  type Settings,
} from '@/components/settings';
import { useTheme } from '@/components/ThemeContext';
import { Page, Section } from '@/components/ui/Page';
import { Choices, Row, SwitchRow } from '@/components/ui/Row';

/** How the timer behaves. These settings belong to the phone. */
export default function PomodoroSettings() {
  const { colors } = useTheme();
  const { startFocus, startBreak, focusMinutes } = useSettings();
  const icon = { size: 20, color: colors.text };

  const change = <Name extends keyof Settings>(
    name: Name,
    value: Settings[Name],
  ) => {
    changeSetting(name, value).catch((error) =>
      tellNotSaved('This setting', error),
    );
  };

  return (
    <Page
      tag="Preferences"
      title="Pomodoro"
      accent="Settings"
      about="Choose how long a session is and what starts by itself at 00:00."
    >
      <Section title="Length">
        <Row
          icon={<MaterialIcons name="timer" {...icon} />}
          title="Session length"
          about="What a new session starts with"
        >
          <Choices
            label="Session length"
            options={[
              { value: 25, title: '25 min' },
              { value: 50, title: '50 min' },
            ]}
            value={focusMinutes}
            onChange={(minutes) => change('focusMinutes', minutes)}
          />
        </Row>
      </Section>
      <Section title="Start by itself">
        <SwitchRow
          icon={<MaterialIcons name="free-breakfast" {...icon} />}
          title="Breaks"
          about="The break starts when a session ends"
          isOn={startBreak}
          onChange={(isOn) => change('startBreak', isOn)}
        />
        <SwitchRow
          icon={<MaterialIcons name="play-circle-outline" {...icon} />}
          title="Sessions"
          about="The next session starts when a break ends"
          isOn={startFocus}
          onChange={(isOn) => change('startFocus', isOn)}
        />
      </Section>
    </Page>
  );
}
