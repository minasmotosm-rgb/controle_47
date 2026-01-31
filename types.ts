
export type RequestType = 'TRANSFERENCIA' | 'ENCOMENDA';
export type UserRole = 'ADMIN' | 'GESTOR' | 'VENDEDOR' | 'TERCEIROS';

export interface User {
  id: string;
  fullName: string;
  cpf: string;
  whatsapp: string;
  password?: string;
  role: UserRole;
}

export interface UserGoal {
  userName: string;
  // Métricas Individuais
  salesGoal: number;             // Objetivo Vendas
  desiredDaily: number;          // Média Diária Desejada
  totalDesiredSoFar: number;     // Parcial Desejada até o Dia de Hoje
  salesReached: number;          // Vendas Totais Realizadas (Realizado Vendas)
  salesPercent: number;          // % Atingimento Total de Vendas (Meta Mensal)
  partialPercent: number;        // % de Vendas até o Momento (Relativo à parcial)
  marginReached: number;         // Realizado Margem
  returns: number;               // Devoluções
  
  // Métricas de Contexto / Coletivas
  lastDaily: number;             // Última Diária
  currentDailyAverage: number;   // Média Diária Atual
  daysElapsed: number;           // Dias Úteis Percorridos
  
  lastUpdate: string;
}

export interface PartRequest {
  id: string;
  type: RequestType;
  partCode: string;
  quantity: number;
  requesterName: string;
  userId: string;
  createdAt: string;
  status: 'PENDING' | 'PROCESSED' | 'CANCELLED' | 'OUT_OF_LINE' | 'FALSE_STOCK' | 'ORDER_PLACED';
  targetUnit?: string;
  viewedByManager?: boolean;
}

export interface CartItem {
  id: string;
  partCode: string;
  quantity: number;
  targetUnit?: string;
}

export interface AppState {
  currentUser: User | null;
  requests: PartRequest[];
}
