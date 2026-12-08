import { useEffect, useState } from 'react';
import { LayoutDashboard, MapPinned, ShieldCheck, Vote, Users } from 'lucide-react';
import Survey from './pages/Survey';
import Contact from './pages/Contact';
import AdminDashboard from './pages/AdminDashboard';

export default function App() {
  const currentTab = () => window.location.hash === '#/admin' ? 'admin' : window.location.hash === '#/contact' ? 'contact' : 'survey';
  const [tab, setTab] = useState<'survey' | 'admin' | 'contact'>(currentTab);
  useEffect(() => {
    const update = () => setTab(currentTab());
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  function navigate(next: 'survey' | 'admin' | 'contact') {
    window.location.hash = next === 'admin' ? '/admin' : next === 'contact' ? '/contact' : '/';
    setTab(next);
    window.scrollTo(0, 0);
  }
  return <div className="min-h-screen bg-[#f7faf9]">
    <header className="sticky top-0 z-50 border-b border-slate-100/90 bg-white/95 backdrop-blur-lg">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-8">
        <button className="flex min-w-0 items-center gap-3 text-left" onClick={() => navigate('survey')} aria-label="Ir a la encuesta"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-forest text-white shadow-lg shadow-emerald-900/10"><MapPinned size={23} /></span><span className="min-w-0"><span className="block truncate text-base font-extrabold tracking-tight text-ink sm:text-lg">Pulso<span className="text-forest">Ciudadano</span> <span className="font-semibold text-slate-400">GT</span></span><span className="block text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Plataforma de encuesta</span></span></button>
        <nav className="flex shrink-0 items-center gap-1 rounded-2xl bg-slate-50 p-1" aria-label="Navegación"><button className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition sm:px-4 sm:text-sm ${tab === 'survey' ? 'bg-white text-forest shadow-sm' : 'text-slate-500 hover:text-ink'}`} onClick={() => navigate('survey')}><Vote size={17} /><span className="hidden min-[390px]:inline">Encuesta</span></button><button aria-label="Contacto" className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition sm:px-4 sm:text-sm ${tab === 'contact' ? 'bg-white text-forest shadow-sm' : 'text-slate-500 hover:text-ink'}`} onClick={()=>navigate('contact')}><Users size={17}/><span className="hidden sm:inline">Contacto</span></button><button className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition sm:px-4 sm:text-sm ${tab === 'admin' ? 'bg-white text-forest shadow-sm' : 'text-slate-500 hover:text-ink'}`} onClick={() => navigate('admin')}><LayoutDashboard size={17}/><span className="hidden min-[390px]:inline">Administración</span></button></nav>
      </div>
    </header>
    <main>{tab === 'survey' ? <Survey /> : tab === 'contact' ? <Contact /> : <AdminDashboard />}</main>
    <footer className="border-t border-slate-100 bg-white py-7"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-slate-400 sm:px-8"><span className="flex items-center gap-2"><ShieldCheck size={15} /> Pulso Ciudadano GT · Encuesta independiente</span><span>React + TypeScript + Tailwind · Node.js + Express + PostgreSQL</span></div></footer>
  </div>;
}
