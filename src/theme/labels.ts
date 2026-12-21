import type { AgeMode, ChildTheme } from '../../shared/types';
import type { TranslationKey } from '../i18n';

export const THEME_LABEL_KEYS: Record<ChildTheme, TranslationKey> = {
  playful: 'themePlayful',
  warm: 'themeWarm',
  calm: 'themeCalm',
};

export const THEME_DESCRIPTION_KEYS: Record<ChildTheme, TranslationKey> = {
  playful: 'themePlayfulDesc',
  warm: 'themeWarmDesc',
  calm: 'themeCalmDesc',
};

export const AGE_MODE_LABEL_KEYS: Record<AgeMode, TranslationKey> = {
  little: 'ageLittle',
  junior: 'ageJunior',
  explorer: 'ageExplorer',
};
