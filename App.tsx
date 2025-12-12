import React, { useState } from 'react';
import { MessageSquare, Stethoscope, UserPlus, FileText, Menu, X, Pill, Fingerprint, ShieldCheck } from 'lucide-react';
import ChatInterface from './components/ChatInterface';
import DiagnosisPanel from './components/DiagnosisPanel';
import DoctorRecommender from './components/DoctorRecommender';
import ReportAnalyzer from './components/ReportAnalyzer';
import MedicationManager from './components/MedicationManager';
import DigitalTwin from './components/DigitalTwin';
import FactChecker from './components/FactChecker';
import { View } from './types';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>('chat');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderView = () => {
    switch (currentView) {
      case 'chat': return <ChatInterface />;
      case 'diagnosis': return <DiagnosisPanel />;
      case 'recommendation': return <DoctorRecommender />;
      case 'report': return <ReportAnalyzer />;
      case 'medication': return <MedicationManager />;
      case 'digital-twin': return <DigitalTwin />;
      case 'fact-check': return <FactChecker />;
      default: return <ChatInterface />;
    }
  };

  const NavItem = ({ view, label, icon: Icon }: { view: View; label: string; icon: any }) => (
    <button
      onClick={() => {
        setCurrentView(view);
        setMobileMenuOpen(false);
      }}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-sm ${
        currentView === view
          ? 'bg-gradient-to-r from-teal-600 to-blue-600 text-white shadow-md shadow-blue-900/20'
          : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
      }`}
    >
      <Icon size={18} />
      <span>{label}</span>
    </button>
  );

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden text-slate-200">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 bg-slate-900 border-r border-slate-800 flex-col p-4 shadow-sm z-10 overflow-y-auto">
        <div className="flex items-center gap-2 px-2 mb-8 flex-shrink-0">
          <div className="w-8 h-8 bg-gradient-to-tr from-teal-400 to-blue-500 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-lg">
            V
          </div>
          <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
            Vaidya AI
          </span>
        </div>

        <nav className="flex-1 space-y-1">
          <p className="px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 mt-2">Core</p>
          <NavItem view="chat" label="Chat Assistant" icon={MessageSquare} />
          <NavItem view="diagnosis" label="Triage & Radiology" icon={Stethoscope} />
          <NavItem view="report" label="Report Auditor" icon={FileText} />
          <NavItem view="recommendation" label="Doctor Recommender" icon={UserPlus} />
          
          <p className="px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 mt-6">Next-Gen</p>
          <NavItem view="medication" label="Drug Interactions" icon={Pill} />
          <NavItem view="digital-twin" label="Digital Twin" icon={Fingerprint} />
          <NavItem view="fact-check" label="Fact Checker" icon={ShieldCheck} />
        </nav>

        <div className="mt-6 p-4 bg-slate-800/50 rounded-xl border border-slate-800 text-xs text-slate-500 flex-shrink-0">
          <p className="font-semibold mb-1 text-slate-400">Powered by Gemini 3 Pro</p>
          <p>Medical assistance demo. Not for emergency use.</p>
        </div>
      </aside>

      {/* Mobile Header & Menu */}
      <div className={`md:hidden fixed inset-0 bg-black/80 z-20 transition-opacity ${mobileMenuOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={() => setMobileMenuOpen(false)} />
      
      <aside className={`md:hidden fixed inset-y-0 left-0 w-[80%] max-w-xs bg-slate-900 border-r border-slate-800 z-30 transform transition-transform duration-300 p-4 overflow-y-auto ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex justify-between items-center mb-8 px-2">
          <span className="text-xl font-bold text-white">Vaidya AI</span>
          <button onClick={() => setMobileMenuOpen(false)} className="p-2 text-slate-400 hover:text-white"><X size={24}/></button>
        </div>
        <nav className="space-y-1">
          <NavItem view="chat" label="Chat Assistant" icon={MessageSquare} />
          <NavItem view="diagnosis" label="Triage & Radiology" icon={Stethoscope} />
          <NavItem view="report" label="Report Auditor" icon={FileText} />
          <NavItem view="recommendation" label="Doctor Recommender" icon={UserPlus} />
          <div className="h-4"></div>
          <NavItem view="medication" label="Drug Interactions" icon={Pill} />
          <NavItem view="digital-twin" label="Digital Twin" icon={Fingerprint} />
          <NavItem view="fact-check" label="Fact Checker" icon={ShieldCheck} />
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full relative w-full">
        {/* Mobile Header */}
        <header className="md:hidden h-16 bg-slate-900 border-b border-slate-800 flex items-center px-4 justify-between flex-shrink-0">
          <button onClick={() => setMobileMenuOpen(true)} className="p-2 -ml-2 text-slate-400 hover:text-white">
            <Menu size={24} />
          </button>
          <span className="font-semibold text-slate-100 truncate max-w-[200px]">
            {currentView === 'chat' && 'Chat Assistant'}
            {currentView === 'diagnosis' && 'Triage & Radiology'}
            {currentView === 'recommendation' && 'Recommendation'}
            {currentView === 'report' && 'Report Auditor'}
            {currentView === 'medication' && 'Drug Interactions'}
            {currentView === 'digital-twin' && 'Patient Digital Twin'}
            {currentView === 'fact-check' && 'Fact Checker'}
          </span>
          <div className="w-8" /> 
        </header>

        {/* Content Area */}
        <div className="flex-1 p-4 md:p-6 overflow-hidden relative">
          {renderView()}
        </div>
      </main>
    </div>
  );
};

export default App;
