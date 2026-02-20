import React from 'react';
import { InterventionReport } from '../types';

interface Props {
  report: InterventionReport;
  onBack: () => void;
}

const ReportView: React.FC<Props> = ({ report, onBack }) => {
  return (
    <div className="h-full flex flex-col bg-background-dark overflow-hidden">
      <header className="px-4 h-16 flex items-center justify-between border-b border-slate-800 sticky top-0 bg-background-dark/95 backdrop-blur-sm z-20">
        <button onClick={onBack} className="p-2 rounded-full hover:bg-slate-800 text-slate-400">
          <span className="material-icons-round">arrow_back</span>
        </button>
        <div className="flex flex-col items-center">
          <span className="text-[8px] font-bold uppercase tracking-widest text-green-500">Documento Archiviato</span>
          <h1 className="text-lg font-bold">Codice: {report.id}</h1>
        </div>
        <div className="w-10"></div>
      </header>

      <main className="flex-1 overflow-y-auto px-5 py-6 hide-scrollbar space-y-8">
        {/* Status Badge */}
        <div className="flex justify-center">
          <div className="bg-green-500/10 border border-green-500/20 rounded-full px-4 py-1.5 flex items-center gap-2">
            <span className="material-icons-round text-green-500 text-sm">check_circle</span>
            <span className="text-[10px] font-bold text-green-400 uppercase tracking-widest">Sincronizzato correttamente</span>
          </div>
        </div>

        {/* Info Generali */}
        <div className="space-y-4">
          <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest pl-1">Informazioni Base</h2>
          <div className="bg-surface-dark border border-slate-800 rounded-2xl p-4 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] text-slate-500 uppercase mb-1">Data</p>
                <p className="text-sm font-bold">{report.date}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 uppercase mb-1">Orario</p>
                <p className="text-sm font-bold">{report.startTime} - {report.endTime}</p>
              </div>
            </div>
            <div className="h-px bg-slate-800"></div>
            <div>
              <p className="text-[10px] text-slate-500 uppercase mb-1">Cliente</p>
              <p className="text-sm font-bold text-primary">{report.clientName || 'N/D'}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500 uppercase mb-1">Luogo / Sito ID</p>
              <p className="text-sm font-bold">{report.locationId || 'N/D'}</p>
            </div>
            {report.isLinkedToPrevious && (
              <div className="bg-primary/5 p-2 rounded-lg border border-primary/20">
                <p className="text-[10px] text-primary font-bold uppercase mb-1">Riferimento Precedente</p>
                <p className="text-xs font-mono">{report.previousActivityId}</p>
              </div>
            )}
          </div>
        </div>

        {/* Team Tecnico */}
        <div className="space-y-4">
          <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest pl-1">Personale Intervenuto</h2>
          <div className="bg-surface-dark border border-slate-800 rounded-2xl p-4 space-y-3">
             <div className="flex items-center gap-3">
                <span className="material-icons-round text-primary text-lg">engineering</span>
                <span className="text-sm font-medium">Operatori totali coinvolti: <span className="font-bold text-white">{1 + (report.assistantTechnicians?.length || 0)}</span></span>
             </div>
             <div className="space-y-2 pt-2">
                {report.assistantTechnicians && report.assistantTechnicians.length > 0 ? (
                  report.assistantTechnicians.map((tech, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-slate-400 bg-surface-darker/50 p-2 rounded-lg">
                      <span className="material-icons-round text-sm">person_add</span>
                      {tech}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-600 italic">Nessun assistente registrato</p>
                )}
             </div>
          </div>
        </div>

        {/* Lavorazioni */}
        <div className="space-y-4">
          <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest pl-1">Attività Eseguite</h2>
          <div className="bg-surface-dark border border-slate-800 rounded-2xl p-4 space-y-4">
            <div>
              <p className="text-[10px] text-slate-500 uppercase mb-2">Interventi Selezionati</p>
              <div className="flex flex-wrap gap-2">
                {report.selectedTasks.map(task => (
                  <span key={task} className="text-[10px] bg-primary/10 text-primary border border-primary/20 px-2 py-1 rounded font-bold uppercase">{task}</span>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[10px] text-slate-500 uppercase mb-2">Schede / Unità</p>
              <div className="flex flex-wrap gap-1">
                {report.selectedUnits.sort((a,b)=>a-b).map(unit => (
                  <span key={unit} className="w-7 h-7 flex items-center justify-center bg-slate-800 border border-slate-700 rounded text-[10px] font-bold">{unit}</span>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[10px] text-slate-500 uppercase mb-2">Descrizione Dettagliata</p>
              <div className="bg-surface-darker p-3 rounded-xl border border-slate-800">
                <p className="text-xs text-slate-300 leading-relaxed italic">
                  {report.description || 'Nessuna descrizione inserita.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Materiali */}
        <div className="space-y-4">
          <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest pl-1">Materiali e Ricambi</h2>
          <div className="bg-surface-dark border border-slate-800 rounded-2xl overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-slate-800 text-[10px] text-slate-500 uppercase font-bold">
                <tr>
                  <th className="px-4 py-2">Articolo</th>
                  <th className="px-4 py-2 text-right">Q.tà</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {report.materials.length > 0 ? report.materials.map(m => (
                  <tr key={m.id}>
                    <td className="px-4 py-3 text-xs text-slate-300">{m.name}</td>
                    <td className="px-4 py-3 text-right text-xs font-bold text-primary">{m.qty}</td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={2} className="px-4 py-4 text-center text-xs text-slate-600">Nessun materiale registrato</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Firme */}
        <div className="space-y-4 pb-20">
          <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest pl-1">Convalida Documento</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-surface-dark border border-slate-800 rounded-2xl p-4 flex flex-col items-center gap-2">
              <p className="text-[8px] text-slate-500 uppercase font-bold">Firma Cliente</p>
              <div className="h-20 w-full flex items-center justify-center bg-white/5 rounded-lg border border-slate-800 p-2">
                {report.clientSignature ? (
                  <img src={report.clientSignature} className="max-h-full max-w-full object-contain invert grayscale" alt="Firma Cliente" />
                ) : (
                  <span className="text-[8px] text-slate-600">Non disponibile</span>
                )}
              </div>
            </div>
            <div className="bg-surface-dark border border-slate-800 rounded-2xl p-4 flex flex-col items-center gap-2">
              <p className="text-[8px] text-slate-500 uppercase font-bold">Firma Tecnico</p>
              <div className="h-20 w-full flex items-center justify-center bg-white/5 rounded-lg border border-slate-800 p-2">
                {report.technicianSignature ? (
                  <img src={report.technicianSignature} className="max-h-full max-w-full object-contain invert grayscale" alt="Firma Tecnico" />
                ) : (
                  <span className="text-[8px] text-slate-600">Non disponibile</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ReportView;