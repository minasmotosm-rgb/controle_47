
import React, { useState } from 'react';
import { RequestType, User, CartItem } from '../types';

interface RequestFormProps {
  type: RequestType;
  user: User;
  onAdd: (item: CartItem) => void;
  isOperatingHours: boolean;
}

const UNITS = ['MMM', 'MMB', 'MMP', 'MMV', 'MML', 'MBH'];

const RequestForm: React.FC<RequestFormProps> = ({ type, user, onAdd, isOperatingHours }) => {
  const [formData, setFormData] = useState({
    partCode: '',
    quantity: 1,
    targetUnit: type === 'TRANSFERENCIA' ? UNITS[0] : ''
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    // Fix: Changed 'MANAGER' to 'ADMIN' to match UserRole type and application logic
    if (!isOperatingHours && user.role !== 'ADMIN') return;
    if (!formData.partCode || formData.quantity < 1) return;
    if (type === 'TRANSFERENCIA' && !formData.targetUnit) return;
    
    onAdd({
      id: crypto.randomUUID(),
      partCode: formData.partCode.toUpperCase(),
      quantity: formData.quantity,
      targetUnit: type === 'TRANSFERENCIA' ? formData.targetUnit.toUpperCase() : undefined
    });
    
    setFormData({ ...formData, partCode: '', quantity: 1 });
  };

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, partCode: e.target.value.toUpperCase() });
  };

  // Fix: Changed 'MANAGER' to 'ADMIN' to match UserRole type and application logic
  const isDisabled = !isOperatingHours && user.role !== 'ADMIN';
  
  const inputClasses = `w-full px-4 py-3 bg-white border-2 border-red-600 rounded-xl focus:ring-4 outline-none font-black uppercase transition-all ${isDisabled ? 'opacity-50 border-gray-300 text-gray-400 cursor-not-allowed' : 'text-black focus:ring-red-100 placeholder-gray-400'}`;

  return (
    <div className={`max-w-2xl mx-auto bg-white p-6 md:p-8 rounded-t-2xl border-2 border-gray-200 border-b-0 shadow-sm relative transition-all ${isDisabled ? 'opacity-80' : ''}`}>
      
      {isDisabled && (
        <div className="absolute inset-x-0 -top-4 flex justify-center z-10">
          <span className="bg-red-600 text-white px-6 py-2 rounded-full font-black text-[10px] uppercase tracking-[0.2em] shadow-xl animate-bounce border-2 border-white">
            SISTEMA FECHADO: 08:00 ÀS 17:10
          </span>
        </div>
      )}

      <div className="flex items-center gap-3 mb-6">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center border-2 ${isDisabled ? 'bg-gray-100 text-gray-400 border-gray-200' : (type === 'TRANSFERENCIA' ? 'bg-orange-50 text-orange-700 border-orange-200' : 'bg-red-50 text-red-700 border-red-200')}`}>
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            {type === 'TRANSFERENCIA' ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            )}
          </svg>
        </div>
        <div>
          <h2 className={`text-xl font-black tracking-tight uppercase ${isDisabled ? 'text-gray-400' : 'text-gray-950'}`}>
            {type === 'TRANSFERENCIA' ? 'TRANSFERÊNCIA DE PEÇAS' : 'ENCOMENDAS HONDA'}
          </h2>
          <p className="text-sm font-semibold text-gray-600 uppercase">
            {isDisabled ? 'PEDIDOS NÃO SÃO ACEITOS NO MOMENTO' : 'ADICIONE AS PEÇAS À SUA LISTA ANTES DE SOLICITAR'}
          </p>
        </div>
      </div>

      <form onSubmit={handleAdd} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className={`${type === 'TRANSFERENCIA' ? 'md:col-span-5' : 'md:col-span-7'}`}>
            <label className="block text-sm font-bold text-gray-900 mb-1 uppercase">CÓDIGO DA PEÇA</label>
            <input
              type="text"
              required
              disabled={isDisabled}
              placeholder="EX: 12345-ABC-000"
              className={inputClasses}
              value={formData.partCode}
              onChange={handleCodeChange}
            />
          </div>

          {type === 'TRANSFERENCIA' && (
            <div className="md:col-span-3">
              <label className="block text-sm font-black text-gray-950 mb-1 uppercase tracking-tight">UNIDADE</label>
              <div className="relative">
                <select
                  required
                  disabled={isDisabled}
                  className={inputClasses + " cursor-pointer appearance-none"}
                  value={formData.targetUnit}
                  onChange={e => setFormData({ ...formData, targetUnit: e.target.value.toUpperCase() })}
                >
                  {UNITS.map(unit => (
                    <option key={unit} value={unit} className="font-bold text-black uppercase">{unit}</option>
                  ))}
                </select>
                <div className={`pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 ${isDisabled ? 'text-gray-300' : 'text-red-600'}`}>
                  <svg className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>
            </div>
          )}

          <div className="md:col-span-2">
            <label className="block text-sm font-bold text-gray-900 mb-1 uppercase">QTD</label>
            <input
              type="number"
              min="1"
              required
              disabled={isDisabled}
              className={inputClasses}
              value={formData.quantity}
              onChange={e => setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })}
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={isDisabled}
              className={`w-full py-4 rounded-xl font-black text-white shadow-lg transition-all uppercase tracking-wider ${isDisabled ? 'bg-gray-300 cursor-not-allowed' : (type === 'TRANSFERENCIA' ? 'bg-orange-600 hover:bg-orange-700 active:scale-95' : 'bg-red-600 hover:bg-red-700 active:scale-95')}`}
            >
              ADD
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default RequestForm;
