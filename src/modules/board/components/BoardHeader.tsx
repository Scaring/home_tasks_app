/**
 * Top navigation header for the QuestBoard SPA.
 * Provides brand identity, active family name, "New Family" trigger,
 * EN/UA language toggle, and Child / Parent board route links.
 */

import { Link } from 'react-router-dom';
import { LogOut, Shield } from 'lucide-react';
import type { DashboardData, FamilySummary, MemberRole } from '../../../../shared/types';
import { useI18n } from '../../../i18n';

interface BoardHeaderProps {
  familyId: string;
  parentId?: string;
  role: MemberRole;
  families: FamilySummary[];
  dashboard: DashboardData | null;
  onOpenNewFamily: () => void;
  onLogout?: () => void;
}

export function BoardHeader({
  familyId,
  parentId,
  role,
  families,
  dashboard,
  onLogout,
}: BoardHeaderProps) {
  const { lang, setLang, t } = useI18n();

  return (
    <header className="topbar">
      {/*Family has access to the board by family_id, board content is scoped accordingly.*/}
      <div className="brand">
        <div className="brand-logo">🏆</div>
        <div>
          <h1>QuestBoard</h1>
          <div className="brand-sub">{t('appSubtitle')}</div>
        </div>
        <div className="brand-family">
          {families.find((family) => family._id === familyId)?.name}
        </div>
      </div>

      <div className="topbar-controls">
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

        {onLogout && (
          <button
            type="button"
            className="role-btn"
            onClick={onLogout}
            title="Sign out"
          >
            <LogOut size={14} /> Sign out
          </button>
        )}
      </div>
    </header>
  );
}
