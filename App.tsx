import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AppRoute, InterventionReport, UserProfile, AppNotification } from './types';
import { storageService } from './services/storageService';
import { geminiService } from './services/geminiService';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import DraftsList from './components/DraftsList';
import ReportForm from './components/ReportForm';
import SignatureScreen from './components/SignatureScreen';
import ReviewScreen from './components/ReviewScreen';
import ProfileScreen from './components/ProfileScreen';
import NotificationsScreen from './components/NotificationsScreen';
import BottomNav from './components/BottomNav';
import ReportView from './components/ReportView';

const App: React.FC = () => {
  const [route, setRoute] = useState<AppRoute>(AppRoute.LOGIN);
  const [currentUser, setCurrentUser] = useState<UserProfile>(storageService.getProfile());
  const [reports, setReports] = useState<InterventionReport[]>([]);
  const [activeReport, setActiveReport] = useState<InterventionReport | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [remoteLastId, setRemoteLastId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [draftsTab, setDraftsTab] = useState<'drafts' | 'history'>('drafts');
  
  const pollingRef = useRef<number | null>(null);

  const handleRefreshNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const notifs = await geminiService.fetchNotifications();
      setNotifications(notifs || []);
    } catch (e) {
      console.warn("Polling fallito:", e);
    }
  }, [isAuthenticated]);

  const syncUserData = async (username: string) => {
    if (!username) return;
    setIsSyncing(true);
    setSyncError(null);
    try {
      const stats = await geminiService.fetchUserStats(username);
      if (stats) {
        storageService.syncCounter(stats.lastNum);
        setRemoteLastId(stats.lastId);
      }

      const history = await geminiService.fetchUserHistory(username);
      if (history) storageService.importSyncedReports(history);

      const notifs = await geminiService.fetchNotifications();
      setNotifications(notifs || []);
    } catch (e: any) {
      setSyncError(e.message || "Errore di sincronizzazione cloud.");
    } finally {
      setReports(storageService.getReports());
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      handleRefreshNotifications();
      pollingRef.current = window.setInterval(handleRefreshNotifications, 15000);
    }
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [isAuthenticated, handleRefreshNotifications]);

  useEffect(() => {
    const localReports = storageService.getReports();
    setReports(localReports);
    
    if (currentUser.name) {
      setIsAuthenticated(true);
      setRoute(AppRoute.DASHBOARD);
      syncUserData(currentUser.name);
    }
  }, []);

  const handleLoginSuccess = async (userData: { name: string; prefix: string }) => {
    const updatedProfile = { ...currentUser, name: userData.name, prefix: userData.prefix };
    setCurrentUser(updatedProfile);
    storageService.saveProfile(updatedProfile);
    setIsAuthenticated(true);
    setRoute(AppRoute.DASHBOARD);
    await syncUserData(userData.name);
  };

  const handleAcceptNotification = (notif: AppNotification) => {
    const draftCount = reports.filter(r => r.status === 'draft').length;
    const projectedId = storageService.getProjectedId(draftCount + 1);

    let reportType: 'Maintenance' | 'Emergency' | 'Presidium' = 'Maintenance';
    const typeStr = (notif.type || "").toLowerCase();
    if (typeStr.includes('emergenza') || typeStr.includes('pronto')) reportType = 'Emergency';
    else if (typeStr.includes('presidio')) reportType = 'Presidium';

    const materials = notif.materials ? notif.materials.split('\n').map(m => {
      const parts = m.trim().split(' ');
      const qty = parseInt(parts[0]) || 1;
      const name = parts.slice(1).join(' ') || m.trim();
      return { id: Math.random().toString(), name, qty, cost: 0 };
    }) : [];

    const units = notif.units ? notif.units.split(',').map(u => parseInt(u.trim())).filter(n => !isNaN(n)) : [];

    const prefilledReport: InterventionReport = {
      id: projectedId,
      clientId: '',
      clientName: notif.client || '',
      locationId: notif.location || '',
      date: new Date().toISOString().split('T')[0],
      startTime: '09:00',
      endTime: '11:30',
      type: reportType,
      description: notif.description || '',
      materials: materials,
      selectedUnits: units,
      selectedTasks: notif.tasks ? notif.tasks.split(',').map(t => t.trim()) : [],
      assistantTechnicians: [],
      isLinkedToPrevious: !!notif.reference,
      previousActivityId: notif.reference || '',
      technicianSignature: currentUser.permanentSignature,
      status: 'draft',
      timestamp: Date.now(),
      notificationRowId: notif.rowId 
    };

    setActiveReport(prefilledReport);
    setRoute(AppRoute.NEW_REPORT);
  };

  const startNewReport = () => {
    const draftCount = reports.filter(r => r.status === 'draft').length;
    const projectedId = storageService.getProjectedId(draftCount + 1);
    const newReport: InterventionReport = {
      id: projectedId, clientId: '', clientName: '', locationId: '',
      date: new Date().toISOString().split('T')[0],
      startTime: '09:00', endTime: '11:30',
      type: 'Maintenance', description: '', materials: [],
      selectedUnits: [], selectedTasks: [], assistantTechnicians: [],
      isLinkedToPrevious: false, previousActivityId: '',
      technicianSignature: currentUser.permanentSignature,
      status: 'draft', timestamp: Date.now()
    };
    setActiveReport(newReport);
    setRoute(AppRoute.NEW_REPORT);
  };

  const handleSaveDraft = (report: InterventionReport) => {
    storageService.saveReport(report);
    setReports(storageService.getReports());
    setActiveReport(null);
    setRoute(AppRoute.DRAFTS);
  };

  const handleFinalSync = (report: InterventionReport) => {
    storageService.finalizeReport(report);
    setReports(storageService.getReports());
    if (report.notificationRowId) {
      setNotifications(prev => prev.filter(n => n.rowId !== report.notificationRowId));
    }
    setActiveReport(null);
    setRoute(AppRoute.DRAFTS);
  };

  const refreshHistory = async () => {
    if (!currentUser.name) return;
    setIsSyncing(true);
    try {
      const history = await geminiService.fetchUserHistory(currentUser.name);
      if (history) {
        storageService.importSyncedReports(history);
        setReports(storageService.getReports());
      }
    } catch (e) {
      console.error("Errore aggiornamento cronologia:", e);
    } finally {
      setIsSyncing(false);
    }
  };

  const renderScreen = () => {
    switch (route) {
      case AppRoute.LOGIN: return <Login onLogin={handleLoginSuccess} />;
      case AppRoute.DASHBOARD: return <Dashboard user={currentUser} reports={reports} onNewReport={startNewReport} isSyncing={isSyncing} remoteLastId={remoteLastId} onRefresh={() => syncUserData(currentUser.name)} syncError={syncError} />;
      case AppRoute.DRAFTS: return <DraftsList reports={reports} activeTab={draftsTab} onTabChange={setDraftsTab} onEdit={(r) => { setActiveReport(r); setRoute(AppRoute.NEW_REPORT); }} onView={(r) => { setActiveReport(r); setRoute(AppRoute.VIEW_REPORT); }} onRefreshHistory={refreshHistory} isSyncing={isSyncing} />;
      case AppRoute.VIEW_REPORT: return activeReport ? <ReportView report={activeReport} onBack={() => setRoute(AppRoute.DRAFTS)} /> : null;
      case AppRoute.NOTIFICATIONS: return <NotificationsScreen notifications={notifications} onBack={() => setRoute(AppRoute.DASHBOARD)} onAccept={handleAcceptNotification} />;
      case AppRoute.NEW_REPORT: return activeReport ? <ReportForm report={activeReport} onSave={handleSaveDraft} onContinue={(u) => { setActiveReport(u); setRoute(AppRoute.SIGNATURE); }} onCancel={() => { setActiveReport(null); setRoute(AppRoute.DASHBOARD); }} /> : null;
      case AppRoute.SIGNATURE: return activeReport ? <SignatureScreen report={activeReport} user={currentUser} onBack={() => setRoute(AppRoute.NEW_REPORT)} onComplete={(u) => { setActiveReport(u); setRoute(AppRoute.REVIEW); }} onSaveDraft={handleSaveDraft} /> : null;
      case AppRoute.REVIEW: return activeReport ? <ReviewScreen report={activeReport} onSync={handleFinalSync} onEdit={() => setRoute(AppRoute.NEW_REPORT)} onBack={() => setRoute(AppRoute.SIGNATURE)} onSaveDraft={handleSaveDraft} /> : null;
      case AppRoute.PROFILE: return <ProfileScreen user={currentUser} onUpdate={(u) => { setCurrentUser(u); storageService.saveProfile(u); }} onLogout={() => { storageService.logout(); setIsAuthenticated(false); setReports([]); setRoute(AppRoute.LOGIN); }} />;
      default: return <Dashboard user={currentUser} reports={reports} onNewReport={startNewReport} />;
    }
  };

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-background-dark text-white max-w-md mx-auto relative overflow-hidden shadow-2xl">
      <div className="flex-1 overflow-hidden relative">{renderScreen()}</div>
      {isAuthenticated && ![AppRoute.LOGIN, AppRoute.NEW_REPORT, AppRoute.SIGNATURE, AppRoute.REVIEW, AppRoute.VIEW_REPORT].includes(route) && (
        <BottomNav currentRoute={route} onNavigate={setRoute} onNewReport={startNewReport} hasNotifications={notifications.length > 0} />
      )}
    </div>
  );
};

export default App;
