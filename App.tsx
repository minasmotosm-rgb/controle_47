
import React, { useState, useEffect, useMemo } from 'react';
import { User, PartRequest, RequestType, CartItem } from './types';
import { storageService } from './services/storageService';
import Layout from './components/Layout';
import AuthForm from './components/AuthForm';
import RequestForm from './components/RequestForm';
import ManagerPanel from './components/ManagerPanel';
import PartShelf from './components/PartShelf';
import UserGoals from './components/UserGoals';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [requests, setRequests] = useState<PartRequest[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [activeTab, setActiveTab] = useState<RequestType | 'MANAGER' | 'METAS' | 'HISTORICO'>('TRANSFERENCIA');
  const [isInitializing, setIsInitializing] = useState(true);

  const isOperatingHours = useMemo(() => {
    try {
      const now = new Date();
      const brasiliaTime = new Date(now.toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
      const hours = brasiliaTime.getHours();
      const minutes = brasiliaTime.getMinutes();
      const currentTimeInMinutes = hours * 60 + minutes;

      const start = 8 * 60; // 08:00
      const end = 17 * 60 + 10; // 17:10

      return currentTimeInMinutes >= start && currentTimeInMinutes <= end;
    } catch (e) {
      const hours = new Date().getHours();
      return hours >= 8 && hours < 17;
    }
  }, []);

  useEffect(() => {
    const user = storageService.getUser();
    const storedRequests = storageService.getRequests();
    if (user) setCurrentUser(user);
    setRequests(storedRequests);
    setIsInitializing(false);
  }, []);

  useEffect(() => {
    setCartItems([]);
  }, [activeTab]);

  const unviewedCount = useMemo(() => {
    if (currentUser?.role !== 'ADMIN' && currentUser?.role !== 'GESTOR') return 0;
    return requests.filter(req => req.status === 'PENDING' && req.viewedByManager === false).length;
  }, [requests, currentUser]);

  const handleLogin = (user: User) => {
    storageService.saveSession(user);
    setCurrentUser(user);
    if (user.role === 'ADMIN' || user.role === 'GESTOR') {
      setActiveTab('MANAGER');
    }
  };

  const handleLogout = () => {
    storageService.logout();
    setCurrentUser(null);
    setActiveTab('TRANSFERENCIA');
    setCartItems([]);
  };

  const handleTabChange = (tab: RequestType | 'MANAGER' | 'METAS' | 'HISTORICO') => {
    setActiveTab(tab);
  };

  const handleAddToCart = (item: CartItem) => {
    if (!isOperatingHours && currentUser?.role === 'VENDEDOR') {
      alert("O SISTEMA SÓ ACEITA PEDIDOS DAS 08:00 ÀS 17:10.");
      return;
    }
    setCartItems(prev => {
      const existing = prev.find(i => i.partCode === item.partCode && i.targetUnit === item.targetUnit);
      if (existing) {
        return prev.map(i => (i.partCode === item.partCode && i.targetUnit === item.targetUnit) ? { ...i, quantity: i.quantity + item.quantity } : i);
      }
      return [...prev, item];
    });
  };

  const handleRemoveFromCart = (id: string) => {
    setCartItems(prev => prev.filter(i => i.id !== id));
  };

  const handleUpdateCartQuantity = (id: string, quantity: number) => {
    setCartItems(prev => prev.map(i => i.id === id ? { ...i, quantity } : i));
  };

  const handleSubmitCart = () => {
    if (!currentUser || cartItems.length === 0) return;

    if (!isOperatingHours && currentUser.role === 'VENDEDOR') {
      alert("ERRO: SISTEMA FORA DO HORÁRIO DE OPERAÇÃO (08:00 ÀS 17:10).");
      return;
    }

    const newRequests: PartRequest[] = cartItems.map(item => ({
      id: crypto.randomUUID(),
      type: activeTab as RequestType,
      partCode: item.partCode.toUpperCase(),
      quantity: item.quantity,
      targetUnit: item.targetUnit?.toUpperCase(),
      requesterName: currentUser.fullName.toUpperCase(),
      userId: currentUser.id,
      createdAt: new Date().toISOString(),
      status: 'PENDING',
      viewedByManager: false
    }));

    newRequests.forEach(req => storageService.saveRequest(req));
    const updatedRequests = storageService.getRequests();
    setRequests(updatedRequests);
    setCartItems([]);
    alert(`${newRequests.length} SOLICITAÇÕES ENVIADAS COM SUCESSO!`);
  };

  const handleUpdateStatus = (id: string, status: PartRequest['status']) => {
    const updated = storageService.updateRequestStatus(id, status);
    setRequests(updated);
  };

  const handleMarkAsViewed = () => {
    const updated = storageService.markRequestsAsViewed();
    setRequests(updated);
  };

  if (isInitializing) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-12 h-12 border-4 border-red-200 border-t-red-600 rounded-full animate-spin"></div>
    </div>
  );

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
        <AuthForm onRegister={handleLogin} />
      </div>
    );
  }

  return (
    <Layout 
      user={currentUser} 
      onLogout={handleLogout} 
      activeTab={activeTab} 
      onTabChange={handleTabChange}
      unviewedCount={unviewedCount}
    >
      <div className="max-w-4xl mx-auto">
        {(activeTab === 'TRANSFERENCIA' || activeTab === 'ENCOMENDA') && (
          <div className="animate-in slide-in-from-bottom-4 duration-500 space-y-4">
             <RequestForm 
                type={activeTab as RequestType} 
                user={currentUser} 
                onAdd={handleAddToCart}
                isOperatingHours={isOperatingHours}
              />
              <PartShelf 
                items={cartItems}
                type={activeTab as RequestType}
                onRemove={handleRemoveFromCart}
                onUpdateQuantity={handleUpdateCartQuantity}
                onSubmit={handleSubmitCart}
                isOperatingHours={isOperatingHours}
                userRole={currentUser.role}
              />
          </div>
        )}

        {activeTab === 'HISTORICO' && currentUser.role !== 'TERCEIROS' && (
          <UserHistory requests={requests} userId={currentUser.id} userName={currentUser.fullName} />
        )}

        {activeTab === 'METAS' && currentUser.role !== 'TERCEIROS' && (
          <UserGoals user={currentUser} />
        )}

        {activeTab === 'MANAGER' && (currentUser.role === 'ADMIN' || currentUser.role === 'GESTOR') && (
          <ManagerPanel 
            user={currentUser}
            requests={requests} 
            unviewedCount={unviewedCount}
            onUpdateStatus={handleUpdateStatus} 
            onMarkViewed={handleMarkAsViewed}
          />
        )}
      </div>
    </Layout>
  );
};

