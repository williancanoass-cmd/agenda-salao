// Ações rápidas de um horário: desconto, desmarcar e excluir (usadas na Agenda, no Início e no atendimento).
import { useIonActionSheet, useIonAlert, useIonToast } from '@ionic/react';
import { useDados } from '../data/store';
import { Agendamento, Banco } from '../data/types';
import { ajustarEstoque, aplicarDesconto, conflito, dinheiro, hojeISO } from '../data/util';
import { pendentesDaVisita } from './ConcluirVisita';

const num = (v: unknown) => Number(String(v ?? '').replace(',', '.')) || 0;

/** Pergunta o desconto (em R$ ou em %) e devolve o valor em R$, ou null se cancelar. */
export function perguntarDesconto(
  alerta: ReturnType<typeof useIonAlert>[0],
  banco: Banco,
  ag: Agendamento,
  aoEscolher: (descontoReais: number) => void,
) {
  const preco = banco.servicos.find((s) => s.id === ag.servicoId)?.preco ?? 0;
  alerta({
    header: 'Desconto',
    message: `Preço do serviço: ${dinheiro(preco)}. Preencha em R$ ou em %.`,
    inputs: [
      { name: 'reais', type: 'number', placeholder: 'Desconto em R$ (ex.: 10)', value: ag.desconto ?? '' },
      { name: 'pct', type: 'number', placeholder: 'ou em % (ex.: 10)' },
    ],
    buttons: [
      ...(ag.desconto ? [{ text: 'Tirar desconto', handler: () => aoEscolher(0) }] : []),
      'Cancelar',
      {
        text: 'Aplicar',
        handler: (v: { reais?: string; pct?: string }) => {
          const pct = num(v.pct);
          const reais = pct > 0 ? (preco * Math.min(100, pct)) / 100 : num(v.reais);
          aoEscolher(Math.min(preco, Math.max(0, reais)));
        },
      },
    ],
  });
}

