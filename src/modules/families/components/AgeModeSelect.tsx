import { AGE_MODES, type AgeMode } from '../../../../shared/types';
import { useI18n } from '../../../i18n';
import { AGE_MODE_LABEL_KEYS } from '../../../theme/labels';

export function AgeModeSelect({
  id,
  value,
  onChange,
}: {
  id?: string;
  value: AgeMode;
  onChange: (ageMode: AgeMode) => void;
}) {
  const { t } = useI18n();
  return (
    <select
      id={id}
      aria-label={t('ageMode')}
      value={value}
      onChange={(event) => onChange(event.target.value as AgeMode)}
    >
      {AGE_MODES.map((ageMode) => (
        <option key={ageMode} value={ageMode}>
          {t(AGE_MODE_LABEL_KEYS[ageMode])}
        </option>
      ))}
    </select>
  );
}
