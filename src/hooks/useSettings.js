import { useState, useCallback, useEffect } from 'react';

const STORAGE_KEY = 'tfibanisa_settings_v1';

const DEFAULT_SETTINGS = {
  includeDevotional: false,
  letterRushMinutes: 5,
};

function loadStoredSettings() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      includeDevotional: Boolean(parsed.includeDevotional),
      letterRushMinutes: [5, 10, 15].includes(Number(parsed.letterRushMinutes))
        ? Number(parsed.letterRushMinutes)
        : 5,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/**
 * Persistent game settings stored in localStorage.
 */
export function useSettings() {
  const [settings, setSettings] = useState(loadStoredSettings);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }, [settings]);

  const setIncludeDevotional = useCallback((value) => {
    setSettings((prev) => ({ ...prev, includeDevotional: Boolean(value) }));
  }, []);

  const setLetterRushMinutes = useCallback((minutes) => {
    const valid = [5, 10, 15].includes(Number(minutes)) ? Number(minutes) : 5;
    setSettings((prev) => ({ ...prev, letterRushMinutes: valid }));
  }, []);

  return {
    settings,
    includeDevotional: settings.includeDevotional,
    letterRushMinutes: settings.letterRushMinutes,
    setIncludeDevotional,
    setLetterRushMinutes,
  };
}
