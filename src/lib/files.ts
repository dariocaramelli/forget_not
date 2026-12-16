import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { parseBundle, type Bundle } from '@/model/bundle';

function fileName(title: string): string {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'list';
  return `forget-not-${slug}.json`;
}

/** Writes the bundle to a file and opens the share sheet (WhatsApp, email, Drive...). */
export async function shareBundle(bundle: Bundle): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing files is not available on this device.');
  const file = new File(Paths.cache, fileName(bundle.title));
  if (file.exists) file.delete();
  file.create();
  await file.write(JSON.stringify(bundle, null, 1));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: `Share ${bundle.title}` });
}

/** Lets the user pick a shared file and reads it. Returns null if they cancel. */
export async function pickBundle(): Promise<Bundle | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (result.canceled) return null;
  return parseBundle(await new File(result.assets[0].uri).text());
}
