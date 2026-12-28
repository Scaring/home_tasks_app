/**
 * Top navigation header for the QuestBoard SPA.
 * Provides brand identity, active family name, settings access,
 * and Child / Parent board route links.
 */

import { Link } from 'react-router-dom';
import type { DashboardData, FamilySummary, MemberRole } from '../../../../shared/types';
import { useI18n } from '../../../i18n';
import { Emoji, Icon } from '../../../icons/Icon';

interface BoardHeaderProps {
  familyId: string;
  parentId?: string;
  role: MemberRole;
  families: FamilySummary[];
  dashboard: DashboardData | null;
  /** Role of the signed-in member; a child only gets links to their own board. */
  sessionRole?: MemberRole;
  activeChildId: string;
  onSelectChild: (childId: string) => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}

export function BoardHeader({
  familyId,
  parentId,
  role,
  families,
  dashboard,
  sessionRole,
  activeChildId,
  onSelectChild,
  onOpenSettings,
  onLogout,
}: BoardHeaderProps) {
  const { t } = useI18n();

  return (
    <header className="topbar">
      {/*Family has access to the board by family_id, board content is scoped accordingly.*/}
      <div className="brand">
        <div className="brand-logo">
          <Icon name="brand.logo" size={26} />
        </div>
        <div>
          <h1>QuestBoard</h1>
          <div className="brand-sub">{t('appSubtitle')}</div>
        </div>
        <div className="brand-family">
          {families.find((family) => family._id === familyId)?.name}
        </div>
      </div>

      <div className="topbar-controls">
        {role === 'parent' && dashboard && (
          <div className="child-selector" aria-label={t('selectChild')}>
            {dashboard.children.map((child) => (
              <button
                key={child._id}
                type="button"
                className={`child-chip ${activeChildId === child._id ? 'active' : ''}`}
                onClick={() => onSelectChild(child._id)}
              >
                <Emoji char={child.avatar} /> {child.name}
              </button>
            ))}
          </div>
        )}

        {/* Child / Parent board navigation links */}
        {sessionRole === 'parent' && (
          <div className="role-switcher">
            {dashboard?.children.map((child) => (
              <Link
                key={child._id}
                className={`role-btn ${role === 'child' && activeChildId === child._id ? 'active' : ''}`}
                to={`/${familyId}/child-board/${child._id}`}
              >
                <Emoji char={child.avatar} /> {child.name}
              </Link>
            ))}
            {dashboard?.family.parents.map((parent) => (
              <Link
                key={parent._id}
                className={`role-btn ${parentId === parent._id ? 'active' : ''}`}
                to={`/${familyId}/parent-board/${parent._id}`}
                title={parent.name}
              >
                <Icon name="nav.parent" /> {parent.name}
              </Link>
            ))}
          </div>
        )}
        <button
          type="button"
          className="settings-button"
          onClick={onOpenSettings}
          aria-label={t('settings')}
          title={t('settings')}
        >
          <Icon name="nav.settings" size={22} />
        </button>
        <button
          type="button"
          className="settings-button"
          onClick={onLogout}
          aria-label={t('signOut')}
          title={t('signOut')}
        >
          <Icon name="nav.sign-out" size={22} />
        </button>
      </div>
    </header>
  );
}
