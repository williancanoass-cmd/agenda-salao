import React, { useRef, useState } from 'react';
import { IonButton, IonIcon, IonNote } from '@ionic/react';
import { add, chevronBack, chevronForward, ellipsisVertical } from 'ionicons/icons';
import { useAcoesAgendamento } from '../components/acoes';
import ConcluirVisita from '../components/ConcluirVisita';
import { useDados } from '../data/store';
import { Agendamento } from '../data/types';
import { alertaDesmarcou, alertaSumida, linkWhatsApp, valorComDesconto, dataBonita, dataCurta, historicoCliente, diaDaSemana, dinheiro, duracaoDe, hojeISO, novoId, paraHora, paraMin, somarDias } from '../data/util';
import AgendamentoModal from '../components/AgendamentoModal';

const DIAS = 14; // hoje + 13 dias para a frente

/** Página inicial: resumo da agenda dia a dia, arrastando para o lado. */
const Inicio: React.FC<{ irParaAgenda: (data: string) => void }> = ({ irParaAgenda }) => {
  const { banco } = useDados();
  const [aberto, setAberto] = useState<Agendamento | null>(null);
  const acoes = useAcoesAgendamento();
  const [visita, setVisita] = useState<string | null>(null);
  const concluir = (a: Agendamento) => setAberto({ ...a, status: 'concluido', valor: valorComDesconto(banco, a), formaPagamento: 'pix' });
  const [indice, setIndice] = useState(0);
  const trilho = useRef<HTMLDivElement>(null);
  const hoje = hojeISO();
  const dias = Array.from({ length: DIAS }, (_, i) => somarDias(hoje, i));
  const ativas = banco.profissionais.filter((p) => p.ativo);
  const sumidas = banco.clientes
    .map((c) => ({ c, ...alertaSumida(banco, c.id) }))
    .filter((x) => x.nivel !== 'ok' && !alertaDesmarcou(banco, x.c.id))
    .sort((a, b) => (b.dias ?? 0) - (a.dias ?? 0));
  const desmarcaram = banco.clientes
    .map((c) => ({ c, d: alertaDesmarcou(banco, c.id) }))
    .filter((x): x is { c: (typeof banco.clientes)[number]; d: NonNullable<ReturnType<typeof alertaDesmarcou>> } => !!x.d)
    .sort((a, b) => b.d.dias - a.d.dias);

  const irPara = (i: number) => {
    const el = trilho.current;
    if (!el) return;
    const alvo = Math.max(0, Math.min(DIAS - 1, i));
    el.scrollTo({ left: alvo * el.clientWidth, behavior: 'smooth' });
  };

  const novo = (data: string) =>
    setAberto({
      id: novoId(),
      data,
      inicio: '',
      profissionalId: ativas.length === 1 ? ativas[0].id : '',
      servicoId: '',
      clienteId: '',
      status: 'marcado',
      observacao: '',
    });

  const rotuloDia = (d: string, i: number) => (i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : dataBonita(d).split(',')[0]);

  return (
    <>
      <div className="inicio-topo">
        <IonButton fill="clear" disabled={indice === 0} onClick={() => irPara(indice - 1)} aria-label="Dia anterior">
          <IonIcon icon={chevronBack} />
        </IonButton>
        <div className="pontos">
          {dias.map((d, i) => (
            <span key={d} className={i === indice ? 'ativo' : ''} onClick={() => irPara(i)} />
          ))}
        </div>
        <IonButton fill="clear" disabled={indice === DIAS - 1} onClick={() => irPara(indice + 1)} aria-label="Próximo dia">
          <IonIcon icon={chevronForward} />
        </IonButton>
      </div>

      <div
        className="trilho"
        ref={trilho}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndice(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
        }}
      >
        {dias.map((d, i) => {
          const lista = banco.agendamentos
            .filter((a) => a.data === d && a.status !== 'cancelado')
            .sort((a, b) => a.inicio.localeCompare(b.inicio) || a.profissionalId.localeCompare(b.profissionalId));
          const previsto = lista
            .filter((a) => a.status === 'marcado')
            .reduce((t, a) => t + valorComDesconto(banco, a), 0);
          const recebido = lista.filter((a) => a.status === 'concluido').reduce((t, a) => t + (a.valor ?? 0), 0);
          const fechado = banco.salao && !banco.salao.diasAbertos.includes(diaDaSemana(d));
          return (
            <section className="cartao-dia" key={d}>
              <header>
                <div>
                  <b>{rotuloDia(d, i)}</b>
                  <small>{dataBonita(d)}</small>
                </div>
                <IonButton size="small" onClick={() => novo(d)} disabled={!ativas.length || !banco.servicos.length}>
                  <IonIcon icon={add} slot="start" /> Marcar
                </IonButton>
              </header>
              <div className="resumo-linha">
                <span>
                  <b>{lista.length}</b> atendimento{lista.length === 1 ? '' : 's'}
                </span>
                <span>
                  previsto <b>{dinheiro(previsto)}</b>
                </span>
                {recebido > 0 && (
                  <span>
                    recebido <b>{dinheiro(recebido)}</b>
                  </span>
                )}
              </div>

              {fechado && <IonNote className="ion-padding-horizontal">Dia marcado como fechado.</IonNote>}
              {lista.length === 0 && !fechado && <p className="vazio">Nenhum horário marcado.</p>}

              <ul className="lista-dia">
                {lista.map((a) => {
                  const c = banco.clientes.find((x) => x.id === a.clienteId);
                  const s = banco.servicos.find((x) => x.id === a.servicoId);
                  const p = banco.profissionais.find((x) => x.id === a.profissionalId);
                  return (
                    <li key={a.id} onClick={() => setAberto({ ...a })} className={a.status === 'concluido' ? 'feito' : ''}>
                      <span className="barra" style={{ background: p?.cor ?? '#999' }} />
                      <div className="hora">
                        {a.inicio}
                        <small>{paraHora(paraMin(a.inicio) + duracaoDe(banco, a))}</small>
                      </div>
                      <div className="info">
                        <b>
                          {c?.nome ?? 'Cliente apagada'} {a.status === 'concluido' && '✓'}
                        </b>
                        <small>
                          {s?.nome ?? 'Serviço'}
                          {ativas.length > 1 && ` · ${p?.nome ?? ''}`}
                          {c?.molde && ` · molde ${c.molde}`}
                          {a.status === 'marcado' && a.desconto ? ` · desconto ${dinheiro(a.desconto)}` : ''}
                        </small>
                        {c &&
                          (() => {
                            const h = historicoCliente(banco, c.id);
                            const anterior = h.todos.find((x) => x.status === 'concluido' && x.id !== a.id && x.data <= a.data);
                            return anterior ? (
                              <small>
                                Última vez: {dataCurta(anterior.data)} ·{' '}
                                {banco.servicos.find((x) => x.id === anterior.servicoId)?.nome ?? ''}
                              </small>
                            ) : (
                              <small>Primeira visita ✨</small>
                            );
                          })()}
                        {c?.destaque && <div className="destaque">⚠️ {c.destaque}</div>}
                        {c &&
                          (() => {
                            const n = historicoCliente(banco, c.id).desmarcouCliente;
                            return n > 0 ? <small className="nota-desmarcou">↩️ já desmarcou {n} vez(es)</small> : null;
                          })()}
                      </div>
                      {a.status === 'marcado' && (
                        <IonButton
                          size="small"
                          fill="outline"
                          className="btn-concluir"
                          onClick={(e) => {
                            e.stopPropagation();
                            acoes.concluirInteligente(a, concluir, setVisita);
                          }}
                        >
                          Concluir
                        </IonButton>
                      )}
                      <IonButton
                        size="small"
                        fill="clear"
                        className="btn-concluir"
                        aria-label="Mais opções"
                        onClick={(e) => {
                          e.stopPropagation();
                          acoes.abrirMenu(a, setAberto, concluir, setVisita);
                        }}
                      >
                        <IonIcon icon={ellipsisVertical} />
                      </IonButton>
                    </li>
                  );
                })}
              </ul>
              <IonButton fill="clear" size="small" expand="block" onClick={() => irParaAgenda(d)}>
                Ver na agenda completa
              </IonButton>
              {i === 0 && desmarcaram.length > 0 && (
                <div className="sumidas resgatar">
                  <b>↩️ Desmarcaram e ainda não voltaram</b>
                  {desmarcaram.slice(0, 8).map(({ c, d }) => (
                    <div key={c.id} className="linha-sumida txt-desmarcou">
                      <span>
                        {c.nome} · há {d.dias} dia{d.dias === 1 ? '' : 's'}
                        {d.motivo && <small> ({d.motivo})</small>}
                      </span>
                      {linkWhatsApp(c.telefone) && (
                        <IonButton
                          size="small"
                          fill="clear"
                          color="tertiary"
                          onClick={() => {
                            const url = linkWhatsApp(
                              c.telefone,
                              `Oi ${c.nome.split(' ')[0]}! Tudo bem? Vi que você precisou desmarcar seu horário${banco.salao?.nome ? ` no ${banco.salao.nome}` : ''}. Quer que eu já reserve um novo dia pra você? 💅`,
                            );
                            if (url) window.open(url, '_system');
                          }}
                        >
                          Remarcar
                        </IonButton>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {i === 0 && sumidas.length > 0 && (
                <div className="sumidas">
                  <b>⏰ Clientes sem vir há mais de 30 dias</b>
                  {sumidas.slice(0, 8).map(({ c, dias, nivel }) => (
                    <div key={c.id} className={'linha-sumida txt-' + nivel}>
                      <span>
                        {c.nome} · há {dias} dias
                      </span>
                      {linkWhatsApp(c.telefone) && (
                        <IonButton
                          size="small"
                          fill="clear"
                          color="success"
                          onClick={() => {
                            const url = linkWhatsApp(
                              c.telefone,
                              `Oi ${c.nome.split(' ')[0]}! Tudo bem? Faz um tempinho que você não vem${banco.salao?.nome ? ` no ${banco.salao.nome}` : ''}. Quer que eu reserve um horário pra você? 💅`,
                            );
                            if (url) window.open(url, '_system');
                          }}
                        >
                          Chamar
                        </IonButton>
                      )}
                    </div>
                  ))}
                  {sumidas.length > 8 && <small>e mais {sumidas.length - 8} na aba Clientes</small>}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {!ativas.length && (
        <div className="ion-padding">
          <IonNote>
            Para começar, vá em <b>Equipe</b> e cadastre as profissionais e os serviços.
          </IonNote>
        </div>
      )}

      <AgendamentoModal
        agendamento={aberto}
        onFechar={() => setAberto(null)}
        onConcluirVisita={(g) => {
          setAberto(null);
          setVisita(g);
        }}
      />
      <ConcluirVisita grupoId={visita} onFechar={() => setVisita(null)} />
    </>
  );
};

export default Inicio;
