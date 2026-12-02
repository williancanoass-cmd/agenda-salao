import React, { useEffect, useMemo, useState } from 'react';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonLabel,
  IonModal,
  IonNote,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonTitle,
  IonToolbar,
  useIonAlert,
  useIonToast,
} from '@ionic/react';
import { add, ban, close, pricetag, trash } from 'ionicons/icons';
import { perguntarDesconto, useAcoesAgendamento } from './acoes';
import CalendarioMes from './CalendarioMes';
import { useDados } from '../data/store';
import { Agendamento, FORMAS_PAGAMENTO, FormaPagamento, NOME_STATUS } from '../data/types';
import {
  ajustarEstoque,
  dataBonita,
  diaDaSemana,
  hojeISO,
  montarSequencia,
  problemaSequencia,
  ServicoExtra,
  aplicarDesconto,
  valorComDesconto,
  dataCurta,
  historicoCliente,
  dinheiro,
  doDiaDaProfissional,
  duracaoDe,
  fecharAtendimento,
  horariosLivres,
  novoId,
  paraHora,
  paraMin,
  problemaHorario,
} from '../data/util';

interface Props {
  agendamento: Agendamento | null; // null = fechado
  onFechar: () => void;
  onConcluirVisita?: (grupoId: string) => void;
}