export function useAcoesAgendamento() {
  const { banco, alterar } = useDados();
  const [alerta] = useIonAlert();
  const [toast] = useIonToast();
  const [menu] = useIonActionSheet();

  const nomeCli = (a: Agendamento) => banco.clientes.find((c) => c.id === a.clienteId)?.nome ?? 'a cliente';

  const desconto = (a: Agendamento) =>
    perguntarDesconto(alerta, banco, a, (d) => {
      alterar((b) => ({ ...b, agendamentos: b.agendamentos.map((x) => (x.id === a.id ? aplicarDesconto(b, x, d) : x)) }));
      toast({ message: d ? `Desconto de ${dinheiro(d)} aplicado.` : 'Desconto retirado.', duration: 1800 });
    });

  /** Desmarca pedindo quem desmarcou e uma anotação, que fica na ficha da cliente (tudo numa janela só). */
  const desmarcar = (a: Agendamento, depois?: () => void) => {
    const gravar = (quem: 'cliente' | 'salao', motivo?: string) => {
      alterar((b) => {
        const antes = b.agendamentos.find((x) => x.id === a.id);
        const desm: Agendamento = {
          ...a,
          status: 'cancelado',
          valor: undefined,
          formaPagamento: undefined,
          comissao: undefined,
          custoMaterial: undefined,
          consumo: undefined,
          desmarcadoPor: quem,
          desmarcadoEm: hojeISO(),
          motivoDesmarcar: (motivo ?? '').trim() || undefined,
        };
        return {
          ...b,
          agendamentos: b.agendamentos.map((x) => (x.id === a.id ? desm : x)),
          materiais: ajustarEstoque(b.materiais, antes, desm),
        };
      });
      toast({ message: 'Horário desmarcado e anotado na ficha da cliente.', duration: 2000 });
      depois?.();
    };
    alerta({
      header: `Desmarcar ${nomeCli(a)} (${a.inicio})`,
      message: 'Escreva o motivo: fica na ficha da cliente. O horário fica livre para outra pessoa.',
      inputs: [{ name: 'motivo', type: 'textarea', placeholder: 'Ex.: avisou em cima da hora, filho doente, remarcar semana que vem' }],
      buttons: [
        { text: 'Voltar', role: 'cancel' },
        { text: 'Salão desmarcou', handler: (v: { motivo?: string }) => gravar('salao', v.motivo) },
        { text: 'Cliente desmarcou', role: 'destructive', handler: (v: { motivo?: string }) => gravar('cliente', v.motivo) },
      ],
    });
  };

  const remarcar = (a: Agendamento) => {
    const volta: Agendamento = { ...a, status: 'marcado', desmarcadoPor: undefined, desmarcadoEm: undefined, motivoDesmarcar: undefined };
    if (conflito(banco, volta)) {
      toast({ message: 'Esse horário já foi ocupado por outra cliente. Abra o horário e escolha outro.', duration: 3000, color: 'danger' });
      return;
    }
    alterar((b) => ({ ...b, agendamentos: b.agendamentos.map((x) => (x.id === a.id ? volta : x)) }));
  };

  const excluir = (a: Agendamento, depois?: () => void) =>
    alerta({
      header: 'Excluir agendamento?',
      message: `Apaga o horário de ${nomeCli(a)} de vez (some também do histórico e do caixa). Para só liberar o horário, use "Desmarcar".`,
      buttons: [
        'Voltar',
        {
          text: 'Excluir',
          role: 'destructive',
          handler: () => {
            alterar((b) => ({
              ...b,
              agendamentos: b.agendamentos.filter((x) => x.id !== a.id),
              materiais: ajustarEstoque(b.materiais, b.agendamentos.find((x) => x.id === a.id), undefined),
            }));
            toast({ message: 'Agendamento excluído.', duration: 1800 });
            depois?.();
          },
        },
      ],
    });

  /** Quantos serviços da visita ainda faltam concluir. */
  const pendentes = (a: Agendamento) => pendentesDaVisita(banco.agendamentos, a.grupoId).length;

  /** Botão "Concluir": se a visita tem mais de um serviço, pergunta se é a visita toda ou só este. */
  const concluirInteligente = (a: Agendamento, individual: (a: Agendamento) => void, visita: (grupoId: string) => void) => {
    const n = pendentes(a);
    if (a.grupoId && n >= 2)
      menu({
        header: `Concluir ${nomeCli(a)}`,
        buttons: [
          { text: `A visita toda (${n} serviços, um pagamento)`, handler: () => visita(a.grupoId!) },
          { text: 'Só este serviço', handler: () => individual(a) },
          { text: 'Voltar', role: 'cancel' },
        ],
      });
    else individual(a);
  };

  /** Menu "⋯" de um horário. */
  const abrirMenu = (
    a: Agendamento,
    abrir: (a: Agendamento) => void,
    concluir?: (a: Agendamento) => void,
    concluirVisita?: (grupoId: string) => void,
  ) =>
    menu({
      header: `${nomeCli(a)} · ${a.inicio}`,
      buttons: [
        ...(a.status === 'marcado' && a.grupoId && concluirVisita && pendentes(a) >= 2
          ? [{ text: `✓ Concluir a visita toda (${pendentes(a)} serviços)`, handler: () => concluirVisita(a.grupoId!) }]
          : []),
        ...(a.status === 'marcado' && concluir ? [{ text: '✓ Concluir só este serviço', handler: () => concluir(a) }] : []),
        { text: a.desconto ? `Desconto (${dinheiro(a.desconto)})` : 'Dar desconto', handler: () => desconto(a) },
        ...(a.status === 'cancelado'
          ? [{ text: 'Marcar de novo', handler: () => remarcar(a) }]
          : a.status === 'marcado'
            ? [{ text: 'Desmarcar', handler: () => desmarcar(a) }]
            : []),
        { text: 'Abrir / editar', handler: () => abrir({ ...a }) },
        { text: 'Excluir agendamento', role: 'destructive', handler: () => excluir(a) },
        { text: 'Fechar', role: 'cancel' },
      ],
    });

  return { desconto, desmarcar, remarcar, excluir, abrirMenu, concluirInteligente, pendentes };
}
