
import React from 'react';
import { User } from '../types';
import Logo from './Logo';

interface LayoutProps {
  children: React.ReactNode;
  user: User | null;
  onLogout: () => void;
  activeTab: 'TRANSFERENCIA' | 'ENCOMENDA' | 'MANAGER' | 'METAS' | 'HISTORICO';
  onTabChange: (tab: any) => void;
  unviewedCount: number;
}

const Layout: React.FC<LayoutProps> = ({ children, user, onLogout, activeTab, onTabChange, unviewedCount }) => {
  const isTerceiros = user?.role === 'TERCEIROS';
  const isAdmin = user?.role === 'ADMIN';
  const isGestor = user?.role === 'GESTOR';

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            <div className="flex items-center gap-4">
              <Logo size="sm" className="hover:scale-105 transition-transform" />
              <div className="hidden sm:flex flex-col">
                <h1 className="text-lg font-black text-gray-950 tracking-tighter leading-none uppercase">Controle 47RL</h1>
                <span className="text-[10px] font-black text-red-600 uppercase tracking-[0.2em]">部品の注文</span>
              </div>
            </div>

            {user && (
              <div className="flex items-center gap-4">
                <div className="hidden md:flex flex-col items-end">
                  <span className="text-xs font-black text-gray-900 uppercase">{user.fullName.split(' ')[0]}</span>
                  <span className="text-[8px] font-black text-red-600 uppercase tracking-widest">{user.role}</span>
                </div>
                <button 
                  onClick={onLogout}
                  className="text-[10px] font-black text-red-600 hover:text-white transition-all bg-red-50 hover:bg-red-600 px-4 py-2 rounded-full uppercase tracking-widest border border-red-100"
                >
                  Sair
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {user && (
        <div className="bg-white border-b border-gray-200 shadow-sm">
          <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex space-x-8 overflow-x-auto scrollbar-hide">
            <button
              onClick={() => onTabChange('TRANSFERENCIA')}
              className={`py-4 px-1 border-b-4 font-black text-[10px] uppercase tracking-widest whitespace-nowrap transition-all ${
                activeTab === 'TRANSFERENCIA' 
                  ? 'border-red-600 text-red-600' 
                  : 'border-transparent text-gray-400 hover:text-gray-600'
              }`}
            >
              Transferência
            </button>
            <button
              onClick={() => onTabChange('ENCOMENDA')}
              className={`py-4 px-1 border-b-4 font-black text-[10px] uppercase tracking-widest whitespace-nowrap transition-all ${
                activeTab === 'ENCOMENDA' 
                  ? 'border-red-600 text-red-600' 
                  : 'border-transparent text-gray-400 hover:text-gray-600'
              }`}
            >
              Encomendas
            </button>

            {!isTerceiros && (
              <>
                <button
                  onClick={() => onTabChange('HISTORICO')}
                  className={`py-4 px-1 border-b-4 font-black text-[10px] uppercase tracking-widest whitespace-nowrap transition-all flex items-center gap-2 ${
                    activeTab === 'HISTORICO' 
                      ? 'border-red-600 text-red-600' 
                      : 'border-transparent text-gray-400 hover:text-gray-600'
                  }`}
                >
                  Meu Histórico
                </button>
                <button
                  onClick={() => onTabChange('METAS')}
                  className={`py-4 px-1 border-b-4 font-black text-[10px] uppercase tracking-widest whitespace-nowrap transition-all flex items-center gap-2 ${
                    activeTab === 'METAS' 
                      ? 'border-red-600 text-red-600' 
                      : 'border-transparent text-gray-400 hover:text-gray-600'
                  }`}
                >
                  Minhas Metas
                </button>
              </>
            )}

            {(isAdmin || isGestor) && (
              <button
                onClick={() => onTabChange('MANAGER')}
                className={`py-4 px-1 border-b-4 font-black text-[10px] uppercase tracking-widest whitespace-nowrap transition-all relative flex items-center gap-2 ${
                  activeTab === 'MANAGER' 
                    ? 'border-gray-950 text-gray-950' 
                    : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}
              >
                Painel Gestor
                {unviewedCount > 0 && (
                  <span className="bg-red-600 text-white text-[9px] w-4 h-4 flex items-center justify-center rounded-full animate-pulse">
                    {unviewedCount > 9 ? '+' : unviewedCount}
                  </span>
                )}
              </button>
            )}
          </nav>
        </div>
      )}

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {children}
      </main>

      <footer className="bg-white border-t border-gray-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center gap-2">
          <div className="text-[10px] text-gray-900 font-black uppercase tracking-[0.4em]">Controle 47RL - THE POWER OF DREAMS</div>
          <div className="text-[9px] text-gray-400 uppercase tracking-widest font-bold">
            DESENVOLVIDO POR RAFAEL LOPES
          </div>
          <div className="text-[8px] text-gray-300 uppercase tracking-widest">
            &copy; {new Date().getFullYear()} SISTEMA DE SOLICITAÇÃO DE PEÇAS
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