const UserHistory: React.FC<{ requests: PartRequest[], userId: string, userName: string }> = ({ requests, userId, userName }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | RequestType>('ALL');

  const filteredHistory = useMemo(() => {
    const fifteenDaysAgo = new Date();
    fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);

    return requests
      .filter(r => r.userId === userId)
      .filter(r => new Date(r.createdAt) >= fifteenDaysAgo)
      .filter(r => filterType === 'ALL' || r.type === filterType)
      .filter(r => r.partCode.toLowerCase().includes(searchTerm.toLowerCase()))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [requests, userId, filterType, searchTerm]);

  const handleExport = () => {
    storageService.exportRequestsToExcel(filteredHistory, `HISTORICO_${userName.replace(/\s+/g, '_')}`);
  };

  const getStatusDisplay = (status: PartRequest['status']) => {
    switch (status) {
      case 'PENDING': return { label: 'PENDENTE', classes: 'bg-yellow-50 text-yellow-700 border-yellow-200' };
      case 'ORDER_PLACED': return { label: 'PEDIDO REALIZADO', classes: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'PROCESSED': return { label: 'PROCESSADO', classes: 'bg-green-50 text-green-700 border-green-200' };
      case 'OUT_OF_LINE': return { label: 'FORA DE LINHA', classes: 'bg-purple-50 text-purple-700 border-purple-200' };
      case 'FALSE_STOCK': return { label: 'ESTOQUE FALSO', classes: 'bg-pink-50 text-pink-700 border-pink-200' };
      case 'CANCELLED': return { label: 'CANCELADO', classes: 'bg-gray-50 text-gray-500 border-gray-200' };
      default: return { label: (status as string).toUpperCase(), classes: 'bg-gray-50 text-gray-500 border-gray-200' };
    }
  };

  const hasAnyRecordsInPeriod = useMemo(() => {
    const fifteenDaysAgo = new Date();
    fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);
    return requests.some(r => r.userId === userId && new Date(r.createdAt) >= fifteenDaysAgo);
  }, [requests, userId]);

  if (!hasAnyRecordsInPeriod) return (
    <div className="mt-12 text-center p-16 bg-white rounded-[2.5rem] border-2 border-dashed border-gray-200 animate-in zoom-in duration-500">
      <div className="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center mx-auto mb-6 text-gray-300">
        <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <p className="text-gray-900 font-black uppercase text-sm tracking-widest mb-2">Nenhum pedido recente</p>
      <p className="text-gray-400 font-bold uppercase text-[10px] tracking-tight">Você não realizou solicitações nos últimos 15 dias.</p>
    </div>
  );

  return (
    <div className="animate-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col gap-6 mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-2 h-10 bg-red-600 rounded-full"></div>
            <div>
              <h2 className="text-2xl font-black text-gray-950 uppercase tracking-tight">Meu Histórico</h2>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Acompanhe suas solicitações dos últimos 15 dias</p>
            </div>
          </div>
          <button 
            onClick={handleExport}
            disabled={filteredHistory.length === 0}
            className="bg-gray-950 hover:bg-black text-white px-6 py-3 rounded-2xl font-black text-[10px] shadow-xl transition-all active:scale-95 uppercase tracking-widest flex items-center gap-2 disabled:opacity-50"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Estratificar Excel
          </button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-8 relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="PESQUISAR CÓDIGO DA PEÇA..."
              className="block w-full pl-12 pr-4 py-4 bg-white border-2 border-gray-200 rounded-2xl text-xs font-black text-black uppercase tracking-widest focus:ring-4 focus:ring-red-50 focus:border-red-600 outline-none transition-all placeholder-gray-400"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="md:col-span-4">
            <select
              className="w-full h-full px-4 py-4 bg-white border-2 border-gray-200 rounded-2xl text-[10px] font-black text-gray-900 uppercase tracking-widest outline-none focus:border-red-600 cursor-pointer appearance-none transition-all"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as any)}
            >
              <option value="ALL">TODOS OS TIPOS</option>
              <option value="TRANSFERENCIA">TRANSFERÊNCIAS</option>
              <option value="ENCOMENDA">ENCOMENDAS</option>
            </select>
          </div>
        </div>
      </div>
      
      <div className="space-y-4">
        {filteredHistory.length === 0 ? (
          <div className="bg-white p-16 rounded-[2.5rem] border-2 border-dashed border-gray-100 text-center">
            <p className="text-gray-400 font-black uppercase text-[10px] tracking-widest">Nenhum resultado para os filtros aplicados</p>
          </div>
        ) : (
          filteredHistory.map(req => {
            const statusInfo = getStatusDisplay(req.status);
            return (
              <div key={req.id} className="bg-white p-6 rounded-3xl border-2 border-gray-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-red-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-3 mb-2">
                    <span className={`text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest ${req.type === 'TRANSFERENCIA' ? 'bg-orange-100 text-orange-700' : 'bg-red-100 text-red-700'}`}>
                      {req.type === 'TRANSFERENCIA' ? 'TRANSFERÊNCIA' : 'ENCOMENDA'}
                    </span>
                    <span className="font-black text-gray-950 text-xl tracking-tighter uppercase">{req.partCode}</span>
                    {req.targetUnit && (
                      <span className="text-[10px] font-black text-white bg-orange-600 px-3 py-1 rounded-lg uppercase shadow-sm">
                        PARA: {req.targetUnit.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[10px] font-black text-gray-400 uppercase tracking-widest">
                    <span className="flex items-center gap-2">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      {new Date(req.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }).toUpperCase()}
                    </span>
                    <span className="flex items-center gap-2">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                      </svg>
                      {req.quantity} UNIDADES
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-0 pt-4 sm:pt-0">
                  <span className={`text-[10px] font-black px-6 py-3 rounded-2xl border-2 tracking-widest uppercase transition-all shadow-sm ${statusInfo.classes}`}>
                    {statusInfo.label}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
      
      <div className="mt-12 flex flex-col items-center gap-2">
        <p className="text-[10px] font-black text-gray-300 uppercase tracking-[0.4em]">
          FIM DO HISTÓRICO RECENTE
        </p>
        <div className="w-12 h-1 bg-gray-100 rounded-full"></div>
      </div>
    </div>
  );
};

export default App;
