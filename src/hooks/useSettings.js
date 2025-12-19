import { useState, useCallback, useEffect } from 'react';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../constants/settings.js';

export const useSettings = () => {
  const [settings, setSettingsState] = useState(loadSettings);
  
  // Save settings to localStorage whenever they change
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);
  
  // Update a single setting
  const updateSetting = useCallback((key, value) => {
    setSettingsState(prev => ({
      ...prev,
      [key]: value
    }));
  }, []);
  
  // Update multiple settings at once
  const updateSettings = useCallback((updates) => {
    setSettingsState(prev => ({
      ...prev,
      ...updates
    }));
  }, []);
  
  // Reset to defaults
  const resetSettings = useCallback(() => {
    setSettingsState(DEFAULT_SETTINGS);
  }, []);
  
  return {
    settings,
    updateSetting,
    updateSettings,
    resetSettings,
    setSettings: setSettingsState
  };
};

export default useSettings;
