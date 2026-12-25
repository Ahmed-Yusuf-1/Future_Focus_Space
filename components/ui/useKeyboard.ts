import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/** Whether the on-screen keyboard is open. */
export function useKeyboard(): boolean {
  const [isOpen, setIsOpen] = useState(() => Keyboard.isVisible());

  useEffect(() => {
    // Only iOS says in advance that the keyboard is coming.
    const early = Platform.OS === 'ios';
    const shown = Keyboard.addListener(
      early ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setIsOpen(true),
    );
    const hidden = Keyboard.addListener(
      early ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setIsOpen(false),
    );
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  return isOpen;
}
