import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export type ImageFormat = 'png' | 'jpeg';

const FILE_TYPES: Record<ImageFormat, { mimeType: string; UTI: string }> = {
  png: { mimeType: 'image/png', UTI: 'public.png' },
  jpeg: { mimeType: 'image/jpeg', UTI: 'public.jpeg' },
};

/** Gives the image a readable name (e.g. `ATP.png`) instead of the random one from expo-gl. */
async function renameImage(uri: string, fileName: string): Promise<string> {
  try {
    const target = new File(Paths.cache, fileName);
    await new File(uri).move(target, { overwrite: true });
    return target.uri;
  } catch (error) {
    // Only the name is lost: the original file can still be shared.
    if (__DEV__) console.warn(`[share] rename failed: ${String(error)}`);
    return uri;
  }
}

/** Opens the system share sheet for an image file. */
export async function shareImage(
  uri: string,
  options: { name: string; format: ImageFormat; dialogTitle: string },
): Promise<void> {
  const { name, format, dialogTitle } = options;
  const fileUri = await renameImage(uri, `${name}.${format}`);
  await Sharing.shareAsync(fileUri, { ...FILE_TYPES[format], dialogTitle });
}
