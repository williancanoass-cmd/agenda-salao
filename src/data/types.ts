// Tipos de dados do app. Tudo fica salvo só no celular de quem usa o app.

export interface Salao {
  nome: string;
  abre: string; // "09:00"
  fecha: string; // "19:00"
  diasAbertos: number[]; // 0 = domingo ... 6 = sábado
  intervaloMin: number; // de quantos em quantos minutos aparecem os horários
  logo?: string; // imagem do logotipo (guardada no próprio celular)
}

export interface Profissional {
  id: string;
  nome: string;
  cor: string;
  ativo: boolean;
  comissaoPct?: number; // % do valor do atendimento que vai para a profissional
}

export interface Servico {
  id: string;
  nome: string;
  duracaoMin: number;
  preco: number;
  custoMaterial?: number; // custo manual (usado só se o serviço não tiver lista de materiais)
  materiais?: UsoMaterial[]; // "receita": quanto de cada material o serviço gasta
  profissionalIds: string[]; // quem faz este serviço
}

export interface UsoMaterial {
  materialId: string;
  qtd: number; // na unidade do material (ml, g, un...)
}

/** Material / insumo (esmalte, gel, lixa, algodão, luva...). */
export interface Material {
  id: string;
  nome: string;
  unidade: string; // ml, g, un, folha...
  embalagem: number; // quanto vem em cada embalagem (ex.: 15 ml)
  precoEmbalagem: number; // quanto custa a embalagem
  estoque: number; // quanto tem agora (na unidade)
  minimo: number; // avisar para comprar quando chegar aqui
}

/** Item da lista de compras. */
export interface ItemCompra {
  id: string;
  materialId: string;
  embalagens: number;
}

/** Entrada ou saída manual de estoque (uso fora de atendimento, perda, ajuste, brinde...). */
export interface MovimentoEstoque {
  id: string;
  data: string;
  materialId: string;
  tipo: 'entrada' | 'saida';
  qtd: number; // na unidade do material
  custo: number; // R$ na data (só conta no mês quando é saída)
  motivo: string;
}

/** Compra de material (aumenta o estoque). */
export interface Compra {
  id: string;
  data: string;
  materialId: string;
  embalagens: number;
  total: number;
  foto?: string; // foto da nota / print
}

export interface Cliente {
  id: string;
  nome: string;
  telefone: string;
  observacao: string;
  servicoHabitualId?: string; // serviço que costuma fazer
  molde?: string; // tipo de molde / formato que usa
  destaque?: string; // aviso que aparece na página inicial quando ela tem horário
}

export type StatusAgendamento = 'marcado' | 'concluido' | 'cancelado'; // cancelado = desmarcado

export const NOME_STATUS: Record<StatusAgendamento, string> = {
  marcado: 'Marcado',
  concluido: 'Concluído',
  cancelado: 'Desmarcado',
};

export interface Agendamento {
  id: string;
  data: string; // "2026-12-02"
  inicio: string; // "14:30"
  profissionalId: string;
  servicoId: string;
  clienteId: string;
  status: StatusAgendamento;
  observacao: string;
  grupoId?: string; // mesmo valor nos serviços marcados juntos na mesma visita
  desmarcadoPor?: 'cliente' | 'salao'; // quem desmarcou
  desmarcadoEm?: string; // data em que desmarcou
  motivoDesmarcar?: string; // anotação que fica na ficha da cliente
  // Preenchidos quando o atendimento é concluído (ficam "congelados" para a contabilidade)
  desconto?: number; // desconto em R$ dado sobre o preço do serviço
  valor?: number; // quanto a cliente pagou
  formaPagamento?: FormaPagamento;
  custoMaterial?: number;
  comissao?: number;
  consumo?: Record<string, number>; // material usado (sai do estoque ao concluir)
}

export type FormaPagamento = 'pix' | 'dinheiro' | 'debito' | 'credito' | 'outro';

export const FORMAS_PAGAMENTO: Record<FormaPagamento, string> = {
  pix: 'Pix',
  dinheiro: 'Dinheiro',
  debito: 'Débito',
  credito: 'Crédito',
  outro: 'Outro',
};

/** Despesa que se repete todo mês (aluguel, luz, internet...). */
export interface DespesaFixa {
  id: string;
  nome: string;
  valor: number;
}

/** Despesa avulsa com data (compra de material, conserto...). */
export interface Despesa {
  id: string;
  data: string;
  descricao: string;
  categoria: string;
  valor: number;
  foto?: string; // foto da nota / print
}

export const CATEGORIAS_DESPESA = ['Material', 'Equipamento', 'Manutenção', 'Marketing', 'Impostos e taxas', 'Outros'];

/** Item do investimento inicial (móveis, equipamentos...). */
export interface Investimento {
  id: string;
  nome: string;
  valor: number;
}

export interface Consentimento {
  aceitoEm: string; // data e hora em que aceitou a política
  versao: string;
}

export interface Banco {
  versao: number;
  consentimento: Consentimento | null;
  salao: Salao | null;
  profissionais: Profissional[];
  servicos: Servico[];
  clientes: Cliente[];
  agendamentos: Agendamento[];
  despesasFixas: DespesaFixa[];
  despesas: Despesa[];
  investimentos: Investimento[];
  materiais: Material[];
  compras: Compra[];
  listaCompras: ItemCompra[];
  movimentos: MovimentoEstoque[];
}

export const VERSAO_POLITICA = '1.0';

export const bancoVazio = (): Banco => ({
  versao: 4,
  consentimento: null,
  salao: null,
  profissionais: [],
  servicos: [],
  clientes: [],
  agendamentos: [],
  despesasFixas: [],
  despesas: [],
  investimentos: [],
  materiais: [],
  compras: [],
  listaCompras: [],
  movimentos: [],
});
