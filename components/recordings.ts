import { cacheDirectory, deleteAsync } from 'expo-file-system/legacy';

/** Where expo-audio puts them on Android and on iOS. Nothing else is there. */
const FOLDERS = ['Audio', 'ExpoAudio'];

/** Nobody's voice stays behind in a file on the phone. */
export async function deleteRecordings(): Promise<void> {
  await Promise.all(
    FOLDERS.map((folder) =>
      deleteAsync(`${cacheDirectory}${folder}`, { idempotent: true }).catch(
        () => {},
      ),
    ),
  );
}
