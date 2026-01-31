
import { PartRequest, User, UserGoal, UserRole } from '../types';
import * as XLSX from 'xlsx';
import { GoogleGenAI, Type } from "@google/genai";

const STORAGE_KEYS = {
  CURRENT_USER: 'honda_current_user',
  USERS_LIST: 'honda_users_registry',
  REQUESTS: 'honda_requests',
  REMEMBERED_LOGIN: 'honda_remembered_login',
  USER_GOALS: 'honda_user_goals',
};

export const storageService = {
  getUsers: (): User[] => {
    const data = localStorage.getItem(STORAGE_KEYS.USERS_LIST);
    return data ? JSON.parse(data) : [];
  },

  saveUserToRegistry: (user: User) => {
    const users = storageService.getUsers();
    const index = users.findIndex(u => u.fullName === user.fullName || u.id === user.id);
    if (index > -1) {
      users[index] = { ...users[index], ...user };
    } else {
      users.push(user);
    }
    localStorage.setItem(STORAGE_KEYS.USERS_LIST, JSON.stringify(users));
    return users;
  },

  updateUser: (userId: string, data: Partial<User>) => {
    const users = storageService.getUsers();
    const updated = users.map(u => u.id === userId ? { ...u, ...data } : u);
    localStorage.setItem(STORAGE_KEYS.USERS_LIST, JSON.stringify(updated));
    return updated;
  },

  deleteUser: (userId: string) => {
    const users = storageService.getUsers();
    const updated = users.filter(u => u.id !== userId);
    localStorage.setItem(STORAGE_KEYS.USERS_LIST, JSON.stringify(updated));
    return updated;
  },

  authenticate: (fullName: string, password?: string): User | null => {
    const users = storageService.getUsers();
    const upperName = fullName.toUpperCase().trim();
    
    if (upperName === 'RAFAEL' && password === '478100') {
      return {
        id: 'manager-rafael',
        fullName: 'RAFAEL',
        cpf: '000.000.000-00',
        whatsapp: '00000000000',
        role: 'ADMIN',
        password: '478100'
      };
    }

    const user = users.find(u => u.fullName === upperName);
    if (user && user.password === password) {
      return user;
    }
    return null;
  },

  resetUserPassword: (userId: string, newPassword: string) => {
    const users = storageService.getUsers();
    const updated = users.map(u => u.id === userId ? { ...u, password: newPassword } : u);
    localStorage.setItem(STORAGE_KEYS.USERS_LIST, JSON.stringify(updated));
    return updated;
  },

  updateUserRole: (userId: string, role: UserRole) => {
    const users = storageService.getUsers();
    const updated = users.map(u => u.id === userId ? { ...u, role } : u);
    localStorage.setItem(STORAGE_KEYS.USERS_LIST, JSON.stringify(updated));
    return updated;
  },

  getGoals: (): UserGoal[] => {
    const data = localStorage.getItem(STORAGE_KEYS.USER_GOALS);
    return data ? JSON.parse(data) : [];
  },

  saveGoals: (goals: UserGoal[]) => {
    localStorage.setItem(STORAGE_KEYS.USER_GOALS, JSON.stringify(goals));
  },

  getGoalForUser: (userName: string): UserGoal | null => {
    const goals = storageService.getGoals();
    const searchName = userName.toUpperCase().trim();
    return goals.find(g => g.userName.toUpperCase().trim() === searchName) || null;
  },

  getManagerAiInsights: async (goals: UserGoal[]): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const storeGoal = goals.find(g => g.userName === 'TOTAL');
    const individuals = goals.filter(g => g.userName !== 'TOTAL');

    const prompt = `Atue como um Especialista de Performance da Honda. Analise detalhadamente os dados de vendas e performance abaixo e gere um relatório estratégico para o Gestor da unidade.

    DADOS CONSOLIDADOS (LOJA):
    - Meta Total Mensal: R$ ${storeGoal?.salesGoal}
    - Realizado Acumulado: R$ ${storeGoal?.salesReached}
    - % Atingimento da Meta Mensal: ${storeGoal?.salesPercent}%
    - % Atingimento Parcial do Dia: ${storeGoal?.partialPercent}%
    - Média Diária Atual: R$ ${storeGoal?.currentDailyAverage}
    - Devoluções: R$ ${storeGoal?.returns}
    - Margem Total: R$ ${storeGoal?.marginReached}

    PERFORMANCE INDIVIDUAL:
    ${individuals.map(i => `- ${i.userName}: Atingimento Total de ${i.salesPercent}%, Atingimento Parcial de ${i.partialPercent}%, R$ ${i.marginReached} de margem e R$ ${i.returns} em devoluções.`).join('\n')}

    FORMATO DA RESPOSTA (Use Markdown):
    ### 🏁 STATUS DA UNIDADE
    (Faça uma análise crítica: a loja vai bater a meta? Se o ritmo continuar o mesmo, qual o resultado final projetado?)

    ### 🏆 RANKING DE PERFORMANCE
    (Destaque o consultor com melhor performance e o com melhor margem)

    ### ⚠️ ALERTAS CRÍTICOS
    (Aponte quem está abaixo da meta parcial do dia e quem tem muitas devoluções)

    ### 🚀 PLANO DE AÇÃO SUGERIDO
    (Dê 3 recomendações diretas para o gestor melhorar os números imediatamente)`;

    // Fix: Updated contents to use standard text prompt format as per guidelines
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
    });

    return response.text || "Não foi possível gerar a análise estratégica no momento.";
  },

  processGoalsImage: async (base64Image: string, mimeType: string): Promise<UserGoal[]> => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const prompt = `Analise esta imagem da planilha de performance Honda e extraia os dados. 
    Retorne um ARRAY JSON de objetos onde cada objeto representa um consultor ou a linha "TOTAL".
    
    Campos obrigatórios para cada objeto:
    "userName": Nome do consultor (ou "TOTAL" para a linha resumo),
    "salesGoal": Objetivo de Vendas (Meta Mensal),
    "desiredDaily": Média Diária Desejada,
    "totalDesiredSoFar": Parcial Desejada até Hoje,
    "salesReached": Vendas Realizadas (Realizado),
    "salesPercent": % Atingimento Meta Mensal,
    "partialPercent": % Vendas até o Momento (Parcial),
    "marginReached": Realizado Margem (Lucro),
    "returns": Devoluções,
    "lastDaily": Última Diária (apenas para o TOTAL),
    "currentDailyAverage": Média Diária Atual,
    "daysElapsed": Dias Úteis Percorridos.

    IMPORTANTE: Converta todos os valores monetários e percentuais para NÚMEROS (remover R$, %, pontos de milhar).
    Retorne APENAS o JSON puro no formato ARRAY.`;

    // Fix: Updated contents to use correct multimodal format with parts object as per guidelines
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { text: prompt },
          { inlineData: { data: base64Image, mimeType } }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              userName: { type: Type.STRING },
              salesGoal: { type: Type.NUMBER },
              desiredDaily: { type: Type.NUMBER },
              totalDesiredSoFar: { type: Type.NUMBER },
              salesReached: { type: Type.NUMBER },
              salesPercent: { type: Type.NUMBER },
              partialPercent: { type: Type.NUMBER },
              marginReached: { type: Type.NUMBER },
              returns: { type: Type.NUMBER },
              lastDaily: { type: Type.NUMBER },
              currentDailyAverage: { type: Type.NUMBER },
              daysElapsed: { type: Type.NUMBER },
            },
            required: ["userName", "salesGoal", "salesReached"]
          }
        }
      }
    });

    try {
      const textOutput = response.text || "";
      const extracted = JSON.parse(textOutput) as any[];
      const finalized: UserGoal[] = extracted.map(g => ({
        ...g,
        userName: String(g.userName).toUpperCase().trim(),
        lastUpdate: new Date().toISOString()
      }));
      storageService.saveGoals(finalized);
      return finalized;
    } catch (e) {
      console.error("Erro no processamento da imagem pela IA:", e);
      throw new Error("A IA não conseguiu ler os dados da imagem. Verifique a qualidade da foto.");
    }
  },

  importGoalsFromFile: async (file: File): Promise<UserGoal[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = e.target?.result;
          const workbook = XLSX.read(data, { type: 'binary' });
          const worksheet = workbook.Sheets[workbook.SheetNames[0]];
          const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[];
          
          const goals: UserGoal[] = jsonData.map(row => {
            const getVal = (possible: string[]) => {
              const key = Object.keys(row).find(k => possible.includes(k.toUpperCase().trim()));
              return key ? parseFloat(row[key]) || 0 : 0;
            };

            const nameKey = Object.keys(row).find(k => k.toUpperCase().trim() === 'NOME');
            const rawName = nameKey ? String(row[nameKey]).toUpperCase().trim() : '';
            
            return {
              userName: rawName,
              salesGoal: getVal(['OBJETIVO', 'OBJETIVO VENDAS', 'META']),
              desiredDaily: getVal(['MEDIA DESEJADA', 'MÉDIA DIÁRIA DESEJADA']),
              totalDesiredSoFar: getVal(['PARCIAL DESEJADA', 'PARCIAL ATÉ HOJE']),
              partialPercent: getVal(['% VENDAS ATE O MOMENTO', '% PARCIAL']),
              salesPercent: getVal(['% ATINGIMENTO TOTAL', 'ATINGIMENTO TOTAL']),
              salesReached: getVal(['REALIZADO', 'VENDIDO']),
              marginReached: getVal(['MARGEM', 'LUCRO']),
              returns: getVal(['DEVOLUCOES', 'DEVOLUÇÕES']),
              lastDaily: getVal(['ULTIMA DIARIA', 'ÚLTIMA DIÁRIA']),
              currentDailyAverage: getVal(['MEDIA ATUAL', 'MÉDIA DIÁRIA ATUAL']),
              daysElapsed: getVal(['DIAS PERCORRIDOS', 'DIAS ÚTEIS PERCORRIDOS']),
              lastUpdate: new Date().toISOString()
            };
          }).filter(g => g.userName !== '');

          storageService.saveGoals(goals);
          resolve(goals);
        } catch (error) { reject(error); }
      };
      reader.readAsBinaryString(file);
    });
  },

  saveSession: (user: User) => {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    localStorage.setItem(STORAGE_KEYS.REMEMBERED_LOGIN, JSON.stringify({
      fullName: user.fullName,
      password: user.password
    }));
  },
  
  getUser: (): User | null => {
    const data = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    return data ? JSON.parse(data) : null;
  },

  getRememberedLogin: () => {
    const data = localStorage.getItem(STORAGE_KEYS.REMEMBERED_LOGIN);
    return data ? JSON.parse(data) : null;
  },

  logout: () => {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  },

  saveRequest: (request: PartRequest) => {
    const requests = storageService.getRequests();
    const newRequest = { ...request, viewedByManager: false };
    requests.unshift(newRequest);
    localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(requests));
  },

  getRequests: (): PartRequest[] => {
    const data = localStorage.getItem(STORAGE_KEYS.REQUESTS);
    return data ? JSON.parse(data) : [];
  },

  markRequestsAsViewed: () => {
    const requests = storageService.getRequests();
    const updated = requests.map(req => ({ ...req, viewedByManager: true }));
    localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(updated));
    return updated;
  },

  updateRequestStatus: (id: string, status: PartRequest['status']) => {
    const requests = storageService.getRequests();
    const updated = requests.map(req => req.id === id ? { ...req, status, viewedByManager: true } : req);
    localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(updated));
    return updated;
  },

  exportToCSV: (requests: PartRequest[], filenamePrefix: string = 'PEDIDOS_HONDA') => {
    // Fix: Replaced 'this' with 'storageService' to resolve "Object is possibly undefined" in arrow function context
    storageService.exportRequestsToExcel(requests, filenamePrefix);
  },

  exportRequestsToExcel: (requests: PartRequest[], filenamePrefix: string = 'PEDIDOS_HONDA') => {
    if (requests.length === 0) return;
    
    const data = requests.map(req => ({
      'ID': req.id,
      'TIPO': (req.type === 'TRANSFERENCIA' ? 'TRANSFERÊNCIA' : 'ENCOMENDA').toUpperCase(),
      'CÓDIGO DA PEÇA': req.partCode.toUpperCase(),
      'UNIDADE DESTINO': (req.targetUnit || 'N/A').toUpperCase(),
      'QUANTIDADE': req.quantity,
      'SOLICITANTE': req.requesterName.toUpperCase(),
      'DATA/HORA': new Date(req.createdAt).toLocaleString('pt-BR').toUpperCase(),
      'STATUS ATUAL': req.status.toUpperCase()
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Solicitações');
    
    // Auto-ajuste de colunas
    const wscols = [
      {wch: 36}, // ID
      {wch: 15}, // TIPO
      {wch: 15}, // CÓDIGO
      {wch: 10}, // UNIDADE
      {wch: 10}, // QTD
      {wch: 20}, // SOLICITANTE
      {wch: 20}, // DATA
      {wch: 15}  // STATUS
    ];
    worksheet['!cols'] = wscols;

    XLSX.writeFile(workbook, `${filenamePrefix.toUpperCase()}_${new Date().toISOString().split('T')[0]}.xlsx`);
  },

  exportGoalsToExcel: (goals: UserGoal[]) => {
    if (goals.length === 0) return;

    const data = goals.map(g => ({
      'CONSULTOR': g.userName,
      'OBJETIVO VENDAS (MÊS)': g.salesGoal,
      'REALIZADO VENDAS': g.salesReached,
      '% ATINGIMENTO TOTAL': g.salesPercent / 100,
      'MARGEM REALIZADA': g.marginReached,
      'MÉDIA DIÁRIA ATUAL': g.currentDailyAverage,
      'MÉDIA DIÁRIA DESEJADA': g.desiredDaily,
      'PARCIAL DESEJADA ATÉ HOJE': g.totalDesiredSoFar,
      '% PARCIAL ATUAL': g.partialPercent / 100,
      'DEVOLUÇÕES': g.returns,
      'DIAS ÚTEIS PERCORRIDOS': g.daysElapsed,
      'DATA ÚLTIMA ATUALIZAÇÃO': new Date(g.lastUpdate).toLocaleString('pt-BR')
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    
    // Formatação de percentuais e números
    const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
    for (let R = range.s.r + 1; R <= range.e.r; ++R) {
      // Colunas D (% Atingimento) e I (% Parcial) como percentual
      const cellD = worksheet[XLSX.utils.encode_cell({r: R, c: 3})];
      const cellI = worksheet[XLSX.utils.encode_cell({r: R, c: 8})];
      if (cellD) cellD.z = '0.00%';
      if (cellI) cellI.z = '0.00%';
    }

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Métricas Performance');

    // Auto-ajuste de colunas
    const wscols = [
      {wch: 20}, // CONSULTOR
      {wch: 20}, // OBJETIVO
      {wch: 20}, // REALIZADO
      {wch: 20}, // % ATINGIMENTO
      {wch: 20}, // MARGEM
      {wch: 20}, // MÉDIA ATUAL
      {wch: 20}, // MÉDIA DESEJADA
      {wch: 20}, // PARCIAL HOJE
      {wch: 20}, // % PARCIAL
      {wch: 15}, // DEVOLUÇÕES
      {wch: 15}, // DIAS
      {wch: 25}  // ATUALIZAÇÃO
    ];
    worksheet['!cols'] = wscols;

    XLSX.writeFile(workbook, `METRICAS_PERFORMANCE_HONDA_${new Date().toISOString().split('T')[0]}.xlsx`);
  }
};
