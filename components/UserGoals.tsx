
import React, { useMemo } from 'react';
import { User, UserGoal } from '../types';
import { storageService } from '../services/storageService';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

interface UserGoalsProps {
  user: User;
}

const UserGoals: React.FC<UserGoalsProps> = ({ user }) => {
  const goal = useMemo(() => storageService.getGoalForUser(user.fullName), [user.fullName]);
  const storeGoal = useMemo(() => storageService.getGoalForUser('TOTAL'), []);

  if (!goal) {
    return (
      <div className="max-w-2xl mx-auto mt-12 bg-white p-12 rounded-[2.5rem] border-2 border-dashed border-gray-200 text-center animate-in fade-in zoom-in duration-500">
        <div className="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
          <svg className="w-10 h-10 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <h3 className="text-gray-900 font-black uppercase text-sm tracking-widest mb-2">DADOS EM PROCESSAMENTO</h3>
        <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest">OLÁ, {user.fullName}! AGUARDE A ATUALIZAÇÃO DO GESTOR PARA VER SUAS METAS.</p>
      </div>
    );
  }

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 }).format(val);
  };

  const getAchievementColor = (percent: number) => {
    if (percent >= 100) return '#10b981'; // Verde
    if (percent >= 96) return '#f59e0b';  // Amarelo
    return '#dc2626'; // Vermelho
  };

  const salesData = [
    { value: goal.salesReached },
    { value: Math.max(0, goal.salesGoal - goal.salesReached) }
  ];

  const chartColor = getAchievementColor(goal.salesPercent);

  return (
    <div className="max-w-7xl mx-auto space-y-12 animate-in slide-in-from-bottom-6 duration-700 pb-16">
      
      {/* --- SEÇÃO 1: MÉTRICAS COLETIVAS (LOJA) --- */}
      {storeGoal && (
        <div className="space-y-6">
          <div className="flex items-center gap-4 px-2">
            <div className="w-2 h-8 bg-red-600 rounded-full"></div>
            <h3 className="text-xl font-black text-gray-900 uppercase tracking-tighter">Performance Geral da Unidade (Coletiva)</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="bg-gray-900 p-6 rounded-3xl text-white shadow-lg border border-gray-800">
              <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-1">Última Diária</p>
              <p className="text-2xl font-black text-red-500 tracking-tighter">{formatCurrency(storeGoal.lastDaily)}</p>
            </div>
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
              <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Diária Desejada</p>
              <p className="text-2xl font-black text-gray-900 tracking-tighter">{formatCurrency(storeGoal.desiredDaily)}</p>
            </div>
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
              <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Média Diária Atual</p>
              <p className="text-2xl font-black text-gray-900 tracking-tighter">{formatCurrency(storeGoal.currentDailyAverage)}</p>
            </div>
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
              <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Dias Úteis Percorridos</p>
              <p className="text-2xl font-black text-gray-900 tracking-tighter">{storeGoal.daysElapsed} Dias</p>
            </div>
            <div className="bg-gray-950 p-6 rounded-3xl text-white shadow-xl lg:col-span-1">
              <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Objetivo Total Mensal</p>
              <p className="text-2xl font-black text-emerald-500 tracking-tighter">{formatCurrency(storeGoal.salesGoal)}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
              <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Desejado até o Momento</p>
              <p className="text-xl font-black text-gray-900 tracking-tighter">{formatCurrency(storeGoal.totalDesiredSoFar)}</p>
            </div>
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
              <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Vendas Realizadas</p>
              <p className="text-xl font-black text-red-600 tracking-tighter">{formatCurrency(storeGoal.salesReached)}</p>
            </div>
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
              <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">% Atingido Total</p>
              <p className="text-xl font-black text-gray-900 tracking-tighter">{storeGoal.salesPercent}%</p>
            </div>
            <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100">
              <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest mb-1">Margem Total</p>
              <p className="text-xl font-black text-emerald-700 tracking-tighter">{formatCurrency(storeGoal.marginReached)}</p>
            </div>
            <div className={`p-6 rounded-3xl border ${storeGoal.returns > 0 ? 'bg-red-50 border-red-200 shadow-lg shadow-red-100' : 'bg-gray-50 border-gray-100'}`}>
              <p className={`text-[9px] font-black uppercase tracking-widest mb-1 ${storeGoal.returns > 0 ? 'text-red-600' : 'text-gray-400'}`}>Total Devoluções Loja</p>
              <p className={`text-xl font-black tracking-tighter ${storeGoal.returns > 0 ? 'text-red-700' : 'text-gray-400'}`}>{formatCurrency(storeGoal.returns)}</p>
            </div>
          </div>
        </div>
      )}

      <hr className="border-gray-100" />

      {/* --- SEÇÃO 2: MÉTRICAS INDIVIDUAIS (VENDEDOR) --- */}
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 px-2">
          <div className="flex items-center gap-4">
            <div className="w-2 h-8 bg-gray-950 rounded-full"></div>
            <h3 className="text-xl font-black text-gray-900 uppercase tracking-tighter">Meu Scorecard Individual</h3>
          </div>
          <div className="bg-gray-100 px-4 py-2 rounded-xl text-center">
             <span className="text-[8px] font-black text-gray-400 uppercase tracking-widest block">Consultor</span>
             <span className="text-xs font-black text-gray-950 uppercase">{user.fullName}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          <div className="lg:col-span-4 bg-white p-10 rounded-[3.5rem] shadow-2xl border-2 border-gray-50 flex flex-col items-center justify-center relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 bg-gray-950 text-white text-center py-3 font-black text-[10px] uppercase tracking-[0.3em]">
              % Atingimento Total de Vendas
            </div>
            
            <div className="relative w-64 h-64 mt-6">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={salesData} innerRadius={85} outerRadius={110} paddingAngle={5} dataKey="value" startAngle={90} endAngle={-270}>
                    <Cell fill={chartColor} />
                    <Cell fill="#f1f5f9" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-5xl font-black text-gray-950 tracking-tighter">{goal.salesPercent}%</span>
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">Status Meta Mensal</span>
              </div>
            </div>
            
            <div className={`mt-8 w-full p-4 rounded-3xl text-center border-2 transition-colors ${goal.salesPercent >= 100 ? 'bg-emerald-50 border-emerald-100' : goal.salesPercent >= 96 ? 'bg-amber-50 border-amber-100' : 'bg-red-50 border-red-100'}`}>
               <p className={`text-[11px] font-black uppercase tracking-widest ${goal.salesPercent >= 100 ? 'text-emerald-700' : goal.salesPercent >= 96 ? 'text-amber-700' : 'text-red-700'}`}>
                  {goal.salesPercent >= 100 ? 'META CONCLUÍDA! 🏆' : goal.salesPercent >= 96 ? 'ZONA DE ATENÇÃO ⚠️' : 'FALTA EMPENHO 📈'}
               </p>
            </div>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* NOVO CARD: TOTAL VENDIDO */}
            <div className="bg-gray-950 p-8 rounded-[2.5rem] shadow-2xl relative group overflow-hidden md:col-span-2 border border-gray-800">
              <div className="absolute top-0 left-0 w-2 h-full bg-emerald-500"></div>
              <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Total Vendido até o Momento</p>
              <p className="text-5xl font-black text-emerald-500 tracking-tighter">{formatCurrency(goal.salesReached)}</p>
              <div className="mt-4 flex items-center gap-2">
                <div className="flex-1 h-1 bg-gray-800 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500" style={{ width: `${Math.min(goal.salesPercent, 100)}%` }}></div>
                </div>
                <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{goal.salesPercent}% DA META</span>
              </div>
            </div>

            <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border-2 border-gray-100 relative group overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-gray-200 group-hover:bg-red-600 transition-colors"></div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Objetivo Vendas Individual</p>
              <p className="text-4xl font-black text-gray-950 tracking-tighter">{formatCurrency(goal.salesGoal)}</p>
            </div>

            <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border-2 border-gray-100 relative group overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-gray-200 group-hover:bg-red-600 transition-colors"></div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Média Diária Desejada</p>
              <p className="text-4xl font-black text-gray-950 tracking-tighter">{formatCurrency(goal.desiredDaily)}</p>
            </div>

            <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border-2 border-gray-100 relative group overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-gray-200 group-hover:bg-red-600 transition-colors"></div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Parcial Desejada até Hoje</p>
              <p className="text-4xl font-black text-gray-950 tracking-tighter">{formatCurrency(goal.totalDesiredSoFar)}</p>
            </div>

            <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border-2 border-gray-100 relative group overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-gray-200 group-hover:bg-red-600 transition-colors"></div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">% de Vendas até o Momento</p>
              <div className="flex items-center gap-4">
                <p className="text-4xl font-black text-gray-950 tracking-tighter">{goal.partialPercent}%</p>
                <div className="flex-1 h-2 bg-gray-50 rounded-full overflow-hidden">
                  <div className="h-full bg-red-600" style={{ width: `${Math.min(goal.partialPercent, 100)}%` }}></div>
                </div>
              </div>
            </div>

            <div className="bg-emerald-50 p-8 rounded-[2.5rem] shadow-sm border-2 border-emerald-100 relative group overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-emerald-200 group-hover:bg-emerald-500 transition-colors"></div>
              <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-2">Realizado Margem Individual</p>
              <p className="text-4xl font-black text-emerald-700 tracking-tighter">{formatCurrency(goal.marginReached)}</p>
            </div>

            <div className={`p-8 rounded-[2.5rem] shadow-xl border-2 relative group overflow-hidden transition-all duration-500 ${goal.returns > 0 ? 'bg-red-50 border-red-600' : 'bg-white border-gray-100'}`}>
              <div className={`absolute top-0 left-0 w-1 h-full transition-colors ${goal.returns > 0 ? 'bg-red-600' : 'bg-gray-200'}`}></div>
              <p className={`text-[10px] font-black uppercase tracking-widest mb-2 ${goal.returns > 0 ? 'text-red-600' : 'text-gray-400'}`}>Devoluções Individual</p>
              <div className="flex items-baseline gap-4">
                <p className={`text-4xl font-black tracking-tighter ${goal.returns > 0 ? 'text-red-700' : 'text-gray-950'}`}>{formatCurrency(goal.returns)}</p>
                {goal.returns > 0 && (
                  <div className="flex flex-col">
                    <span className="text-[8px] font-black bg-red-600 text-white px-2 py-0.5 rounded-full animate-pulse uppercase tracking-widest">Ação Necessária</span>
                  </div>
                )}
              </div>
              <p className={`mt-4 text-[9px] font-bold uppercase ${goal.returns > 0 ? 'text-red-500' : 'text-gray-300'}`}>
                {goal.returns > 0 ? 'Atenção: O valor de devoluções impacta diretamente sua meta líquida.' : 'Qualidade de venda excelente. Nenhuma devolução registrada.'}
              </p>
            </div>

          </div>
        </div>
      </div>

      <div className="pt-8 border-t border-gray-100 flex flex-col items-center gap-2">
        <p className="text-gray-900 text-[10px] font-black uppercase tracking-[0.5em] italic">Controle 47rl • Honda - The Power of Dreams</p>
        <span className="text-[8px] font-black text-gray-300 uppercase tracking-widest">Atualizado em: {new Date(goal.lastUpdate).toLocaleString('pt-BR')}</span>
      </div>
    </div>
  );
};

export default UserGoals;
