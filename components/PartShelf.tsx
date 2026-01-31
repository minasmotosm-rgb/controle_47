
import React from 'react';
import { CartItem, RequestType, UserRole } from '../types';

interface PartShelfProps {
  items: CartItem[];
  type: RequestType;
  onRemove: (id: string) => void;
  onUpdateQuantity: (id: string, qty: number) => void;
  onSubmit: () => void;
  isOperatingHours: boolean;
  userRole?: UserRole;
}

const PartShelf: React.FC<PartShelfProps> = ({ items, type, onRemove, onUpdateQuantity, onSubmit, isOperatingHours, userRole }) => {
  // Fix: Changed 'MANAGER' to 'ADMIN' to match UserRole type and application logic
  const isDisabled = !isOperatingHours && userRole !== 'ADMIN';

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto bg-gray-100 border-2 border-dashed border-gray-400 p-8 rounded-b-2xl text-center shadow-inner">
        <p className="text-gray-600 font-bold uppercase tracking-tight">Sua lista está vazia. Adicione peças acima.</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto bg-white border-2 border-gray-200 border-t-0 rounded-b-2xl shadow-lg overflow-hidden animate-in fade-in slide-in-from-top-2 duration-300">
      <div className="bg-gray-100 px-6 py-4 border-y border-gray-200 flex justify-between items-center">
        <h3 className="text-xs font-black text-gray-950 uppercase tracking-widest">Itens na Lista ({items.length})</h3>
      </div>
      
      <div className="divide-y-2 divide-gray-100">
        {items.map((item) => (
          <div key={item.id} className={`px-6 py-5 flex items-center justify-between group hover:bg-gray-50 transition-colors ${isDisabled ? 'grayscale' : ''}`}>
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <span className="block font-black text-gray-950 tracking-tighter text-lg">{item.partCode}</span>
                {item.targetUnit && (
                  <span className="text-xs font-black bg-orange-600 text-white px-2 py-0.5 rounded shadow-sm">
                    {item.targetUnit}
                  </span>
                )}
              </div>
              <span className="text-xs text-gray-500 font-bold uppercase">Peça original Honda</span>
            </div>
            
            <div className="flex items-center gap-8">
              {!isDisabled && (
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => onUpdateQuantity(item.id, Math.max(1, item.quantity - 1))}
                    className="w-10 h-10 rounded-xl border-2 border-gray-400 flex items-center justify-center hover:bg-gray-900 hover:text-white hover:border-gray-900 transition-all font-black text-xl shadow-sm active:scale-90"
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-black text-gray-950 text-lg">{item.quantity}</span>
                  <button 
                    onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                    className="w-10 h-10 rounded-xl border-2 border-gray-400 flex items-center justify-center hover:bg-gray-900 hover:text-white hover:border-gray-900 transition-all font-black text-xl shadow-sm active:scale-90"
                  >
                    +
                  </button>
                </div>
              )}

              <button 
                onClick={() => onRemove(item.id)}
                className="text-gray-400 hover:text-red-700 transition-all p-2 rounded-lg hover:bg-red-50 group-hover:text-gray-600"
                title="Remover item"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="p-8 bg-gray-50 border-t-2 border-gray-100">
        <button
          onClick={onSubmit}
          disabled={isDisabled}
          className={`w-full py-5 rounded-xl font-black text-white shadow-xl transition-all text-lg uppercase tracking-widest ${
            isDisabled 
              ? 'bg-gray-400 cursor-not-allowed shadow-none' 
              : (type === 'TRANSFERENCIA' ? 'bg-orange-600 hover:bg-orange-700 shadow-orange-100 active:scale-[0.98]' : 'bg-red-600 hover:bg-red-700 shadow-red-100 active:scale-[0.98]')
          }`}
        >
          {isDisabled 
            ? 'SISTEMA FECHADO (08:00 ÀS 17:10)' 
            : `Confirmar e Solicitar ${items.length} Peça(s)`
          }
        </button>
        <p className="text-center text-[11px] text-gray-600 mt-4 uppercase tracking-[0.2em] font-black">
          {isDisabled 
            ? 'OS PEDIDOS SERÃO LIBERADOS NO PRÓXIMO HORÁRIO COMERCIAL'
            : 'Ao clicar, os dados serão enviados para o banco de dados'
          }
        </p>
      </div>
    </div>
  );
};

export default PartShelf;
