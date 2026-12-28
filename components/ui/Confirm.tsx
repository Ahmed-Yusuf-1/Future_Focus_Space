import { StyleSheet, Text } from 'react-native';
import { useTheme } from '../ThemeContext';
import { Button } from './Button';
import { Dialog } from './Dialog';

/** Asks before something that cannot be taken back. */
export function Confirm({
  isOpen,
  title,
  text,
  yes,
  no,
  onYes,
  onClose,
}: {
  isOpen: boolean;
  title: string;
  text: string;
  yes: string;
  no: string;
  onYes: () => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      actions={
        <>
          <Button title={no} onPress={onClose} />
          <Button
            kind="plain"
            title={yes}
            onPress={() => {
              onClose();
              onYes();
            }}
          />
        </>
      }
    >
      <Text style={[styles.text, { color: colors.text }]}>{text}</Text>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: 'Lato_400Regular', fontSize: 16, lineHeight: 23 },
});
