import { useCallback, useState } from 'react';
import { DEFAULT_VIDEO_SETTINGS, type VideoSettings } from '../../domain/video';

export type SetVideoSetting = <K extends keyof VideoSettings>(key: K, value: VideoSettings[K]) => void;

/** The generator's options, starting from the defaults. */
export function useVideoSettings() {
  const [settings, setSettings] = useState<VideoSettings>(DEFAULT_VIDEO_SETTINGS);
  const set = useCallback<SetVideoSetting>((key, value) => setSettings(prev => ({ ...prev, [key]: value })), []);
  return { settings, set };
}