const AgendamentoModal: React.FC<Props> = ({ agendamento, onFechar, onConcluirVisita }) => {
  const { banco, alterar } = useDados();
  const [ag, setAg] = useState<Agendamento | null>(agendamento);
  const [novaCliente, setNovaCliente] = useState({ nome: '', telefone: '' });
  const [modoCliente, setModoCliente] = useState<'existente' | 'nova'>('existente');
  const [alerta] = useIonAlert();
  const [toast] = useIonToast();
  const acoes = useAcoesAgendamento();

  const [extras, setExtras] = useState<ServicoExtra[]>([]);
  const [verCal, setVerCal] = useState(false);
  const [mesCal, setMesCal] = useState((agendamento?.data ?? hojeISO()).slice(0, 7));

  useEffect(() => {
    setAg(agendamento);
    setExtras([]);
    setVerCal(false);
    setMesCal((agendamento?.data ?? hojeISO()).slice(0, 7));
    setNovaCliente({ nome: '', telefone: '' });
    setModoCliente(banco.clientes.length ? 'existente' : 'nova');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agendamento]);

  const existe = !!ag && banco.agendamentos.some((a) => a.id === ag.id);
  const profissionaisAtivas = banco.profissionais.filter((p) => p.ativo || p.id === ag?.profissionalId);
  const ligados = banco.servicos.filter((s) => !ag?.profissionalId || s.profissionalIds.includes(ag.profissionalId));
  // Profissional sem nenhum serviço ligado: mostra todos (e liga o escolhido a ela ao salvar)
  const semServicos = !!ag?.profissionalId && ligados.length === 0;
  const servicosDaProf = semServicos ? banco.servicos : ligados;
  const clientesOrdenadas = [...banco.clientes].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

  const livres = useMemo(() => {
    if (!ag || !banco.salao || !ag.profissionalId || !ag.servicoId) return [];
    const base = horariosLivres(banco, banco.salao, ag.data, ag.profissionalId, ag.servicoId, ag.id);
    if (!extras.some((e) => e.servicoId && e.profissionalId)) return base;
    // com mais de um serviço, só servem os horários em que a sequência inteira cabe
    return base.filter((h) => !problemaSequencia(banco, montarSequencia(banco, { ...ag, inicio: h }, extras), banco.salao?.fecha));
  }, [ag, banco, extras]);

  if (!ag) return <IonModal isOpen={false} />;

  const duracao = banco.servicos.find((x) => x.id === ag.servicoId)?.duracaoMin ?? 30;
  const grupoJunto = ag.grupoId ? banco.agendamentos.filter((x) => x.grupoId === ag.grupoId && x.id !== ag.id && x.status !== 'cancelado') : [];
  const previa = ag.inicio ? montarSequencia(banco, ag, extras) : [];
  const problemaPrevia = previa.length ? problemaSequencia(banco, previa, banco.salao?.fecha) : null;
  const precoTotal = [ag, ...previa].reduce((t, x) => t + (banco.servicos.find((sv) => sv.id === x.servicoId)?.preco ?? 0), 0);
  const ocupados = ag.profissionalId ? doDiaDaProfissional(banco, ag.data, ag.profissionalId, ag.id) : [];
  const problemaEscolhido = ag.inicio && ag.profissionalId && ag.servicoId && ag.status !== 'cancelado' ? problemaHorario(banco, ag) : null;
  const foraDoHorario =
    !!ag.inicio && !!banco.salao && (paraMin(ag.inicio) < paraMin(banco.salao.abre) || paraMin(ag.inicio) + duracao > paraMin(banco.salao.fecha));

  const salvar = () => {
    let clienteId = ag.clienteId;
    let clienteNova = null;
    if (modoCliente === 'nova') {
      if (!novaCliente.nome.trim()) return toast({ message: 'Informe o nome da cliente.', duration: 2000 });
      clienteNova = { id: novoId(), nome: novaCliente.nome.trim(), telefone: novaCliente.telefone.trim(), observacao: '' };
      clienteId = clienteNova.id;
    }
    if (!clienteId) return toast({ message: 'Escolha a cliente.', duration: 2000 });
    if (!ag.profissionalId || !ag.servicoId || !ag.inicio)
      return toast({ message: 'Preencha profissional, serviço e horário.', duration: 2000 });

    const antes = banco.agendamentos.find((a) => a.id === ag.id);
    let final: Agendamento = { ...ag, clienteId };
    if (final.status === 'concluido') {
      final = fecharAtendimento(banco, final, final.valor ?? valorComDesconto(banco, final));
      // Já estava concluído com o mesmo serviço: mantém o custo e o material da época
      if (antes?.status === 'concluido' && antes.servicoId === final.servicoId) {
        final = { ...final, custoMaterial: antes.custoMaterial, consumo: antes.consumo };
      }
    } else {
      final = { ...final, valor: undefined, formaPagamento: undefined, custoMaterial: undefined, comissao: undefined, consumo: undefined };
    }
    if (final.status !== 'cancelado') {
      const prob = problemaHorario(banco, final);
      if (prob) return toast({ message: prob, duration: 3500, color: 'danger' });
    }
    const sequencia = montarSequencia(banco, final, extras);
    if (sequencia.length) {
      final = { ...final, grupoId: final.grupoId ?? final.id };
      const prob = problemaSequencia(banco, sequencia);
      if (prob) return toast({ message: prob, duration: 4000, color: 'danger' });
    }

    alterar((b) => ({
      ...b,
      clientes: clienteNova ? [...b.clientes, clienteNova] : b.clientes,
      agendamentos: [
        ...(existe ? b.agendamentos.map((a) => (a.id === final.id ? final : a)) : [...b.agendamentos, final]),
        ...sequencia,
      ],
      materiais: ajustarEstoque(b.materiais, antes, final),
      servicos: b.servicos.map((sv) => {
        const quem = [final, ...sequencia].filter((x) => x.servicoId === sv.id && !sv.profissionalIds.includes(x.profissionalId)).map((x) => x.profissionalId);
        return quem.length ? { ...sv, profissionalIds: [...new Set([...sv.profissionalIds, ...quem])] } : sv;
      }),
    }));
    onFechar();
  };

  return (
    <IonModal isOpen={!!agendamento} onDidDismiss={onFechar}>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={onFechar}>Cancelar</IonButton>
          </IonButtons>
          <IonTitle>{existe ? 'Atendimento' : 'Novo horário'}</IonTitle>
          <IonButtons slot="end">
            <IonButton strong onClick={salvar}>
              Salvar
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        {existe && (
          <div className="acoes-topo">
            {ag.status === 'marcado' && ag.grupoId && onConcluirVisita && acoes.pendentes(ag) >= 2 && (
              <IonButton size="small" color="success" onClick={() => onConcluirVisita(ag.grupoId!)}>
                ✓ Concluir visita toda ({acoes.pendentes(ag)})
              </IonButton>
            )}
            <IonButton
              size="small"
              fill="outline"
              disabled={!ag.servicoId}
              onClick={() => perguntarDesconto(alerta, banco, ag, (d) => setAg(aplicarDesconto(banco, ag, d)))}
            >
              <IonIcon icon={pricetag} slot="start" /> {ag.desconto ? `Desconto ${dinheiro(ag.desconto)}` : 'Desconto'}
            </IonButton>
            {ag.status === 'marcado' && (
              <IonButton
                size="small"
                fill="outline"
                color="warning"
                onClick={() => {
                  const salvo = banco.agendamentos.find((a) => a.id === ag.id);
                  if (salvo) acoes.desmarcar(salvo, onFechar);
                }}
              >
                <IonIcon icon={ban} slot="start" /> Desmarcar
              </IonButton>
            )}
            <IonButton
              size="small"
              fill="outline"
              color="danger"
              onClick={() => {
                const salvo = banco.agendamentos.find((a) => a.id === ag.id);
                if (salvo) acoes.excluir(salvo, onFechar);
              }}
            >
              <IonIcon icon={trash} slot="start" /> Excluir
            </IonButton>
          </div>
        )}
        {ag.status === 'cancelado' && (
          <p className="aviso-erro">
            Este horário está DESMARCADO
            {ag.desmarcadoPor && ` (pel${ag.desmarcadoPor === 'cliente' ? 'a cliente' : 'o salão'}${ag.desmarcadoEm ? ` em ${dataCurta(ag.desmarcadoEm)}` : ''})`}
            {ag.motivoDesmarcar && `: ${ag.motivoDesmarcar}`}
          </p>
        )}
        <h3>Cliente</h3>
        {!existe && (
          <IonSegment value={modoCliente} onIonChange={(e) => setModoCliente(e.detail.value as 'existente' | 'nova')}>
            <IonSegmentButton value="existente">
              <IonLabel>Já cadastrada</IonLabel>
            </IonSegmentButton>
            <IonSegmentButton value="nova">
              <IonLabel>Nova cliente</IonLabel>
            </IonSegmentButton>
          </IonSegment>
        )}
        {modoCliente === 'existente' || existe ? (
          <IonSelect
            label="Cliente"
            labelPlacement="stacked"
            fill="outline"
            interface="action-sheet"
            className="ion-margin-top"
            value={ag.clienteId}
            onIonChange={(e) => {
              const c = banco.clientes.find((x) => x.id === e.detail.value);
              const hab = c?.servicoHabitualId;
              const usaHab = !ag.servicoId && hab && banco.servicos.some((x) => x.id === hab);
              setAg({ ...ag, clienteId: e.detail.value, servicoId: usaHab ? hab! : ag.servicoId, inicio: usaHab ? '' : ag.inicio });
            }}
          >
            {clientesOrdenadas.map((c) => (
              <IonSelectOption key={c.id} value={c.id}>
                {c.nome}
              </IonSelectOption>
            ))}
          </IonSelect>
        ) : (
          <>
            <IonInput
              className="ion-margin-top"
              label="Nome"
              labelPlacement="stacked"
              fill="outline"
              value={novaCliente.nome}
              onIonInput={(e) => setNovaCliente({ ...novaCliente, nome: String(e.detail.value ?? '') })}
            />
            <IonInput
              className="ion-margin-top"
              label="Telefone"
              labelPlacement="stacked"
              fill="outline"
              type="tel"
              value={novaCliente.telefone}
              onIonInput={(e) => setNovaCliente({ ...novaCliente, telefone: String(e.detail.value ?? '') })}
            />
          </>
        )}

        {(() => {
          const c = banco.clientes.find((x) => x.id === ag.clienteId);
          if (!c) return null;
          const h = historicoCliente(banco, c.id);
          const hab = banco.servicos.find((x) => x.id === c.servicoHabitualId)?.nome;
          if (!(c.destaque || c.molde || hab || h.ultimaData || h.desmarcouCliente)) return null;
          return (
            <div className="ficha-cliente">
              {h.ultimaData && (
                <div>
                  Última visita: <b>{dataCurta(h.ultimaData)}</b> · {h.ultimoServico} ({h.visitas} visita{h.visitas === 1 ? '' : 's'})
                </div>
              )}
              {hab && <div>Costuma fazer: <b>{hab}</b></div>}
              {c.molde && <div>Molde / formato: <b>{c.molde}</b></div>}
              {c.destaque && <div>⚠️ {c.destaque}</div>}
              {h.desmarcouCliente > 0 && (
                <div>
                  ↩️ Já desmarcou {h.desmarcouCliente} vez(es)
                  {h.ultimaDesmarcada?.motivoDesmarcar && ` · última: ${h.ultimaDesmarcada.motivoDesmarcar}`}
                </div>
              )}
            </div>
          );
        })()}

        <h3>Atendimento</h3>
        <IonSelect
          label="Profissional"
          labelPlacement="stacked"
          fill="outline"
          value={ag.profissionalId}
          onIonChange={(e) => {
            const pid = e.detail.value as string;
            const servOk = banco.servicos.find((s) => s.id === ag.servicoId)?.profissionalIds.includes(pid);
            setAg({ ...ag, profissionalId: pid, servicoId: servOk ? ag.servicoId : '' });
          }}
        >
          {profissionaisAtivas.map((p) => (
            <IonSelectOption key={p.id} value={p.id}>
              {p.nome}
            </IonSelectOption>
          ))}
        </IonSelect>
        <IonSelect
          className="ion-margin-top"
          label="Serviço"
          labelPlacement="stacked"
          fill="outline"
          value={ag.servicoId}
          onIonChange={(e) => setAg({ ...ag, servicoId: e.detail.value })}
        >
          {servicosDaProf.map((s) => (
            <IonSelectOption key={s.id} value={s.id}>
              {s.nome} ({s.duracaoMin} min)
            </IonSelectOption>
          ))}
        </IonSelect>
        {ag.status !== 'cancelado' && (
          <div className="extras">
            {grupoJunto.length > 0 && (
              <p>
                <small>Já marcado junto nesta visita: </small>
                {grupoJunto.map((g) => (
                  <span key={g.id} className="chip-servico">
                    {g.inicio} {banco.servicos.find((x) => x.id === g.servicoId)?.nome}
                  </span>
                ))}
              </p>
            )}
            {extras.map((e, i) => {
              const servsDaProf = banco.servicos.filter((sv) => !e.profissionalId || sv.profissionalIds.includes(e.profissionalId));
              return (
                <div className="linha-extra" key={i}>
                  <IonSelect
                    label={`${i + 2}º serviço`}
                    labelPlacement="stacked"
                    fill="outline"
                    interface="action-sheet"
                    value={e.servicoId}
                    onIonChange={(ev) => setExtras(extras.map((x, k) => (k === i ? { ...x, servicoId: ev.detail.value } : x)))}
                  >
                    {(servsDaProf.length ? servsDaProf : banco.servicos).map((sv) => (
                      <IonSelectOption key={sv.id} value={sv.id}>
                        {sv.nome} ({sv.duracaoMin} min)
                      </IonSelectOption>
                    ))}
                  </IonSelect>
                  <IonSelect
                    label="Com"
                    labelPlacement="stacked"
                    fill="outline"
                    value={e.profissionalId}
                    onIonChange={(ev) => setExtras(extras.map((x, k) => (k === i ? { ...x, profissionalId: ev.detail.value } : x)))}
                  >
                    {profissionaisAtivas.map((p) => (
                      <IonSelectOption key={p.id} value={p.id}>
                        {p.nome}
                      </IonSelectOption>
                    ))}
                  </IonSelect>
                  <IonButton fill="clear" color="danger" onClick={() => setExtras(extras.filter((_, k) => k !== i))} aria-label="Tirar serviço">
                    <IonIcon icon={close} />
                  </IonButton>
                </div>
              );
            })}
            <IonButton
              size="small"
              fill="outline"
              disabled={!ag.servicoId}
              onClick={() => setExtras([...extras, { servicoId: '', profissionalId: ag.profissionalId }])}
            >
              <IonIcon icon={add} slot="start" /> Adicionar outro serviço nesta visita
            </IonButton>
          </div>
        )}
        {semServicos && (
          <IonNote color="warning">
            Essa profissional ainda não tem serviços ligados a ela. Mostrando todos: o que você escolher passa a ser dela
            também (dá para ajustar em Equipe).
          </IonNote>
        )}
        <div className="campo-data" onClick={() => setVerCal(!verCal)}>
          <small>Data</small>
          <b>📅 {dataBonita(ag.data)}</b>
          <span>{verCal ? 'fechar' : 'trocar'}</span>
        </div>
        {verCal && (
          <CalendarioMes
            mes={mesCal}
            onMudarMes={setMesCal}
            selecionada={ag.data}
            bloquearPassado={!existe}
            contar={(d) =>
              banco.agendamentos.filter(
                (x) => x.data === d && x.status !== 'cancelado' && x.id !== ag.id && (!ag.profissionalId || x.profissionalId === ag.profissionalId),
              ).length
            }
            fechado={(d) => !!banco.salao && !banco.salao.diasAbertos.includes(diaDaSemana(d))}
            onEscolher={(d) => {
              setAg({ ...ag, data: d, inicio: d === ag.data ? ag.inicio : '' });
              setVerCal(false);
            }}
          />
        )}
        {verCal && <IonNote>O número em cada dia é quantos horários {ag.profissionalId ? 'essa profissional' : 'o salão'} já tem.</IonNote>}

        <h3>Horário</h3>
        {ag.profissionalId && ag.servicoId ? (
          <>
            {ocupados.length > 0 && (
              <div className="ocupados">
                <small>Já marcado com essa profissional neste dia:</small>
                {ocupados.map((o) => (
                  <div key={o.id}>
                    ⛔ {o.inicio}–{paraHora(paraMin(o.inicio) + duracaoDe(banco, o))} ·{' '}
                    {banco.clientes.find((c) => c.id === o.clienteId)?.nome ?? 'cliente'}
                  </div>
                ))}
              </div>
            )}
            <small>
              Horários livres para {duracao + previa.reduce((t, x) => t + duracaoDe(banco, x), 0) || duracao} min
              {extras.length > 0 && ' (todos os serviços em sequência)'} — o próximo abre assim que o anterior termina:
            </small>
            {livres.length ? (
              <div className="horarios">
                {livres.map((h) => (
                  <IonButton key={h} size="small" fill={ag.inicio === h ? 'solid' : 'outline'} onClick={() => setAg({ ...ag, inicio: h })}>
                    {h}
                  </IonButton>
                ))}
              </div>
            ) : (
              <IonNote>Sem horário livre nesse dia para essa profissional.</IonNote>
            )}
            <IonInput
              className="ion-margin-top"
              label="Ou digite o horário que a cliente quer"
              labelPlacement="stacked"
              fill="outline"
              type="time"
              value={ag.inicio}
              onIonChange={(e) => setAg({ ...ag, inicio: String(e.detail.value ?? '') })}
            />
            {ag.inicio && (
              <p className={problemaEscolhido ? 'aviso-erro' : ''}>
                {problemaEscolhido ? (
                  <>⛔ {problemaEscolhido}</>
                ) : (
                  <>
                    ✅ Das <b>{ag.inicio}</b> às <b>{paraHora(paraMin(ag.inicio) + duracao)}</b>
                    {foraDoHorario && ' (fora do horário do salão)'}
                  </>
                )}
              </p>
            )}
            {ag.inicio && previa.length > 0 && (
              <div className={'sequencia' + (problemaPrevia ? ' aviso-erro' : '')}>
                <b>Sequência da visita:</b>
                {[ag, ...previa].map((x, i) => (
                  <div key={i}>
                    {i + 1}. {x.inicio}–{paraHora(paraMin(x.inicio) + duracaoDe(banco, x))} ·{' '}
                    {banco.servicos.find((sv) => sv.id === x.servicoId)?.nome ?? '—'} com{' '}
                    {banco.profissionais.find((p) => p.id === x.profissionalId)?.nome ?? '—'}
                  </div>
                ))}
                {problemaPrevia ? <div>⛔ {problemaPrevia}</div> : <div>Total: {dinheiro(precoTotal)}</div>}
              </div>
            )}
          </>
        ) : (
          <IonNote>Escolha a profissional e o serviço para ver os horários livres.</IonNote>
        )}

        {existe && (
          <IonSelect
            className="ion-margin-top"
            label="Situação"
            labelPlacement="stacked"
            fill="outline"
            value={ag.status}
            onIonChange={(e) => {
              const st = e.detail.value;
              setAg({ ...ag, status: st, valor: st === 'concluido' ? ag.valor ?? valorComDesconto(banco, ag) : ag.valor });
            }}
          >
            <IonSelectOption value="marcado">{NOME_STATUS.marcado}</IonSelectOption>
            <IonSelectOption value="concluido">{NOME_STATUS.concluido}</IonSelectOption>
            <IonSelectOption value="cancelado">{NOME_STATUS.cancelado}</IonSelectOption>
          </IonSelect>
        )}
        {ag.status === 'concluido' && (
          <div className="caixa-pagamento">
            <h3>Pagamento</h3>
            {(() => {
              const preco = banco.servicos.find((x) => x.id === ag.servicoId)?.preco ?? 0;
              return (
                <p>
                  Preço {dinheiro(preco)}
                  {ag.desconto ? ` − desconto ${dinheiro(ag.desconto)} = ${dinheiro(Math.max(0, preco - ag.desconto))}` : ''}
                  {' '}
                  <IonButton
                    size="small"
                    fill="clear"
                    onClick={() =>
                      perguntarDesconto(alerta, banco, ag, (d) => setAg({ ...aplicarDesconto(banco, ag, d), valor: Math.max(0, preco - d) }))
                    }
                  >
                    <IonIcon icon={pricetag} slot="start" /> {ag.desconto ? 'mudar desconto' : 'dar desconto'}
                  </IonButton>
                </p>
              );
            })()}
            <IonInput
              label="Valor recebido (R$)"
              labelPlacement="stacked"
              fill="outline"
              type="number"
              inputmode="decimal"
              value={ag.valor ?? 0}
              onIonInput={(e) => setAg({ ...ag, valor: Number(String(e.detail.value).replace(',', '.')) || 0 })}
            />
            <IonSelect
              className="ion-margin-top"
              label="Forma de pagamento"
              labelPlacement="stacked"
              fill="outline"
              value={ag.formaPagamento ?? 'pix'}
              onIonChange={(e) => setAg({ ...ag, formaPagamento: e.detail.value as FormaPagamento })}
            >
              {Object.entries(FORMAS_PAGAMENTO).map(([k, v]) => (
                <IonSelectOption key={k} value={k}>
                  {v}
                </IonSelectOption>
              ))}
            </IonSelect>
            {(() => {
              const pf = banco.profissionais.find((x) => x.id === ag.profissionalId);
              const pct = pf?.comissaoPct ?? 0;
              return pct > 0 ? (
                <IonNote>
                  Comissão de {pf?.nome}: {pct}% = {dinheiro(((ag.valor ?? 0) * pct) / 100)}
                </IonNote>
              ) : null;
            })()}
          </div>
        )}
        <IonTextarea
          className="ion-margin-top"
          label="Observação"
          labelPlacement="stacked"
          fill="outline"
          autoGrow
          value={ag.observacao}
          onIonInput={(e) => setAg({ ...ag, observacao: String(e.detail.value ?? '') })}
        />
      </IonContent>
    </IonModal>
  );
};

export default AgendamentoModal;
