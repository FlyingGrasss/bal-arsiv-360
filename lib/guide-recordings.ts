import { readdirSync } from 'node:fs';
import path from 'node:path';

import { GUIDE_LANGUAGES } from '@/content/guided-tour';

/**
 * Server only: lists the narration files that exist, as `tr/giris` keys mapped
 * to their public URL. The page is prerendered, so a new recording appears
 * after the next build, and the client never probes for missing files.
 */
export function listGuideRecordings(): Record<string, string> {
  const root = path.join(process.cwd(), 'public', 'audio', 'guide');
  const recordings: Record<string, string> = {};

  for (const language of GUIDE_LANGUAGES) {
    let files: string[];
    try {
      files = readdirSync(path.join(root, language));
    } catch {
      continue;
    }

    for (const file of files) {
      const match = /^([a-z0-9-]+)\.(mp3|m4a|ogg|wav)$/i.exec(file);
      if (match) {
        recordings[`${language}/${match[1]}`] = `/audio/guide/${language}/${file}`;
      }
    }
  }

  return recordings;
}
