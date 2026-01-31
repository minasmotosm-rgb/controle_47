
import React, { useMemo, useState, useRef } from 'react';
import { PartRequest, RequestType, User, UserGoal, UserRole } from '../types';
import { storageService } from '../services/storageService';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend } from 'recharts';

interface ManagerPanelProps {
  user: User;
  requests: PartRequest[];
  unviewedCount: number;
  onUpdateStatus: (id: string, status: PartRequest['status']) => void;
  onMarkViewed: () => void;
}

type TabType = 'DASHBOARD' | 'PEDIDOS' | 'USUARIOS' | 'METAS';

const IndividualGoalCard: React.FC<{ goal: UserGoal }> = ({ goal }) => {
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 }).format(val);
  };

  const getAchievementColor = (percent: number) => {
    if (percent >= 100) return '#10b981'; 
    if (percent >= 96) return '#f59e0b';  
    return '#dc2626'; 
  };

  const chartColor = getAchievementColor(goal.salesPercent);

  return (
    <div className="bg-white p-5 rounded-[2rem] border-2 border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 relative overflow-hidden group">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 bg-gray-900 rounded-xl flex items-center justify-center text-white font-black text-xs uppercase shadow-lg group-hover:bg-red-600 transition-colors">
          {goal.userName.substring(0, 2)}
        </div>
        <div className="flex-1">
          <h4 className="font-black text-gray-950 uppercase text-sm tracking-tighter leading-none">{goal.userName}</h4>
          <p className="text-[7px] font-black text-gray-400 uppercase tracking-widest mt-1">Performance Individual</p>
        </div>
        <div className="text-right">
           <span className="text-[9px] font-black text-gray-900">{goal.salesPercent}%</span>
           <div className="w-12 h-1 bg-gray-100 rounded-full mt-1 overflow-hidden">
              <div className="h-full" style={{ width: `${Math.min(goal.salesPercent, 100)}%`, backgroundColor: chartColor }}></div>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-5">
        <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
          <p className="text-[7px] font-black text-gray-400 uppercase tracking-widest mb-1">Vendido</p>
          <p className="text-xs font-black text-gray-950 leading-none">{formatCurrency(goal.salesReached)}</p>
        </div>
        <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
          <p className="text-[7px] font-black text-gray-400 uppercase tracking-widest mb-1">Margem</p>
          <p className="text-xs font-black text-emerald-600 leading-none">{formatCurrency(goal.marginReached)}</p>
        </div>
      </div>

      <div className="space-y-2 pt-3 border-t border-gray-50">
        <div className="flex justify-between items-center text-[9px] font-bold uppercase">
          <span className="text-gray-400">Parcial Dia</span>
          <span className={`${goal.partialPercent >= 100 ? 'text-emerald-600' : 'text-amber-600'} font-black`}>{goal.partialPercent}%</span>
        </div>
        <div className={`flex justify-between items-center text-[9px] font-black uppercase p-2 rounded-lg ${goal.returns > 0 ? 'bg-red-50 text-red-600' : 'bg-gray-50 text-gray-300'}`}>
          <span>Devoluções</span>
          <span>{formatCurrency(goal.returns)}</span>
        </div>
      </div>
    </div>
  );
};

