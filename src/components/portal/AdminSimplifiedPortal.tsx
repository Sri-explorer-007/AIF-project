import { useState } from 'react';
import {
  BarChart3,
  Building2,
  Calendar,
  ClipboardCheck,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  LogIn,
  LogOut,
  Megaphone,
  QrCode,
  Rocket,
  Scale,
} from 'lucide-react';
import type { UserProfile } from '../../lib/types.ts';
import { AdminSections } from './AdminSections.tsx';
import { AdminRoleAccountManager } from './AdminRoleAccountManager.tsx';
import {
  AdminAnnouncementsSection,
  AdminGallerySection,
} from './AdminExtraModules.tsx';
import { QrScannerPanel } from './QrScannerPanel.tsx';

export type MainAdminNavKey =
  | 'incubator'
  | 'mentors'
  | 'evaluators'
  | 'visitors'
  | 'attendance'
  | 'webpage'
  | 'facilities';

type IncubatorTab =
  | 'applications'
  | 'committee'
  | 'registrations'
  | 'incubation'
  | 'meetings'
  | 'agreements'
  | 'progress_reports';

type VisitorTab = 'records' | 'entry_scanner' | 'exit_scanner';

type WebPageTab = 'gallery' | 'events' | 'publish_companies' | 'announcements';

export function AdminSimplifiedPortal({
  section,
  currentUser,
}: {
  section: MainAdminNavKey;
  currentUser: UserProfile;
}) {
  const [incTab, setIncTab] = useState<IncubatorTab>('applications');
  const [visitorTab, setVisitorTab] = useState<VisitorTab>('records');
  const [webTab, setWebTab] = useState<WebPageTab>('gallery');

  const renderTabBar = <T extends string>(
    tabs: { key: T; label: string; icon: typeof Rocket }[],
    active: T,
    onSelect: (k: T) => void,
  ) => (
    <div className="flex flex-wrap gap-1.5 bg-surface border border-hairline rounded-xl p-1.5 shadow-xs">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = active === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onSelect(tab.key)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              isActive
                ? 'bg-navy-900 text-gold-400 shadow-xs'
                : 'text-ink-secondary hover:bg-surface-muted hover:text-navy-900'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            {tab.label}
          </button>
        );
      })}
    </div>
  );

  if (section === 'incubator') {
    const tabs: { key: IncubatorTab; label: string; icon: typeof Rocket }[] = [
      { key: 'applications', label: 'Applications & Verification', icon: Rocket },
      { key: 'committee', label: 'Evaluations & Marks', icon: Scale },
      { key: 'registrations', label: 'Registrations', icon: ClipboardCheck },
      { key: 'incubation', label: 'Onboarding & Milestones', icon: Layers },
      { key: 'meetings', label: 'Meetings', icon: Calendar },
      { key: 'agreements', label: 'Agreements', icon: FileText },
      { key: 'progress_reports', label: 'Progress Reports', icon: BarChart3 },
    ];
    return (
      <div className="space-y-5">
        {renderTabBar(tabs, incTab, setIncTab)}
        <AdminSections section={incTab} currentUser={currentUser} />
      </div>
    );
  }

  if (section === 'mentors') {
    return <AdminRoleAccountManager role="mentor" />;
  }

  if (section === 'evaluators') {
    return <AdminRoleAccountManager role="evaluator" />;
  }

  if (section === 'visitors') {
    const tabs: { key: VisitorTab; label: string; icon: typeof QrCode }[] = [
      { key: 'records', label: 'Visitor Records & Common QR', icon: QrCode },
      { key: 'entry_scanner', label: 'Entry Scanner', icon: LogIn },
      { key: 'exit_scanner', label: 'Exit Scanner', icon: LogOut },
    ];
    return (
      <div className="space-y-5">
        {renderTabBar(tabs, visitorTab, setVisitorTab)}
        {visitorTab === 'records' && (
          <AdminSections section="visitors" currentUser={currentUser} />
        )}
        {visitorTab === 'entry_scanner' && (
          <QrScannerPanel isAdmin={true} scanMode="entry" />
        )}
        {visitorTab === 'exit_scanner' && (
          <QrScannerPanel isAdmin={true} scanMode="exit" />
        )}
      </div>
    );
  }

  if (section === 'attendance') {
    return <AdminSections section="attendance" currentUser={currentUser} />;
  }

  if (section === 'webpage') {
    const tabs: { key: WebPageTab; label: string; icon: typeof Globe }[] = [
      { key: 'gallery', label: 'A. Home Page Gallery', icon: ImageIcon },
      { key: 'events', label: 'B. Event Management', icon: Calendar },
      { key: 'publish_companies', label: 'C. Incubated Companies – Publish', icon: Building2 },
      { key: 'announcements', label: 'D. Announcements & Notes', icon: Megaphone },
    ];
    return (
      <div className="space-y-5">
        <div>
          <h2 className="font-display text-2xl font-bold text-navy-900 tracking-tight">
            Web Page Management
          </h2>
          <p className="text-sm text-ink-muted mt-0.5">
            Control gallery photos, public events, published incubated companies, and institutional announcements.
          </p>
        </div>
        {renderTabBar(tabs, webTab, setWebTab)}
        {webTab === 'gallery' && <AdminGallerySection />}
        {webTab === 'events' && (
          <AdminSections section="events" currentUser={currentUser} />
        )}
        {webTab === 'publish_companies' && (
          <AdminSections section="startups" currentUser={currentUser} />
        )}
        {webTab === 'announcements' && <AdminAnnouncementsSection />}
      </div>
    );
  }

  return <AdminSections section="facilities" currentUser={currentUser} />;
}
