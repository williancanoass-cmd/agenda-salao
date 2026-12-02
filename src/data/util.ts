import { Agendamento, Banco, Material, Salao, Servico } from './types';

export const novoId = (): string =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const paraMin = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const paraHora = (min: number): string =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

export const hojeISO = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const somarDias = (iso: string, dias: number): string => {
  const [a, m, d] = iso.split('-').map(Number);
  const dt = new Date(a, m - 1, d + dias);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};

export const diaDaSemana = (iso: string): number => {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d).getDay();
};

export const NOMES_DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export const dataBonita = (iso: string): string => {
  const [a, m, d] = iso.split('-').map(Number);
  const t = new Date(a, m - 1, d).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export const dinheiro = (v: number): string =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** Para valores bem pequenos (custo por ml, por grama...) mostra mais casas. */
export const dinheiroFino = (v: number): string =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: Math.abs(v) < 0.1 ? 4 : 2 });

export const duracaoDe = (banco: Banco, ag: Agendamento): number =>
  banco.servicos.find((s) => s.id === ag.servicoId)?.duracaoMin ?? 30;

/** Devolve o agendamento que bate de horário com este, se houver. */
export function conflito(banco: Banco, novo: Agendamento): Agendamento | undefined {
  const ini = paraMin(novo.inicio);
  const fim = ini + duracaoDe(banco, novo);
  return banco.agendamentos.find((a) => {
    if (a.id === novo.id || a.status === 'cancelado') return false;
    if (a.data !== novo.data || a.profissionalId !== novo.profissionalId) return false;
    const aIni = paraMin(a.inicio);
    const aFim = aIni + duracaoDe(banco, a);
    return ini < aFim && aIni < fim;
  });
}

/** Agendamentos ativos (não cancelados) de uma profissional num dia, em ordem. */
export const doDiaDaProfissional = (banco: Banco, data: string, profissionalId: string, ignorarId?: string) =>
  banco.agendamentos
    .filter((a) => a.data === data && a.profissionalId === profissionalId && a.status !== 'cancelado' && a.id !== ignorarId)
    .sort((x, y) => x.inicio.localeCompare(y.inicio));

/**
 * Sugestões de horário livre: a abertura do salão, o minuto em que termina cada atendimento
 * (o próximo horário abre logo ali) e a grade de minutos. Só entra o que cabe inteiro, sem bater em ninguém.
 */
export function horariosLivres(
  banco: Banco,
  salao: Salao,
  data: string,
  profissionalId: string,
  servicoId: string,
  ignorarId?: string,
): string[] {
  const dur = banco.servicos.find((s) => s.id === servicoId)?.duracaoMin ?? 30;
  const passo = salao.intervaloMin || 15;
  const abre = paraMin(salao.abre);
  const fecha = paraMin(salao.fecha);
  const candidatos = new Set<number>([abre]);
  doDiaDaProfissional(banco, data, profissionalId, ignorarId).forEach((a) => candidatos.add(paraMin(a.inicio) + duracaoDe(banco, a)));
  for (let t = abre; t < fecha; t += passo) candidatos.add(t);
  // hoje: não sugerir horário que já passou
  let agora = -1;
  if (data === hojeISO()) {
    const d = new Date();
    agora = d.getHours() * 60 + d.getMinutes();
  }
  return [...candidatos]
    .filter((t) => t >= abre && t + dur <= fecha && t >= agora)
    .sort((x, y) => x - y)
    .map(paraHora)
    .filter(
      (h) =>
        !conflito(banco, {
          id: ignorarId ?? '__novo__',
          data,
          inicio: h,
          profissionalId,
          servicoId,
          clienteId: '',
          status: 'marcado',
          observacao: '',
        }),
    );
}

/** Explica por que um horário escolhido à mão não serve (ou null se serve). */
export function problemaHorario(banco: Banco, ag: Agendamento): string | null {
  if (!/^\d{2}:\d{2}$/.test(ag.inicio)) return 'Escolha um horário.';
  const c = conflito(banco, ag);
  if (c) {
    const cli = banco.clientes.find((x) => x.id === c.clienteId)?.nome ?? 'outra cliente';
    const fim = paraHora(paraMin(c.inicio) + duracaoDe(banco, c));
    return `Essa profissional já tem ${cli} das ${c.inicio} às ${fim}. Escolha outro horário.`;
  }
  return null;
}