const ManagerPanel: React.FC<ManagerPanelProps> = ({ user, requests, unviewedCount, onUpdateStatus, onMarkViewed }) => {
  const [activeTab, setActiveTab] = useState<TabType>('DASHBOARD');
  const [activeRequestType, setActiveRequestType] = useState<RequestType>('TRANSFERENCIA');
  const [goals, setGoals] = useState<UserGoal[]>(storageService.getGoals());
  const [aiInsights, setAiInsights] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isImageProcessing, setIsImageProcessing] = useState(false);
  const [users, setUsers] = useState<User[]>(storageService.getUsers());
  const [isImporting, setIsImporting] = useState(false);
  
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [newUser, setNewUser] = useState({ fullName: '', role: 'VENDEDOR' as UserRole, password: '' });
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState<Partial<User>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const isAdmin = user.role === 'ADMIN';

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 }).format(val);
  };

  const storeGoal = useMemo(() => goals.find(g => g.userName === 'TOTAL'), [goals]);
  const individualGoals = useMemo(() => goals.filter(g => g.userName !== 'TOTAL').sort((a, b) => b.salesPercent - a.salesPercent), [goals]);

  const rankingData = useMemo(() => {
    return individualGoals.map(g => ({
      name: g.userName,
      atingimento: g.salesPercent,
      parcial: g.partialPercent,
      margem: g.marginReached
    }));
  }, [individualGoals]);

  const handleGenerateAiInsights = async () => {
    if (goals.length === 0) return;
    try {
      setIsAiLoading(true);
      const text = await storageService.getManagerAiInsights(goals);
      setAiInsights(text);
    } catch (e) {
      alert("FALHA AO CONECTAR COM A INTELIGÊNCIA ESTRATÉGICA.");
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleImportGoals = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isAdmin) return;
    const file = e.target.files?.[0];
    if (file) {
      try {
        setIsImporting(true);
        const imported = await storageService.importGoalsFromFile(file);
        setGoals(imported);
        alert(`SUCESSO: ${imported.length} METAS ATUALIZADAS!`);
      } catch (error) {
        alert('ERRO NO FORMATO DO ARQUIVO.');
      } finally {
        setIsImporting(false);
        e.target.value = '';
      }
    }
  };

  const handleImageAnalysis = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsImageProcessing(true);
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = (reader.result as string).split(',')[1];
        try {
          const updatedGoals = await storageService.processGoalsImage(base64String, file.type);
          setGoals(updatedGoals);
          alert("IA: PLANILHA ANALISADA COM SUCESSO! DADOS ATUALIZADOS.");
        } catch (err: any) {
          alert(err.message);
        } finally {
          setIsImageProcessing(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      alert("ERRO AO PROCESSAR IMAGEM.");
      setIsImageProcessing(false);
    } finally {
      e.target.value = '';
    }
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    if (!newUser.fullName || !newUser.password) return;
    
    const userPayload: User = {
      id: crypto.randomUUID(),
      fullName: newUser.fullName.toUpperCase().trim(),
      role: newUser.role,
      password: newUser.password,
      cpf: 'N/A',
      whatsapp: 'N/A'
    };

    const updated = storageService.saveUserToRegistry(userPayload);
    setUsers(updated);
    setNewUser({ fullName: '', role: 'VENDEDOR', password: '' });
    setIsCreatingUser(false);
    alert('USUÁRIO CRIADO!');
  };

  const handleStartEdit = (u: User) => {
    if (u.fullName === 'RAFAEL') return alert('ADMIN RAIZ NÃO EDITÁVEL.');
    setEditingUserId(u.id);
    setEditFormData({ fullName: u.fullName, role: u.role, password: u.password });
  };

  const handleSaveEdit = (userId: string) => {
    const updated = storageService.updateUser(userId, {
      fullName: editFormData.fullName?.toUpperCase().trim(),
      role: editFormData.role,
      password: editFormData.password
    });
    setUsers(updated);
    setEditingUserId(null);
  };

  const handleDeleteUser = (id: string, name: string) => {
    if (name === 'RAFAEL') return alert('AÇÃO PROIBIDA.');
    if (confirm(`DESEJA EXCLUIR ${name}?`)) {
      const updated = storageService.deleteUser(id);
      setUsers(updated);
    }
  };

  const toggleAccordion = (tab: TabType) => {
    if (activeTab === 'PEDIDOS' && tab !== 'PEDIDOS') onMarkViewed();
    setActiveTab(tab);
  };

  const AccordionHeader: React.FC<{ tab: TabType; title: string; subtitle: string; icon: React.ReactNode; badge?: number }> = ({ tab, title, subtitle, icon, badge }) => (
    <button
      onClick={() => toggleAccordion(tab)}
      className={`w-full flex items-center justify-between p-6 md:p-8 transition-all duration-300 border-x-2 border-t-2 first:rounded-t-[2.5rem] last:border-b-2 last:rounded-b-[2.5rem] ${
        activeTab === tab 
          ? 'bg-gray-950 text-white border-gray-950 shadow-2xl z-10' 
          : 'bg-white text-gray-900 border-gray-100 hover:bg-gray-50'
      } ${activeTab === tab && tab !== 'USUARIOS' ? 'rounded-b-none border-b-0' : ''}`}
    >
      <div className="flex items-center gap-6">
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${activeTab === tab ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-400'}`}>
          {icon}
        </div>
        <div className="text-left">
          <h3 className="text-xl font-black uppercase tracking-tight leading-none mb-1">{title}</h3>
          <p className={`text-[9px] font-black uppercase tracking-[0.2em] ${activeTab === tab ? 'text-gray-400' : 'text-gray-400'}`}>{subtitle}</p>
        </div>
      </div>
      <div className="flex items-center gap-4">
        {badge !== undefined && badge > 0 && (
          <span className="bg-red-600 text-white text-[10px] font-black px-3 py-1 rounded-full animate-pulse">
            {badge} NOVOS
          </span>
        )}
        <svg className={`w-6 h-6 transition-transform duration-500 ${activeTab === tab ? 'rotate-180 text-red-600' : 'text-gray-300'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
      </div>
    </button>
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-20 max-w-7xl mx-auto">
      
      {/* Header do Command Center */}
      <div className="bg-white p-6 md:p-8 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex items-center gap-5">
          <div className="w-14 h-14 bg-red-600 rounded-[1.5rem] flex items-center justify-center text-white shadow-xl shadow-red-100">
             <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
          </div>
          <div>
            <h2 className="text-2xl font-black text-gray-950 uppercase tracking-tighter leading-none">Command Center</h2>
            <p className="text-gray-400 font-bold text-[9px] uppercase tracking-widest mt-1.5">{user.fullName} • GESTÃO ESTRATÉGICA HONDA</p>
          </div>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
           <button 
            onClick={handleGenerateAiInsights} 
            disabled={isAiLoading || goals.length === 0}
            className="flex-1 md:flex-none bg-gray-950 hover:bg-black text-white px-6 py-4 rounded-2xl font-black text-[9px] shadow-xl transition-all active:scale-95 uppercase tracking-widest flex items-center justify-center gap-3 disabled:opacity-50"
           >
             {isAiLoading ? <span className="animate-spin text-lg">⚙️</span> : '✨'}
             Análise IA
           </button>
           <button 
             onClick={() => storageService.exportRequestsToExcel(requests)} 
             className="flex-1 md:flex-none bg-white border-2 border-gray-100 text-gray-950 px-6 py-4 rounded-2xl font-black text-[9px] shadow-sm transition-all active:scale-95 uppercase tracking-widest hover:border-red-600 flex items-center justify-center gap-2"
           >
             <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
             Exportar Excel
           </button>
        </div>
      </div>

      <div className="flex flex-col">
        {/* TAB: DASHBOARD (VISÃO GERAL) */}
        <AccordionHeader 
          tab="DASHBOARD" 
          title="Visão Geral" 
          subtitle="Ritmo e Performance da Unidade" 
          icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>} 
        />
        {activeTab === 'DASHBOARD' && (
          <div className="bg-gray-50 p-6 md:p-8 border-x-2 border-gray-100 animate-in slide-in-from-top-4 duration-500 space-y-6">
            
            <div className="flex justify-end">
              <button 
                onClick={() => storageService.exportGoalsToExcel(goals)}
                className="bg-white border-2 border-emerald-100 text-emerald-700 px-5 py-2.5 rounded-xl font-black text-[8px] shadow-sm transition-all hover:bg-emerald-50 uppercase tracking-widest flex items-center gap-2"
              >
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                Estratificar Métricas (Excel)
              </button>
            </div>

            {aiInsights && (
              <div className="bg-white p-6 md:p-8 rounded-[2rem] border-2 border-red-100 shadow-xl animate-in zoom-in duration-500 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-red-600/5 rounded-full -mr-12 -mt-12"></div>
                <div className="flex items-center gap-3 mb-5">
                  <span className="w-2 h-2 bg-red-600 rounded-full animate-ping"></span>
                  <h4 className="text-[9px] font-black text-red-600 uppercase tracking-[0.4em]">Relatório Estratégico IA</h4>
                </div>
                <div className="prose prose-sm max-w-none text-gray-900 font-bold leading-relaxed whitespace-pre-wrap text-xs md:text-sm">
                  {aiInsights}
                </div>
                <button onClick={() => setAiInsights(null)} className="mt-6 text-[8px] font-black text-gray-400 hover:text-red-600 uppercase tracking-widest">Ocultar</button>
              </div>
            )}

            {storeGoal && (
              <div className="space-y-6">
                {/* Métricas Principais - Grid Compacto */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-4 bg-gray-950 p-6 rounded-[2rem] text-white shadow-2xl relative overflow-hidden border border-gray-800">
                    <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest mb-1">Realizado Vendas</p>
                    <p className="text-2xl md:text-3xl font-black text-emerald-500 tracking-tighter leading-none">{formatCurrency(storeGoal.salesReached)}</p>
                    <div className="mt-4 flex items-center gap-3">
                      <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500" style={{ width: `${Math.min(storeGoal.salesPercent, 100)}%` }}></div>
                      </div>
                      <span className="text-[10px] font-black">{storeGoal.salesPercent}%</span>
                    </div>
                  </div>

                  <div className="md:col-span-8 grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="bg-white p-5 rounded-[1.5rem] border-2 border-gray-100 shadow-sm">
                      <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest mb-1">Meta Mensal</p>
                      <p className="text-lg font-black text-gray-950 tracking-tighter">{formatCurrency(storeGoal.salesGoal)}</p>
                    </div>
                    <div className="bg-white p-5 rounded-[1.5rem] border-2 border-gray-100 shadow-sm">
                      <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest mb-1">Média Atual</p>
                      <p className="text-lg font-black text-gray-950 tracking-tighter">{formatCurrency(storeGoal.currentDailyAverage)}</p>
                    </div>
                    <div className="bg-white p-5 rounded-[1.5rem] border-2 border-gray-100 shadow-sm">
                      <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest mb-1">Margem Total</p>
                      <p className="text-lg font-black text-emerald-600 tracking-tighter">{formatCurrency(storeGoal.marginReached)}</p>
                    </div>
                    <div className="bg-white p-5 rounded-[1.5rem] border-2 border-gray-100 shadow-sm">
                      <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest mb-1">Última Diária</p>
                      <p className="text-lg font-black text-red-600 tracking-tighter">{formatCurrency(storeGoal.lastDaily)}</p>
                    </div>
                  </div>
                </div>

                {/* Métricas Secundárias em linha fina */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                   <div className="bg-white px-5 py-4 rounded-[1.2rem] border-2 border-gray-100 flex flex-col justify-center">
                      <span className="text-[7px] font-black text-gray-400 uppercase tracking-widest">Desejado até hoje</span>
                      <span className="text-sm font-black text-gray-900">{formatCurrency(storeGoal.totalDesiredSoFar)}</span>
                   </div>
                   <div className="bg-white px-5 py-4 rounded-[1.2rem] border-2 border-gray-100 flex flex-col justify-center">
                      <span className="text-[7px] font-black text-gray-400 uppercase tracking-widest">Média Desejada</span>
                      <span className="text-sm font-black text-gray-900">{formatCurrency(storeGoal.desiredDaily)}</span>
                   </div>
                   <div className="bg-white px-5 py-4 rounded-[1.2rem] border-2 border-gray-100 flex flex-col justify-center">
                      <span className="text-[7px] font-black text-gray-400 uppercase tracking-widest">Dias Percorridos</span>
                      <span className="text-sm font-black text-gray-900">{storeGoal.daysElapsed} Úteis</span>
                   </div>
                   <div className="bg-white px-5 py-4 rounded-[1.2rem] border-2 border-gray-100 flex flex-col justify-center">
                      <span className="text-[7px] font-black text-gray-400 uppercase tracking-widest">Parcial de Vendas</span>
                      <span className="text-sm font-black text-amber-600">{storeGoal.partialPercent}%</span>
                   </div>
                   <div className={`px-5 py-4 rounded-[1.2rem] border-2 flex flex-col justify-center ${storeGoal.returns > 0 ? 'bg-red-50 border-red-100' : 'bg-white border-gray-100'}`}>
                      <span className={`text-[7px] font-black uppercase tracking-widest ${storeGoal.returns > 0 ? 'text-red-600' : 'text-gray-400'}`}>Devoluções</span>
                      <span className={`text-sm font-black ${storeGoal.returns > 0 ? 'text-red-700' : 'text-gray-900'}`}>{formatCurrency(storeGoal.returns)}</span>
                   </div>
                </div>

                {/* Gráfico Compacto */}
                <div className="bg-white p-6 md:p-10 rounded-[2.5rem] border-2 border-gray-100 shadow-sm">
                  <div className="flex justify-between items-center mb-8">
                    <h3 className="text-lg font-black text-gray-950 uppercase tracking-tighter">Performance da Equipe (%)</h3>
                    <div className="hidden md:flex items-center gap-4 text-[8px] font-black text-gray-400 uppercase tracking-widest">
                       <div className="flex items-center gap-2"><span className="w-2 h-2 bg-red-600 rounded-full"></span> Meta Mensal</div>
                       <div className="flex items-center gap-2"><span className="w-2 h-2 bg-gray-200 rounded-full"></span> Parcial Dia</div>
                    </div>
                  </div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={rankingData} layout="vertical" margin={{ left: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                        <XAxis type="number" domain={[0, 100]} hide />
                        <YAxis dataKey="name" type="category" width={80} fontSize={8} tick={{fontWeight: 900, fill: '#64748b'}} axisLine={false} tickLine={false} />
                        <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '15px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}} />
                        <Bar dataKey="atingimento" radius={[0, 8, 8, 0]} barSize={16}>
                          {rankingData.map((entry, index) => {
                            let color = '#dc2626';
                            if (entry.atingimento >= 100) color = '#10b981';
                            else if (entry.atingimento >= 96) color = '#f59e0b';
                            return <Cell key={`cell-${index}`} fill={color} />;
                          })}
                        </Bar>
                        <Bar dataKey="parcial" fill="#e2e8f0" radius={[0, 8, 8, 0]} barSize={8} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Ranking de Cards Compactos */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {individualGoals.map((goal, idx) => (
                    <IndividualGoalCard key={idx} goal={goal} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* --- DEMAIS ABAS (ACÓRDÃO) --- */}
        <AccordionHeader 
          tab="PEDIDOS" 
          title="Fila de Pedidos" 
          subtitle="Processamento e Logística" 
          badge={unviewedCount} 
          icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>} 
        />
        {activeTab === 'PEDIDOS' && (
          <div className="bg-white border-x-2 border-gray-100 animate-in slide-in-from-top-4 duration-500 overflow-hidden">
             {/* Conteúdo mantido conforme lógica anterior mas com ajustes de padding para compactação */}
             <div className="bg-gray-50 border-b border-gray-100 flex p-3 gap-2">
                <button onClick={() => setActiveRequestType('TRANSFERENCIA')} className={`flex-1 py-3 font-black text-[9px] uppercase tracking-widest rounded-xl transition-all ${activeRequestType === 'TRANSFERENCIA' ? 'bg-gray-950 text-white shadow-xl' : 'text-gray-400 hover:text-gray-600'}`}>Transferências</button>
                <button onClick={() => setActiveRequestType('ENCOMENDA')} className={`flex-1 py-3 font-black text-[9px] uppercase tracking-widest rounded-xl transition-all ${activeRequestType === 'ENCOMENDA' ? 'bg-red-600 text-white shadow-xl' : 'text-gray-400 hover:text-gray-600'}`}>Encomendas</button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-gray-50 text-[8px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3">Peça / Data</th>
                      <th className="px-6 py-3 text-center">Qtd</th>
                      <th className="px-6 py-3">Solicitante</th>
                      <th className="px-6 py-3 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {requests.filter(req => req.type === activeRequestType).map(req => (
                      <tr key={req.id} className="hover:bg-red-50/20 transition-colors">
                        <td className="px-6 py-4">
                           <span className="font-black text-gray-950 uppercase text-xs block">{req.partCode}</span>
                           <span className="text-[7px] font-black text-gray-400 uppercase tracking-widest mt-0.5">{new Date(req.createdAt).toLocaleString()}</span>
                        </td>
                        <td className="px-6 py-4 font-black text-gray-950 text-center text-xs">{req.quantity} UN</td>
                        <td className="px-6 py-4">
                           <span className="text-[9px] font-black text-gray-950 uppercase">{req.requesterName}</span>
                        </td>
                        <td className="px-6 py-4 text-right">
                           <select 
                            value={req.status} 
                            onChange={(e) => onUpdateStatus(req.id, e.target.value as any)}
                            className="bg-gray-100 border-none font-black text-[8px] uppercase rounded-lg px-3 py-1.5 outline-none focus:ring-1 focus:ring-red-600"
                           >
                              <option value="PENDING">🕒 Pendente</option>
                              <option value="ORDER_PLACED">📦 Pedido Feito</option>
                              <option value="PROCESSED">✅ Processado</option>
                              <option value="CANCELLED">🚫 Cancelado</option>
                           </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
          </div>
        )}

        <AccordionHeader 
          tab="USUARIOS" 
          title="Gestão de Time" 
          subtitle="Perfis, Acessos e Senhas" 
          icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>} 
        />
        {activeTab === 'USUARIOS' && (
          <div className="bg-white border-x-2 border-b-2 border-gray-100 rounded-b-[2.5rem] animate-in slide-in-from-top-4 duration-500 overflow-hidden">
             <div className="p-6 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
               <h4 className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{users.length} Colaboradores Registrados</h4>
               <button onClick={() => setIsCreatingUser(!isCreatingUser)} className="bg-red-600 text-white px-5 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest shadow-xl">
                 {isCreatingUser ? 'Fechar' : 'Novo Perfil'}
               </button>
             </div>

             {isCreatingUser && (
               <form onSubmit={handleCreateUser} className="p-6 bg-gray-900 animate-in slide-in-from-top-2 duration-300 grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-[7px] font-black text-gray-500 uppercase tracking-widest mb-1">Nome Completo</label>
                    <input type="text" required className="w-full bg-gray-800 border-none text-white p-2.5 rounded-lg font-black text-xs uppercase" value={newUser.fullName} onChange={(e) => setNewUser({...newUser, fullName: e.target.value.toUpperCase()})} />
                  </div>
                  <div>
                    <label className="block text-[7px] font-black text-gray-500 uppercase tracking-widest mb-1">Cargo</label>
                    <select className="w-full bg-gray-800 border-none text-white p-2.5 rounded-lg font-black text-xs" value={newUser.role} onChange={(e) => setNewUser({...newUser, role: e.target.value as UserRole})}>
                      <option value="VENDEDOR">VENDEDOR</option>
                      <option value="GESTOR">GESTOR</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[7px] font-black text-gray-500 uppercase tracking-widest mb-1">Senha Numérica</label>
                    <input type="password" required className="w-full bg-gray-800 border-none text-white p-2.5 rounded-lg font-black text-xs" value={newUser.password} onChange={(e) => setNewUser({...newUser, password: e.target.value})} />
                  </div>
                  <div className="flex items-end">
                    <button type="submit" className="w-full bg-red-600 text-white py-2.5 rounded-lg font-black text-[9px] uppercase tracking-widest">Adicionar</button>
                  </div>
               </form>
             )}

             <div className="overflow-x-auto">
                <table className="w-full text-left">
                   <tbody className="divide-y divide-gray-100">
                      {users.map(u => (
                        <tr key={u.id} className="hover:bg-gray-50">
                           <td className="px-6 py-4">
                              {editingUserId === u.id ? (
                                <input type="text" className="bg-white border border-red-100 p-2 rounded-lg font-black text-xs uppercase" value={editFormData.fullName} onChange={(e) => setEditFormData({...editFormData, fullName: e.target.value})} />
                              ) : (
                                <span className="font-black text-gray-950 uppercase text-xs">{u.fullName}</span>
                              )}
                           </td>
                           <td className="px-6 py-4">
                              {editingUserId === u.id ? (
                                <select className="bg-white border border-red-100 p-2 rounded-lg font-black text-[9px] uppercase" value={editFormData.role} onChange={(e) => setEditFormData({...editFormData, role: e.target.value as UserRole})}>
                                  <option value="VENDEDOR">VENDEDOR</option>
                                  <option value="GESTOR">GESTOR</option>
                                  <option value="ADMIN">ADMIN</option>
                                </select>
                              ) : (
                                <span className="text-[8px] font-black px-2.5 py-1 bg-gray-100 rounded-lg text-gray-500 uppercase">{u.role}</span>
                              )}
                           </td>
                           <td className="px-6 py-4 text-right space-x-2">
                              {editingUserId === u.id ? (
                                <button onClick={() => handleSaveEdit(u.id)} className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-[8px] font-black uppercase">Salvar</button>
                              ) : (
                                <button onClick={() => handleStartEdit(u)} className="text-gray-400 hover:text-red-600 px-2 py-1.5 text-[8px] font-black uppercase">Editar</button>
                              )}
                              <button onClick={() => handleDeleteUser(u.id, u.fullName)} className="text-gray-300 hover:text-red-600 px-2 py-1.5 text-[8px] font-black uppercase">Excluir</button>
                           </td>
                        </tr>
                      ))}
                   </tbody>
                </table>
             </div>
          </div>
        )}

        {isAdmin && (
          <>
            <AccordionHeader 
              tab="METAS" 
              title="Configuração" 
              subtitle="Sincronização de Dados e Visão IA" 
              icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>} 
            />
            {activeTab === 'METAS' && (
              <div className="bg-gray-50 p-6 md:p-12 border-x-2 border-gray-100 animate-in slide-in-from-top-4 duration-500">
                <div className="max-w-xl mx-auto bg-white p-8 md:p-12 rounded-[3.5rem] shadow-sm border-2 border-gray-100 text-center space-y-6">
                   <div className="w-20 h-20 bg-red-50 rounded-[2rem] flex items-center justify-center mx-auto text-red-600 relative">
                      {isImageProcessing || isImporting ? (
                        <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-full z-10">
                           <span className="w-10 h-10 border-4 border-red-200 border-t-red-600 rounded-full animate-spin"></span>
                        </div>
                      ) : (
                        <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                      )}
                   </div>
                   
                   <div>
                      <h3 className="text-xl font-black text-gray-950 uppercase tracking-tighter">
                        {isImageProcessing ? 'Processando Imagem...' : 'Atualizar Dashboard'}
                      </h3>
                      <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mt-1.5">Mantenha os objetivos do time sempre em dia</p>
                   </div>

                   <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <button 
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isImporting || isImageProcessing}
                        className="flex flex-col items-center justify-center p-5 border-2 border-gray-100 rounded-[1.5rem] hover:border-gray-950 hover:bg-gray-50 transition-all group disabled:opacity-50"
                      >
                         <svg className="w-6 h-6 text-gray-400 group-hover:text-gray-950 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                         <span className="text-[8px] font-black uppercase tracking-widest">Planilha Excel</span>
                         <input type="file" ref={fileInputRef} accept=".csv, .xlsx, .xls" className="hidden" onChange={handleImportGoals} />
                      </button>

                      <button 
                        onClick={() => imageInputRef.current?.click()}
                        disabled={isImporting || isImageProcessing}
                        className="flex flex-col items-center justify-center p-5 border-2 border-red-50 rounded-[1.5rem] hover:border-red-600 hover:bg-red-50 transition-all group disabled:opacity-50"
                      >
                         <svg className="w-6 h-6 text-red-200 group-hover:text-red-600 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                         <span className="text-[8px] font-black uppercase tracking-widest text-red-600">Scan Planilha IA</span>
                         <input type="file" ref={imageInputRef} accept="image/*" capture="environment" className="hidden" onChange={handleImageAnalysis} />
                      </button>
                   </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ManagerPanel;
