import React, { useState } from 'react';
import {
  IonButton,
  IonFab,
  IonFabButton,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonSegment,
  IonSegmentButton,
  IonToolbar,
} from '@ionic/react';
import { add, chevronBack, chevronForward, ellipsisVertical } from 'ionicons/icons';
import { useAcoesAgendamento } from '../components/acoes';
import ConcluirVisita from '../components/ConcluirVisita';
import CalendarioMes from '../components/CalendarioMes';
import { useDados } from '../data/store';
import { Agendamento } from '../data/types';
import { valorComDesconto, dataBonita, diaDaSemana, dinheiro, duracaoDe, hojeISO, novoId, paraHora, paraMin, somarDias } from '../data/util';
import { FORMAS_PAGAMENTO } from '../data/types';
import AgendamentoModal from '../components/AgendamentoModal';

const Agenda: React.FC<{ dataInicial?: string }> = ({ dataInicial }) => {
  const { banco } = useDados();
  const [data, setData] = useState(dataInicial ?? hojeISO());
  const [filtro, setFiltro] = useState<string>('todas');
  const [modo, setModo] = useState<'dia' | 'mes'>('dia');
  const [mesCal, setMesCal] = useState((dataInicial ?? hojeISO()).slice(0, 7));
  const contarDia = (d: string) =>
    banco.agendamentos.filter((a) => a.data === d && a.status !== 'cancelado' && (filtro === 'todas' || a.profissionalId === filtro)).length;
  const [aberto, setAberto] = useState<Agendamento | null>(null);
  const acoes = useAcoesAgendamento();
  const [visita, setVisita] = useState<string | null>(null);

  const salao = banco.salao!;
  const fechado = !salao.diasAbertos.includes(diaDaSemana(data));
  const ativas = banco.profissionais.filter((p) => p.ativo);

  const doDia = banco.agendamentos
    .filter((a) => a.data === data && (filtro === 'todas' || a.profissionalId === filtro))
    .sort((a, b) => a.inicio.localeCompare(b.inicio));

  const recebido = doDia.filter((a) => a.status === 'concluido').reduce((t, a) => t + (a.valor ?? 0), 0);
  const previsto = doDia
    .filter((a) => a.status === 'marcado')
    .reduce((t, a) => t + valorComDesconto(banco, a), 0);

  const concluir = (a: Agendamento) =>
    setAberto({ ...a, status: 'concluido', valor: valorComDesconto(banco, a), formaPagamento: 'pix' });

  const novo = () =>
    setAberto({
      id: novoId(),
      data,
      inicio: '',
      profissionalId: filtro !== 'todas' ? filtro : ativas.length === 1 ? ativas[0].id : '',
      servicoId: '',
      clienteId: '',
      status: 'marcado',
      observacao: '',
    });

  const prontoParaAgendar = ativas.length > 0 && banco.servicos.length > 0;

  return (
    <>
      <IonSegment value={modo} onIonChange={(e) => {
        const m = e.detail.value as 'dia' | 'mes';
        if (m === 'mes') setMesCal(data.slice(0, 7));
        setModo(m);
      }}>
        <IonSegmentButton value="dia">
          <IonLabel>Dia</IonLabel>
        </IonSegmentButton>
        <IonSegmentButton value="mes">
          <IonLabel>Calendário do mês</IonLabel>
        </IonSegmentButton>
      </IonSegment>

      {modo === 'dia' && (
        <IonToolbar>
          <IonButton slot="start" fill="clear" onClick={() => setData(somarDias(data, -1))} aria-label="Dia anterior">
            <IonIcon icon={chevronBack} />
          </IonButton>
          <div className="titulo-dia" onClick={() => { setMesCal(data.slice(0, 7)); setModo('mes'); }}>
            <b>{dataBonita(data)}</b>
            <small> 📅 trocar dia</small>
          </div>
          <IonButton slot="end" fill="clear" onClick={() => setData(somarDias(data, 1))} aria-label="Próximo dia">
            <IonIcon icon={chevronForward} />
          </IonButton>
        </IonToolbar>
      )}
      {modo === 'dia' && data !== hojeISO() && (
        <div className="ion-text-center">
          <IonButton size="small" fill="clear" onClick={() => setData(hojeISO())}>
            Voltar para hoje
          </IonButton>
        </div>
      )}

      {ativas.length > 1 && (
        <IonSegment scrollable value={filtro} onIonChange={(e) => setFiltro(String(e.detail.value))}>
          <IonSegmentButton value="todas">
            <IonLabel>Todas</IonLabel>
          </IonSegmentButton>
          {ativas.map((p) => (
            <IonSegmentButton key={p.id} value={p.id}>
              <IonLabel>{p.nome}</IonLabel>
            </IonSegmentButton>
          ))}
        </IonSegment>
      )}

      {modo === 'mes' && (
        <div className="ion-padding-horizontal">
          <CalendarioMes
            mes={mesCal}
            onMudarMes={setMesCal}
            selecionada={data}
            contar={contarDia}
            fechado={(d) => !!banco.salao && !banco.salao.diasAbertos.includes(diaDaSemana(d))}
            onEscolher={(d) => {
              setData(d);
              setModo('dia');
            }}
          />
          <IonNote>O número em cada dia é a quantidade de horários marcados. Toque num dia para abrir.</IonNote>
        </div>
      )}

      {modo === 'dia' && !prontoParaAgendar && (
        <div className="ion-padding">
          <IonNote>
            Para começar, vá em <b>Equipe</b> e cadastre as profissionais e os serviços.
          </IonNote>
        </div>
      )}
      {modo === 'dia' && fechado && (
        <div className="ion-padding">
          <IonNote>O salão está marcado como fechado neste dia (ver Ajustes).</IonNote>
        </div>
      )}

      {modo === 'dia' && (
      <IonList>
          {doDia.length === 0 && prontoParaAgendar && (
            <IonItem lines="none">
              <IonNote>Nenhum horário marcado neste dia.</IonNote>
            </IonItem>
          )}
          {doDia.map((a) => {
            const p = banco.profissionais.find((x) => x.id === a.profissionalId);
            const s = banco.servicos.find((x) => x.id === a.servicoId);
            const c = banco.clientes.find((x) => x.id === a.clienteId);
            const fim = paraHora(paraMin(a.inicio) + duracaoDe(banco, a));
            return (
              <IonItem key={a.id} button onClick={() => setAberto({ ...a })} className={'ag-' + a.status}>
                <span className="barra" style={{ background: p?.cor ?? '#999' }} slot="start" />
                <IonLabel>
                  <h2>
                    {a.inicio}–{fim} · {c?.nome ?? 'Cliente apagada'}
                  </h2>
                  <p>
                    {s?.nome ?? 'Serviço'} · {p?.nome ?? '—'}
                    {a.status === 'cancelado' && ' · DESMARCADO'}
                    {a.status === 'marcado' && a.desconto ? ` · desconto ${dinheiro(a.desconto)}` : ''}
                    {a.status === 'concluido' &&
                      ` · ✓ ${dinheiro(a.valor ?? 0)} (${FORMAS_PAGAMENTO[a.formaPagamento ?? 'outro']})`}
                  </p>
                </IonLabel>
                {a.status === 'marcado' && (
                  <IonButton
                    slot="end"
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      acoes.concluirInteligente(a, concluir, setVisita);
                    }}
                  >
                    Concluir
                  </IonButton>
                )}
                <IonButton
                  slot="end"
                  fill="clear"
                  aria-label="Mais opções"
                  onClick={(e) => {
                    e.stopPropagation();
                    acoes.abrirMenu(a, setAberto, concluir, setVisita);
                  }}
                >
                  <IonIcon icon={ellipsisVertical} />
                </IonButton>
              </IonItem>
            );
          })}
        </IonList>
      )}

      {modo === 'dia' && doDia.length > 0 && (
        <div className="ion-padding">
          <IonNote>
            Recebido: <b>{dinheiro(recebido)}</b> · Ainda por atender: <b>{dinheiro(previsto)}</b>
          </IonNote>
        </div>
      )}

      {prontoParaAgendar && (
        <IonFab slot="fixed" vertical="bottom" horizontal="end">
          <IonFabButton onClick={novo} aria-label="Novo horário">
            <IonIcon icon={add} />
          </IonFabButton>
        </IonFab>
      )}

      {salao && (
        <AgendamentoModal
          agendamento={aberto}
          onFechar={() => setAberto(null)}
          onConcluirVisita={(g) => {
            setAberto(null);
            setVisita(g);
          }}
        />
      )}
      <ConcluirVisita grupoId={visita} onFechar={() => setVisita(null)} />
    </>
  );
};

export default Agenda;
