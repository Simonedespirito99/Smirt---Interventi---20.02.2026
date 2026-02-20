import React, { useState } from 'react';
import { AppNotification } from '../types';
import { geminiService } from '../services/geminiService';

interface Props {
  notifications: AppNotification[];
  onBack: () => void;
  onAccept: (notif: AppNotification) => void;
}

const NotificationsScreen: React.FC<Props> = ({ notifications: initialNotifications, onBack, onAccept }) => {
  const [notifications, setNotifications] = useState<AppNotification[]>(initialNotifications);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      const fresh = await geminiService.fetchNotifications();
      setNotifications(fresh);
    } catch (e) {
      console.error(e);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Sincronizza lo stato locale se arrivano nuove notifiche dal polling globale in App.tsx
  React.useEffect(() => {
    setNotifications(initialNotifications);
  }, [initialNotifications]);

  return (
    <div className="h-full flex flex-col bg-background-dark">
      <header className="px-6 py-6 flex items-center justify-between border-b border-slate-800 sticky top-0 bg-background-dark/95 backdrop-blur-md z-10">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 -ml-2 rounded-full hover:bg-slate-800 text-slate-400">
            <span className="material-icons-round">chevron_left</span>
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-white">Avvisi</h1>
        </div>
        <button 
          onClick={handleManualRefresh}
          disabled={isRefreshing}
          className={`p-2 rounded-full bg-surface-dark border border-slate-700 text-primary transition-all ${isRefreshing ? 'animate-spin' : 'active:scale-90'}`}
        >
          <span className="material-icons-round text-xl">refresh</span>
        </button>
      </header>

      <main className="flex-1 overflow-y-auto px-6 py-8 hide-scrollbar">
        {notifications.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-6">
            <div className="w-24 h-24 rounded-full bg-slate-800/20 flex items-center justify-center relative">
              <span className="material-icons-round text-5xl text-slate-700">notifications_none</span>
              {isRefreshing && (
                <div className="absolute inset-0 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
              )}
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-white">Nessuna notifica</h3>
              <p className="text-sm text-slate-500 max-w-[200px] mx-auto">
                {isRefreshing ? 'Controllo nuovi avvisi...' : 'Non ci sono interventi in attesa nel foglio Notifiche.'}
              </p>
              {!isRefreshing && (
                <button 
                  onClick={handleManualRefresh}
                  className="mt-4 text-xs font-bold text-primary uppercase tracking-widest bg-primary/10 px-4 py-2 rounded-lg"
                >
                  Controlla ora
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6 pb-24">
            <div className="flex items-center justify-between mb-4">
               <p className="text-[10px] font-bold text-primary uppercase tracking-[0.2em]">Richieste da gestire</p>
               <span className="text-[10px] bg-primary/20 text-primary px-2 py-0.5 rounded-full font-bold">{notifications.length}</span>
            </div>
            {notifications.map((notif) => (
              <div 
                key={notif.rowId} 
                className="group p-5 rounded-2xl bg-surface-dark border border-slate-800 shadow-lg space-y-4 animate-in fade-in slide-in-from-bottom-4"
              >
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <h4 className="text-base font-bold text-white">{notif.client}</h4>
                    <div className="flex items-center gap-2 text-primary">
                      <span className="material-icons-round text-sm">place</span>
                      <span className="text-[11px] font-bold uppercase tracking-wider">{notif.location}</span>
                    </div>
                  </div>
                  <div className="bg-primary/10 text-primary border border-primary/20 rounded-lg px-3 py-1 text-[10px] font-black uppercase">
                    {notif.type || 'Intervento'}
                  </div>
                </div>

                <div className="h-px bg-slate-800/50"></div>

                <div className="space-y-3">
                  {notif.description && (
                    <div className="space-y-1">
                      <p className="text-[10px] text-slate-500 font-bold uppercase">Descrizione</p>
                      <p className="text-xs text-slate-400 leading-relaxed italic">{notif.description}</p>
                    </div>
                  )}
                  
                  {notif.tasks && (
                    <div className="space-y-1">
                      <p className="text-[10px] text-slate-500 font-bold uppercase">Operazioni</p>
                      <p className="text-xs text-slate-300 font-medium">{notif.tasks}</p>
                    </div>
                  )}
                </div>

                <button 
                  onClick={() => onAccept(notif)}
                  className="w-full bg-primary hover:bg-blue-600 text-white font-bold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 shadow-neon active:scale-95 mt-4"
                >
                  <span className="material-icons-round text-lg">edit_note</span>
                  APRI RAPPORTO
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default NotificationsScreen;