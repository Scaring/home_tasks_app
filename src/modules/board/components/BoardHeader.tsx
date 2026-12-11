/**
 * Top navigation header for the QuestBoard SPA.
 * Provides brand identity, family group selector, "New Family" trigger,
 * EN/UA language toggle, and Child / Parent board route links.
 */

import { Link } from 'react-router-dom';
import { Shield, Users } from 'lucide-react';
import type { DashboardData, FamilySummary, MemberRole } from '../../../../shared/types';
import { useI18n } from '../../../i18n';

interface BoardHeaderProps {
  familyId: string;
  parentId?: string;
  role: MemberRole;
  families: FamilySummary[];
  dashboard: DashboardData | null;
  onSelectFamily: (nextFamilyId: string) => void;
  onOpenNewFamily: () => void;
}

export function BoardHeader({
  familyId,
  parentId,
  role,
  families,
  dashboard,
  onSelectFamily,
  onOpenNewFamily,
}: BoardHeaderProps) {
  const { lang, setLang, t } = useI18n();

  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-logo">🏆</div>
        <div>
          <h1>QuestBoard</h1>
          <div className="brand-sub">{t('appSubtitle')}</div>
        </div>
      </div>

      <div className="topbar-controls">
        {/* Family group switcher */}
        <select
          className="family-select"
          value={familyId}
          onChange={(e) => onSelectFamily(e.target.value)}
        >
          {families.map((f) => (
            <option key={f._id} value={f._id}>
              👨‍👩‍👧 {f.name}
            </option>
          ))}
        </select>

        <button className="btn btn-topbar" onClick={onOpenNewFamily}>
          <Users size={15} /> {t('newFamily')}
        </button>

        {/* EN / UA language toggle */}
        <div className="role-switcher" aria-label="Language switcher">
          <button
            className={`role-btn ${lang === 'en' ? 'active' : ''}`}
            onClick={() => setLang('en')}
          >
            EN
          </button>
          <button
            className={`role-btn ${lang === 'uk' ? 'active' : ''}`}
            onClick={() => setLang('uk')}
          >
            UA
          </button>
        </div>

        {/* Child / Parent board navigation links */}
        <div className="role-switcher">
          <Link
            className={`role-btn ${role === 'child' ? 'active' : ''}`}
            to={`/${familyId}/child-board`}
          >
            {dashboard?.family.child.avatar || '🦊'} {t('child')}
          </Link>
          {dashboard?.family.parents.map((parent) => (
            <Link
              key={parent._id}
              className={`role-btn ${parentId === parent._id ? 'active' : ''}`}
              to={`/${familyId}/parent-board/${parent._id}`}
              title={parent.name}
            >
              <Shield size={14} /> {parent.name}
            </Link>
          ))}
        </div>
      </div>
    </header>
  );
}