export const CORES = ['#e91e63', '#9c27b0', '#3f51b5', '#009688', '#ff9800', '#795548', '#607d8b', '#4caf50'];

/* ================= CONTABILIDADE ================= */

/** Custo de 1 unidade do material (ex.: 1 ml de gel). */
export const custoUnidade = (m: Material): number => (m.embalagem > 0 ? m.precoEmbalagem / m.embalagem : 0);

/** Custo de material de um serviço: pela lista de materiais, ou o valor manual se não tiver lista. */
export function custoMaterialServico(banco: Banco, s: Servico | undefined): number {
  if (!s) return 0;
  const lista = s.materiais ?? [];
  if (!lista.length) return s.custoMaterial ?? 0;
  return lista.reduce((t, u) => {
    const m = banco.materiais.find((x) => x.id === u.materialId);
    return t + (m ? custoUnidade(m) * u.qtd : 0);
  }, 0);
}

/** Valores "congelados" no momento em que o atendimento é concluído. */
export function fecharAtendimento(banco: Banco, ag: Agendamento, valor: number): Agendamento {
  const servico = banco.servicos.find((x) => x.id === ag.servicoId);
  const prof = banco.profissionais.find((x) => x.id === ag.profissionalId);
  const v = Math.max(0, valor || 0);
  const consumo: Record<string, number> = {};
  (servico?.materiais ?? []).forEach((u) => (consumo[u.materialId] = (consumo[u.materialId] ?? 0) + u.qtd));
  return {
    ...ag,
    status: 'concluido',
    valor: v,
    formaPagamento: ag.formaPagamento ?? 'pix',
    custoMaterial: Math.round(custoMaterialServico(banco, servico) * 100) / 100,
    comissao: Math.round(v * ((prof?.comissaoPct ?? 0) / 100) * 100) / 100,
    consumo,
  };
}

/** Atualiza o estoque: devolve o que o atendimento antigo tinha gastado e tira o que o novo gasta. */
export function ajustarEstoque(materiais: Material[], antes?: Agendamento, depois?: Agendamento): Material[] {
  const delta: Record<string, number> = {};
  if (antes?.status === 'concluido' && antes.consumo)
    for (const k in antes.consumo) delta[k] = (delta[k] ?? 0) + antes.consumo[k];
  if (depois?.status === 'concluido' && depois.consumo)
    for (const k in depois.consumo) delta[k] = (delta[k] ?? 0) - depois.consumo[k];
  if (!Object.keys(delta).length) return materiais;
  return materiais.map((m) =>
    delta[m.id] ? { ...m, estoque: Math.max(0, Math.round((m.estoque + delta[m.id]) * 1000) / 1000) } : m,
  );
}

/** Situação do estoque de um material, pelo uso dos últimos 30 dias. */
export function situacaoEstoque(banco: Banco, m: Material) {
  const limite = somarDias(hojeISO(), -30);
  let usado30 = 0;
  banco.agendamentos.forEach((a) => {
    if (a.status === 'concluido' && a.data >= limite && a.consumo?.[m.id]) usado30 += a.consumo[m.id];
  });
  const porDia = usado30 / 30;
  const dias = porDia > 0 ? m.estoque / porDia : null;
  let st: 'ok' | 'atencao' | 'comprar' = 'ok';
  if (m.estoque <= m.minimo || (dias !== null && dias <= 7)) st = 'comprar';
  else if (m.estoque <= m.minimo * 1.5 || (dias !== null && dias <= 15)) st = 'atencao';
  return { usado30, dias, st };
}

export const somaDe = <T,>(l: T[], f: (x: T) => number): number => l.reduce((t, x) => t + (f(x) || 0), 0);

export const mesAtual = (): string => hojeISO().slice(0, 7);

