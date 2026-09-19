import * as React from 'react';
import renderer from 'react-test-renderer';
import { StyleSheet } from 'react-native';

import { MonoText } from '../StyledText';

it('renders its children in the monospace font', async () => {
  let tree;
  await renderer.act(async () => {
    tree = renderer.create(<MonoText>Snapshot test!</MonoText>);
  });

  try {
    const text = tree.toJSON();
    expect(text.children).toEqual(['Snapshot test!']);
    expect(StyleSheet.flatten(text.props.style).fontFamily).toBe('SpaceMono');
  } finally {
    await renderer.act(async () => tree.unmount());
  }
});
