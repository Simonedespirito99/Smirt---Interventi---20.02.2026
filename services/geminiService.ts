import { InterventionReport, AppNotification } from "../types";

const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwWn5hZ_WrR1ooEajuexs6Y0olhIu7BjNb8xAK6y3RvyDLocyqPsLiIG5iABj11yfQp/exec"; // Deployment ID: AKfycbwWn5... 

export const geminiService = {
  // Funzione helper per le chiamate fetch con timeout
  callServer: async (payload: any) => {
    console.log(`SMIRT: Chiamata azione '${payload.action}' verso ${SCRIPT_URL}`);
    console.log("SMIRT PAYLOAD:", JSON.stringify(payload));
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 secondi timeout

    try {
      const response = await fetch(SCRIPT_URL, {
        method: 'POST',
        mode: 'cors',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }

      const contentType = response.headers.get("content-type");
      if (contentType && contentType.indexOf("application/json") === -1) {
        const text = await response.text();
        console.error("SMIRT Server Error: Received HTML instead of JSON. Check script permissions (Must be 'Anyone'). Response:", text.substring(0, 500));
        return { success: false, message: "Errore configurazione server (Permessi)" };
      }

      const data = await response.json();
      return data;
    } catch (error: any) {
      clearTimeout(timeoutId);
      console.error(`SMIRT Server Error (${payload.action}):`, error);
      if (error.name === 'AbortError') return { success: false, message: "Timeout: Il server non risponde." };
      if (error.message === 'Failed to fetch') {
        return { 
          success: false, 
          message: "BLOCCO CORS: Lo script non è accessibile. Verifica che 'Who has access' sia impostato su 'Anyone' (Chiunque) nel deploy." 
        };
      }
      return { success: false, message: "Server non raggiungibile. Controlla la pubblicazione dello script." };
    }
  },

  verifyLogin: async (username: string, password: string): Promise<{success: boolean; message?: string; prefix?: string; username?: string}> => {
    return await geminiService.callServer({ 
      action: 'login', 
      username: username.trim(), 
      password: password.trim() 
    });
  },

  fetchUserStats: async (username: string): Promise<{lastId: string, lastNum: number} | null> => {
    const data = await geminiService.callServer({ 
      action: 'getUserStats', 
      username: username.trim() 
    });
    if (!data || !data.success) return null;
    return { lastId: data.lastId || "N/A", lastNum: parseInt(data.lastNum) || 0 };
  },

  fetchUserHistory: async (username: string): Promise<InterventionReport[]> => {
    const data = await geminiService.callServer({ 
      action: 'getUserHistory', 
      username: username.trim(), 
      limit: 10 
    });
    return data && data.success ? (data.history || []) : [];
  },

  fetchNotifications: async (): Promise<AppNotification[]> => {
    const data = await geminiService.callServer({ 
      action: 'getNotifications',
      _ts: Date.now() 
    });
    
    console.log("SMIRT RAW RESPONSE (getNotifications):", data);

    if (data && data.success && Array.isArray(data.notifications)) {
      console.log(`SMIRT: Ricevute ${data.notifications.length} notifiche.`);
      return data.notifications;
    }
    return [];
  },

  syncToSheets: async (report: InterventionReport, technicianName: string): Promise<boolean> => {
    const allTechnicians = [technicianName, ...report.assistantTechnicians].filter(Boolean);
    const techniciansListString = `${allTechnicians.join(", ")} (Tot: ${allTechnicians.length})`;

    const payload = {
      action: 'intervention',
      notificationRowId: report.notificationRowId, 
      colA_Timestamp: new Date().toLocaleString('it-IT'),
      colB_Utente: technicianName,
      colC_Cliente: report.clientName || "",
      colD_Luogo: report.locationId || "",
      colE_Data: report.date || "",
      colF_OraInizio: report.startTime || "",
      colG_OraFine: report.endTime || "",
      colH_TipoIntervento: report.type || "",
      colI_InterventiEseguiti: report.selectedTasks.join(", ") || "",
      colJ_SchedeComponenti: report.selectedUnits.sort((a,b) => a-b).join(", ") || "",
      colK_Descrizione: report.description || "",
      colL_Materiali: report.materials.map(m => `${m.qty}x ${m.name}`).join("\n") || "",
      colM_FirmaTecnico: report.technicianSignature ? "Presente" : "Assente",
      colN_FirmaCliente: report.clientSignature ? "Presente" : "Assente",
      colO_ID: report.id,
      colP_TecniciAssistenti: techniciansListString,
      colQ_Status: "OK",
      colR_Riferimenti: report.isLinkedToPrevious ? (report.previousActivityId || "") : ""
    };

    const result = await geminiService.callServer(payload);
    return result && result.success === true;
  }
};