export const somarMeses = (mes: string, n: number): string => {
  const [a, m] = mes.split('-').map(Number);
  const d = new Date(a, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export const nomeMes = (mes: string, curto = false): string => {
  const [a, m] = mes.split('-').map(Number);
  const t = new Date(a, m - 1, 1).toLocaleDateString('pt-BR', curto ? { month: 'short' } : { month: 'long', year: 'numeric' });
  return t.charAt(0).toUpperCase() + t.slice(1).replace('.', '');
};

export interface ResumoMes {
  concluidos: Agendamento[];
  faturamento: number;
  comissoes: number;
  materiais: number;
  despesasFixas: number;
  despesasAvulsas: number;
  comprasMaterial: number;
  custos: number;
  lucro: number;
  margem: number | null;
  ticketMedio: number;
  diasContados: number;
  porForma: Record<string, number>;
  porProfissional: { id: string; atendimentos: number; faturamento: number; comissao: number }[];
  topServicos: { id: string; vezes: number }[];
}

export function resumoDoMes(banco: Banco, mes: string): ResumoMes {
  const concluidos = banco.agendamentos.filter((a) => a.status === 'concluido' && a.data.startsWith(mes));
  const faturamento = somaDe(concluidos, (a) => a.valor ?? 0);
  const comissoes = somaDe(concluidos, (a) => a.comissao ?? 0);
  // material usado nos atendimentos + saídas manuais de estoque (uso fora de atendimento, perda...)
  const materiais =
    somaDe(concluidos, (a) => a.custoMaterial ?? 0) +
    somaDe(
      (banco.movimentos ?? []).filter((m) => m.tipo === 'saida' && m.data.startsWith(mes)),
      (m) => m.custo,
    );
  const despesasFixas = mes <= mesAtual() ? somaDe(banco.despesasFixas, (d) => d.valor) : 0;
  const despesasAvulsas = somaDe(
    banco.despesas.filter((d) => d.data.startsWith(mes)),
    (d) => d.valor,
  );
  const custos = comissoes + materiais + despesasFixas + despesasAvulsas;
  const comprasMaterial = somaDe(
    banco.compras.filter((c) => c.data.startsWith(mes)),
    (c) => c.total,
  );
  const lucro = faturamento - custos;

  const [a, m] = mes.split('-').map(Number);
  const diasNoMes = new Date(a, m, 0).getDate();
  const diasContados = mes < mesAtual() ? diasNoMes : mes === mesAtual() ? Number(hojeISO().slice(8, 10)) : 0;

  const porForma: Record<string, number> = {};
  concluidos.forEach((x) => {
    const f = x.formaPagamento ?? 'outro';
    porForma[f] = (porForma[f] ?? 0) + (x.valor ?? 0);
  });

  const mapaProf: Record<string, { id: string; atendimentos: number; faturamento: number; comissao: number }> = {};
  concluidos.forEach((x) => {
    const p = (mapaProf[x.profissionalId] ??= { id: x.profissionalId, atendimentos: 0, faturamento: 0, comissao: 0 });
    p.atendimentos++;
    p.faturamento += x.valor ?? 0;
    p.comissao += x.comissao ?? 0;
  });

  const cont: Record<string, number> = {};
  concluidos.forEach((x) => (cont[x.servicoId] = (cont[x.servicoId] ?? 0) + 1));

  return {
    concluidos,
    faturamento,
    comissoes,
    materiais,
    despesasFixas,
    despesasAvulsas,
    comprasMaterial,
    custos,
    lucro,
    margem: faturamento > 0 ? (lucro / faturamento) * 100 : null,
    ticketMedio: concluidos.length ? faturamento / concluidos.length : 0,
    diasContados,
    porForma,
    porProfissional: Object.values(mapaProf).sort((x, y) => y.faturamento - x.faturamento),
    topServicos: Object.entries(cont)
      .map(([id, vezes]) => ({ id, vezes }))
      .sort((x, y) => y.vezes - x.vezes)
      .slice(0, 5),
  };
}

/** Lucro de todos os atendimentos concluídos (sem despesas), para o retorno do investimento. */
export function lucroAcumulado(banco: Banco) {
  const meses = new Set(banco.agendamentos.filter((a) => a.status === 'concluido').map((a) => a.data.slice(0, 7)));
  const lista = [...meses].sort();
  const lucro = somaDe(lista, (m) => resumoDoMes(banco, m).lucro);
  return { lucro, meses: lista.length, primeiroMes: lista[0] ?? null };
}

/** Resumo do histórico de uma cliente (só atendimentos concluídos contam como visita). */
export function historicoCliente(banco: Banco, clienteId: string) {
  const todos = banco.agendamentos
    .filter((a) => a.clienteId === clienteId)
    .sort((a, b) => (b.data + b.inicio).localeCompare(a.data + a.inicio));
  const visitas = todos.filter((a) => a.status === 'concluido');
  const ultima = visitas[0];
  const hoje = hojeISO();
  const proximo = todos
    .filter((a) => a.status === 'marcado' && a.data >= hoje)
    .sort((a, b) => (a.data + a.inicio).localeCompare(b.data + b.inicio))[0];
  const diasDesde = ultima
    ? Math.round((new Date(hoje + 'T12:00').getTime() - new Date(ultima.data + 'T12:00').getTime()) / 86400000)
    : null;
  const totalGasto = visitas.reduce((t, a) => t + (a.valor ?? 0), 0);
  // de quantos em quantos dias ela costuma voltar
  const datas = [...new Set(visitas.map((a) => a.data))].sort();
  let intervaloMedio: number | null = null;
  if (datas.length >= 2) {
    const ms = new Date(datas[datas.length - 1] + 'T12:00').getTime() - new Date(datas[0] + 'T12:00').getTime();
    intervaloMedio = Math.round(ms / 86400000 / (datas.length - 1));
  }
  const desmarcadas = todos.filter((a) => a.status === 'cancelado');
  return {
    todos,
    visitas: visitas.length,
    desmarcouCliente: desmarcadas.filter((a) => a.desmarcadoPor === 'cliente').length,
    desmarcadas: desmarcadas.length,
    ultimaDesmarcada: desmarcadas[0],
    totalGasto,
    mediaPorVisita: visitas.length ? totalGasto / visitas.length : 0,
    intervaloMedio,
    ultimaData: ultima?.data ?? null,
    ultimoServico: ultima ? banco.servicos.find((s) => s.id === ultima.servicoId)?.nome ?? '(serviço removido)' : null,
    diasDesde,
    proximo,
  };
}

export const dataCurta = (iso: string): string => iso.split('-').reverse().join('/');

/** Aplica um desconto (em R$) ao atendimento. Se já estiver concluído, recalcula o valor e a comissão. */
export function aplicarDesconto(banco: Banco, ag: Agendamento, desconto: number): Agendamento {
  const preco = banco.servicos.find((s) => s.id === ag.servicoId)?.preco ?? ag.valor ?? 0;
  const d = Math.max(0, Math.min(preco, Math.round(desconto * 100) / 100));
  const novo: Agendamento = { ...ag, desconto: d || undefined };
  if (ag.status === 'concluido') {
    const valor = Math.max(0, preco - d);
    const pct = banco.profissionais.find((p) => p.id === ag.profissionalId)?.comissaoPct ?? 0;
    novo.valor = valor;
    novo.comissao = Math.round(valor * (pct / 100) * 100) / 100;
  }
  return novo;
}

/** Valor a cobrar: preço do serviço menos o desconto. */
export const valorComDesconto = (banco: Banco, ag: Agendamento): number =>
  Math.max(0, (banco.servicos.find((s) => s.id === ag.servicoId)?.preco ?? 0) - (ag.desconto ?? 0));

/** Resumo de materiais de um mês: quanto comprou, quanto usou e o que voltou em serviços. */
export function materiaisDoMes(banco: Banco, mes: string) {
  const r = resumoDoMes(banco, mes);
  const usoQtd: Record<string, number> = {};
  r.concluidos.forEach((a) => {
    for (const k in a.consumo ?? {}) usoQtd[k] = (usoQtd[k] ?? 0) + (a.consumo ?? {})[k];
  });
  (banco.movimentos ?? [])
    .filter((m) => m.tipo === 'saida' && m.data.startsWith(mes))
    .forEach((m) => (usoQtd[m.materialId] = (usoQtd[m.materialId] ?? 0) + m.qtd));
  const porMaterial = Object.entries(usoQtd)
    .map(([id, qtd]) => {
      const m = banco.materiais.find((x) => x.id === id);
      return { id, nome: m?.nome ?? '(removido)', unidade: m?.unidade ?? '', qtd, custo: m ? custoUnidade(m) * qtd : 0 };
    })
    .sort((a, b) => b.custo - a.custo);
  const comprado = r.comprasMaterial;
  return {
    comprado,
    usado: r.materiais,
    faturamento: r.faturamento,
    lucro: r.lucro,
    atendimentos: r.concluidos.length,
    // quanto cada R$ 1 de material usado trouxe de faturamento
    retornoPorReal: r.materiais > 0 ? r.faturamento / r.materiais : null,
    porMaterial,
  };
}

export interface ServicoExtra {
  servicoId: string;
  profissionalId: string;
}

/** Monta os serviços extras da visita, um depois do outro, a partir do fim do primeiro. */
export function montarSequencia(banco: Banco, principal: Agendamento, extras: ServicoExtra[]): Agendamento[] {
  let fim = paraMin(principal.inicio) + duracaoDe(banco, principal);
  const grupo = principal.grupoId ?? principal.id;
  return extras
    .filter((e) => e.servicoId && e.profissionalId)
    .map((e, i) => {
      const a: Agendamento = {
        id: `${principal.id}-x${i}-${Date.now().toString(36)}`,
        data: principal.data,
        inicio: paraHora(fim),
        profissionalId: e.profissionalId,
        servicoId: e.servicoId,
        clienteId: principal.clienteId,
        status: 'marcado',
        observacao: '',
        grupoId: grupo,
      };
      fim += duracaoDe(banco, a);
      return a;
    });
}

/** Verifica a sequência toda: cada serviço não pode bater com ninguém nem passar do fechamento. */
export function problemaSequencia(banco: Banco, seq: Agendamento[], fecha?: string): string | null {
  for (const a of seq) {
    const p = problemaHorario(banco, a);
    if (p) {
      const nome = banco.servicos.find((s) => s.id === a.servicoId)?.nome ?? 'serviço';
      return `${nome} às ${a.inicio}: ${p}`;
    }
  }
  if (fecha && seq.length) {
    const ult = seq[seq.length - 1];
    if (paraMin(ult.inicio) + duracaoDe(banco, ult) > paraMin(fecha)) return 'A sequência de serviços passa do horário de fechar.';
  }
  return null;
}

/** Alerta de cliente sumida: sem vir há mais de 30 dias e sem horário marcado. */
export function alertaSumida(banco: Banco, clienteId: string): { nivel: 'ok' | 'atencao' | 'sumida'; dias: number | null } {
  const h = historicoCliente(banco, clienteId);
  if (h.diasDesde === null || h.proximo) return { nivel: 'ok', dias: h.diasDesde };
  if (h.diasDesde > 60) return { nivel: 'sumida', dias: h.diasDesde };
  if (h.diasDesde > 30) return { nivel: 'atencao', dias: h.diasDesde };
  return { nivel: 'ok', dias: h.diasDesde };
}

/** Link para abrir conversa no WhatsApp (número brasileiro). */
export function linkWhatsApp(telefone: string, texto = ''): string | null {
  let d = (telefone || '').replace(/\D/g, '');
  if (d.length < 10) return null;
  if (!d.startsWith('55') || d.length <= 11) d = '55' + d.replace(/^0+/, '');
  return `https://wa.me/${d}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;
}

/**
 * Cliente que desmarcou e ainda não voltou: a última desmarcação dela (pela cliente)
 * sem nenhum atendimento concluído depois e sem horário marcado para a frente.
 */
export function alertaDesmarcou(banco: Banco, clienteId: string): { dias: number; motivo?: string; data: string } | null {
  const doCliente = banco.agendamentos.filter((a) => a.clienteId === clienteId);
  const desm = doCliente
    .filter((a) => a.status === 'cancelado' && a.desmarcadoPor === 'cliente')
    .sort((a, b) => (b.desmarcadoEm ?? b.data).localeCompare(a.desmarcadoEm ?? a.data))[0];
  if (!desm) return null;
  const quando = desm.desmarcadoEm ?? desm.data;
  const hoje = hojeISO();
  const voltou = doCliente.some(
    (a) => (a.status === 'concluido' && a.data >= quando) || (a.status === 'marcado' && a.data >= hoje),
  );
  if (voltou) return null;
  const dias = Math.max(0, Math.round((new Date(hoje + 'T12:00').getTime() - new Date(quando + 'T12:00').getTime()) / 86400000));
  return { dias, motivo: desm.motivoDesmarcar, data: quando };
}
