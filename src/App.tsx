import { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { OnboardingWizard } from './components/OnboardingWizard';
import { Layout } from './components/Layout';
import { TodayView } from './views/TodayView';
import { TimetableView } from './views/TimetableView';
import { AnalyticsView } from './views/AnalyticsView';
import { SettingsView } from './views/SettingsView';
import type { NavTab } from './types/attendance';

function AppShell() {
  const { data } = useApp();
  const [activeTab, setActiveTab] = useState<NavTab>('today');

  if (!data.hasCompletedOnboarding) {
    return <OnboardingWizard />;
  }

  return (
    <Layout activeTab={activeTab} onTabChange={setActiveTab}>
      {activeTab === 'today' && <TodayView onNavigate={setActiveTab} />}
      {activeTab === 'timetable' && <TimetableView />}
      {activeTab === 'analytics' && <AnalyticsView />}
      {activeTab === 'settings' && <SettingsView />}
    </Layout>
  );
}

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;
