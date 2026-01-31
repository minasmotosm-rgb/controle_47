
import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { storageService } from '../services/storageService';
import Logo from './Logo';

interface AuthFormProps {
  onRegister: (user: User) => void;
}

const AuthForm: React.FC<AuthFormProps> = ({ onRegister }) => {
  const [needsRegistration, setNeedsRegistration] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    password: '',
    cpf: '',
    whatsapp: '',
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const remembered = storageService.getRememberedLogin();
    if (remembered) {
      setFormData(prev => ({
        ...prev,
        fullName: remembered.fullName || '',
        password: remembered.password || ''
      }));
    }
  }, []);

  const validateLoginFields = () => {
    const upperName = formData.fullName.trim().toUpperCase();
    
    if (!upperName) {
      return 'POR FAVOR, INSIRA SEU NOME.';
    }

    const passwordRegex = /^[0-9]{1,6}$/;
    if (!formData.password || !passwordRegex.test(formData.password)) {
      return 'A SENHA DEVE CONTER NO MÁXIMO 6 NÚMEROS.';
    }

    return null;
  };

  const validateRegistrationFields = () => {
    const phoneRegex = /^[0-9]{11}$/;
    if (!formData.whatsapp || !phoneRegex.test(formData.whatsapp)) {
      return 'O TELEFONE DEVE TER EXATAMENTE 11 NÚMEROS (DDD+CELULAR).';
    }
    if (!formData.cpf) return 'PREENCHA O CPF PARA COMPLETAR O CADASTRO.';
    return null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const loginError = validateLoginFields();
    if (loginError) {
      setError(loginError.toUpperCase());
      return;
    }

    const upperName = formData.fullName.trim().toUpperCase();

    if (!needsRegistration) {
      const user = storageService.authenticate(upperName, formData.password);
      if (user) {
        onRegister(user);
      } else {
        const users = storageService.getUsers();
        const userExists = users.some(u => u.fullName === upperName);
        
        if (!userExists) {
          setNeedsRegistration(true);
          setError(null);
        } else {
          setError('SENHA INCORRETA PARA ESTE USUÁRIO.');
        }
      }
    } else {
      const regError = validateRegistrationFields();
      if (regError) {
        setError(regError.toUpperCase());
        return;
      }

      const newUser: User = {
        id: crypto.randomUUID(),
        fullName: upperName,
        cpf: formData.cpf.toUpperCase(),
        whatsapp: formData.whatsapp.toUpperCase(),
        password: formData.password,
        role: 'VENDEDOR'
      };
      
      storageService.saveUserToRegistry(newUser);
      onRegister(newUser);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    let processedValue = value;
    if (field === 'fullName') {
      processedValue = value.replace(/[^a-zA-ZÀ-ÿ\s]/g, '').slice(0, 15).toUpperCase();
      if (needsRegistration) setNeedsRegistration(false);
    } else if (field === 'password') {
      processedValue = value.replace(/[^0-9]/g, '').slice(0, 6);
    } else if (field === 'whatsapp') {
      processedValue = value.replace(/[^0-9]/g, '').slice(0, 11);
    } else {
      processedValue = value.toUpperCase();
    }
    setFormData({ ...formData, [field]: processedValue });
  };

  const inputClasses = "w-full px-4 py-3 bg-white border-2 border-red-600 rounded-xl focus:ring-4 focus:ring-red-100 outline-none transition-all font-black text-black placeholder-gray-400 uppercase";

  return (
    <div className="max-w-md w-full mx-auto bg-white p-8 rounded-[3rem] shadow-[0_25px_50px_-12px_rgba(220,38,38,0.15)] border-2 border-gray-50 animate-in fade-in zoom-in duration-500">
      <div className="text-center mb-10">
        <Logo size="xl" className="mb-6 transform hover:scale-105 transition-transform duration-500" />
        
        <h2 className="text-3xl font-black text-gray-950 uppercase tracking-tighter leading-none mb-2">
          {needsRegistration ? 'SOLICITAR CADASTRO' : 'LOGIN CONTROLE 47RL'}
        </h2>
        <p className="text-gray-400 font-bold uppercase text-[9px] tracking-[0.3em]">
          {needsRegistration ? `BEM-VINDO, ${formData.fullName}` : 'IDENTIFICAÇÃO NECESSÁRIA'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-xl text-[10px] font-black border-2 border-red-600 animate-in shake duration-300 uppercase leading-tight">
            {error}
          </div>
        )}

        <div className="space-y-1">
          <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">NOME DE ACESSO</label>
          <input
            type="text"
            required
            readOnly={needsRegistration}
            placeholder="EX: ARTHUR"
            className={`${inputClasses} ${needsRegistration ? 'bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed' : ''}`}
            value={formData.fullName}
            onChange={e => handleInputChange('fullName', e.target.value)}
          />
        </div>

        <div className="space-y-1">
          <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">
            {needsRegistration ? 'CRIE SUA SENHA' : 'SENHA NUMÉRICA'}
          </label>
          <input
            type="password"
            required
            readOnly={needsRegistration}
            placeholder="******"
            className={`${inputClasses.replace("uppercase", "")} ${needsRegistration ? 'bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed' : ''}`}
            value={formData.password}
            onChange={e => handleInputChange('password', e.target.value)}
          />
        </div>

        {needsRegistration && (
          <div className="pt-6 border-t border-gray-100 mt-6 space-y-4 animate-in slide-in-from-top-4 duration-500">
            <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 mb-4">
              <p className="text-[9px] font-black text-blue-700 uppercase tracking-widest leading-relaxed">
                USUÁRIO NÃO ENCONTRADO. PARA ATIVAR SEU ACESSO, PREENCHA OS DADOS ABAIXO PARA ANÁLISE DO ADMINISTRADOR.
              </p>
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">CPF</label>
              <input
                type="text"
                required
                placeholder="000.000.000-00"
                className={inputClasses}
                value={formData.cpf}
                onChange={e => handleInputChange('cpf', e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">WHATSAPP (DDD + NÚMERO)</label>
              <input
                type="tel"
                required
                placeholder="11999998888"
                className={inputClasses}
                value={formData.whatsapp}
                onChange={e => handleInputChange('whatsapp', e.target.value)}
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          className="w-full bg-gray-950 text-white font-black py-4 rounded-2xl hover:bg-black active:scale-[0.98] transition-all shadow-2xl shadow-gray-200 mt-6 uppercase tracking-widest text-xs border-b-4 border-red-600"
        >
          {needsRegistration ? 'FINALIZAR SOLICITAÇÃO' : 'ACESSAR PAINEL'}
        </button>

        {needsRegistration && (
          <button
            type="button"
            onClick={() => setNeedsRegistration(false)}
            className="w-full text-[9px] font-black text-gray-400 hover:text-red-600 transition-colors uppercase tracking-[0.2em] mt-4"
          >
            VOLTAR AO LOGIN
          </button>
        )}
      </form>

      <div className="mt-10 pt-6 border-t border-gray-50">
        <p className="text-[9px] text-center font-black text-gray-300 uppercase tracking-[0.4em]">
          HONDA 47RL • THE POWER OF DREAMS
        </p>
      </div>
    </div>
  );
};

export default AuthForm;
