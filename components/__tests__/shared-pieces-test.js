import fs from 'fs';
import path from 'path';
import React from 'react';
import { Modal } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import HamburgerMenu from '../HamburgerMenu';
import { OrganicCard } from '../OrganicCard';
import { ThemeProvider } from '../ThemeContext';
import { Choices, FoldRow, LinkRow, SwitchRow } from '../ui/Row';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { Text: require('react-native').Text },
  FadeIn: { duration: () => undefined },
  useReducedMotion: () => false,
}));
const mockRouter = {
  canDismiss: jest.fn(() => false),
  dismissTo: jest.fn(),
  navigate: jest.fn(),
};
let mockSegments = ['(tabs)', 'main'];
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useSegments: () => mockSegments,
}));

const metrics = {
  frame: { x: 0, y: 0, width: 400, height: 800 },
  insets: { top: 24, left: 0, right: 0, bottom: 24 },
};
let tree;
async function show(element) {
  await act(async () => {
    tree = renderer.create(
      <ThemeProvider saved={null}>
        <SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>
      </ThemeProvider>,
    );
  });
}
const tappable = (label) =>
  tree.root.findAll((node) =>
    node.props.accessibilityLabel?.startsWith(label),
  )[0];
const tap = (label) => act(async () => tappable(label).props.onPress());

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockSegments = ['(tabs)', 'main'];
  mockRouter.canDismiss.mockReturnValue(false);
});
afterEach(() => {
  act(() => tree?.unmount());
  jest.useRealTimers();
});

describe('cards', () => {
  test('a card that does nothing is not a button', async () => {
    await show(<OrganicCard title="Deep Work" badge="Soon" color="#ffffff" />);
    const card = tappable('Deep Work. Soon');
    expect(card.props.disabled).toBe(true);
    expect(card.props.accessibilityRole).toBeUndefined();
  });

  test('a card that opens something is one', async () => {
    const open = jest.fn();
    await show(<OrganicCard title="Timer" color="#ffffff" onPress={open} />);
    expect(tappable('Timer').props.accessibilityRole).toBe('button');
    await tap('Timer');
    expect(open).toHaveBeenCalledTimes(1);
  });
});

describe('rows', () => {
  test('a switch says whether it is on and asks for the opposite', async () => {
    const change = jest.fn();
    await show(<SwitchRow title="Sound" isOn onChange={change} />);
    const row = tappable('Sound');
    expect(row.props.accessibilityRole).toBe('switch');
    expect(row.props.accessibilityState).toEqual({ checked: true });
    await tap('Sound');
    expect(change).toHaveBeenCalledWith(false);
  });

  test('of the choices only one is picked', async () => {
    const change = jest.fn();
    await show(
      <Choices
        label="Length"
        value={25}
        onChange={change}
        options={[
          { value: 25, title: '25 min' },
          { value: 50, title: '50 min' },
        ]}
      />,
    );
    expect(tappable('25').props.accessibilityState).toEqual({ checked: true });
    expect(tappable('50').props.accessibilityState).toEqual({ checked: false });
    await tap('50');
    expect(change).toHaveBeenCalledWith(50);
  });

  test('a row that is busy cannot be tapped again', async () => {
    await show(<LinkRow title="Delete" onPress={jest.fn()} isBusy />);
    expect(tappable('Delete').props.disabled).toBe(true);
  });

  test('an unfolded answer is read out as well', async () => {
    await show(<FoldRow title="Why?" more="Because." />);
    expect(tappable('Why?').props.accessibilityLabel).toBe('Why?');
    await tap('Why?');
    expect(tappable('Why?').props.accessibilityLabel).toBe('Why?. Because.');
    expect(tappable('Why?').props.accessibilityState).toEqual({
      expanded: true,
    });
  });
});

describe('the menu', () => {
  const isOpen = () => tree.root.findByType(Modal).props.visible;
  const settle = () => act(async () => jest.advanceTimersByTime(1000));

  test('the back button closes it', async () => {
    await show(<HamburgerMenu />);
    expect(isOpen()).toBe(false);
    await tap('Menu');
    expect(isOpen()).toBe(true);
    await act(async () => tree.root.findByType(Modal).props.onRequestClose());
    await settle();
    expect(isOpen()).toBe(false);
    expect(mockRouter.navigate).not.toHaveBeenCalled();
  });

  test('it marks the page that is open and stays there', async () => {
    await show(<HamburgerMenu />);
    await tap('Menu');
    expect(tappable('Home').props.accessibilityState.selected).toBe(true);
    expect(tappable('Profile').props.accessibilityState.selected).toBe(false);
    await tap('Home');
    await settle();
    expect(isOpen()).toBe(false);
    expect(mockRouter.navigate).not.toHaveBeenCalled();
  });

  test('from a page on top it goes back instead of opening a second one', async () => {
    mockSegments = ['pomodoro'];
    mockRouter.canDismiss.mockReturnValue(true);
    await show(<HamburgerMenu />);
    await tap('Menu');
    await tap('Calendar');
    expect(mockRouter.dismissTo).toHaveBeenCalledWith('/(tabs)/calender');
    expect(mockRouter.navigate).not.toHaveBeenCalled();
  });
});

// Without a role a screen reader does not say that something can be tapped.
test('everything that can be tapped says what it is', () => {
  // These come with the target of their own screen. The list only gets shorter.
  const notYet = {
    'app/(tabs)/calender.tsx': 12,
    'app/(tabs)/profile.tsx': 1,
    'app/activeRecall.tsx': 1,
    'app/editProfile.tsx': 1,
    'app/pomodoro.tsx': 6,
    'app/spacedRepetition.tsx': 1,
    'app/spacedRepetitionBlock.tsx': 8,
  };
  const root = path.resolve(__dirname, '../..');
  const without = {};
  for (const folder of ['app', 'components']) {
    for (const name of fs.readdirSync(path.join(root, folder), {
      recursive: true,
    })) {
      if (!name.endsWith('.tsx')) continue;
      const source = fs.readFileSync(path.join(root, folder, name), 'utf8');
      const count = openingTags(source).filter(
        (tag) => !/accessibilityRole|accessible=\{false\}/.test(tag),
      ).length;
      if (count) without[`${folder}/${name.split(path.sep).join('/')}`] = count;
    }
  }
  expect(without).toEqual(notYet);
});

/** The opening tags of everything that can be tapped. */
function openingTags(source) {
  return [...source.matchAll(/<(Pressable|Touchable\w+)\b/g)].map((match) => {
    let depth = 0;
    let end = match.index;
    for (; end < source.length; end++) {
      if (source[end] === '{') depth++;
      else if (source[end] === '}') depth--;
      else if (source[end] === '>' && depth === 0) break;
    }
    return source.slice(match.index, end);
  });
}
