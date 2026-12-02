import React, { useMemo, useState } from 'react';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonModal,
  IonNote,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonTitle,
  IonToolbar,
  useIonAlert,
} from '@ionic/react';
import { add, cloudDownload, trash } from 'ionicons/icons';
import ImportarClientes from '../components/ImportarClientes';
import { useDados } from '../data/store';
import { Cliente } from '../data/types';
import { alertaDesmarcou, alertaSumida, dataBonita, dataCurta, dinheiro, historicoCliente, linkWhatsApp, novoId } from '../data/util';

const Clientes: React.FC = () => {
  const { banco, alterar } = useDados();
  const [busca, setBusca] = useState('');
  const [soSumidas, setSoSumidas] = useState(false);
  const [soDesmarcou, setSoDesmarcou] = useState(false);
  const abrirWhats = (nome: string, tel: string, desmarcou = false) => {
    const primeiro = nome.split(' ')[0];
    const url = linkWhatsApp(
      tel,
      desmarcou
        ? `Oi ${primeiro}! Tudo bem? Vi que você precisou desmarcar seu horário${banco.salao?.nome ? ` no ${banco.salao.nome}` : ''}. Quer que eu já reserve um novo dia pra você? 💅`
        : `Oi ${primeiro}! Tudo bem? Faz um tempinho que você não vem${banco.salao?.nome ? ` no ${banco.salao.nome}` : ''}. Quer que eu reserve um horário pra você? 💅`,
    );
    if (url) window.open(url, '_system');
  };
  const [editando, setEditando] = useState<Cliente | null>(null);
  const [alerta] = useIonAlert();
  const [importando, setImportando] = useState(false);

  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return [...banco.clientes]
      .filter((c) => !q || c.nome.toLowerCase().includes(q) || c.telefone.includes(q))
      .filter((c) => !soSumidas || alertaSumida(banco, c.id).nivel !== 'ok')
      .filter((c) => !soDesmarcou || !!alertaDesmarcou(banco, c.id))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [banco, busca, soSumidas, soDesmarcou]);

  const salvar = () => {
    if (!editando || !editando.nome.trim()) return;
    alterar((b) => ({
      ...b,
      clientes: b.clientes.some((c) => c.id === editando.id)
        ? b.clientes.map((c) => (c.id === editando.id ? editando : c))
        : [...b.clientes, editando],
    }));
    setEditando(null);
  };

  // Exclusão da cliente e de todo o histórico dela (direito de exclusão - LGPD)
  const excluir = (c: Cliente) =>
    alerta({
      header: `Apagar ${c.nome}?`,
      message: 'Apaga a cliente e todos os horários dela, inclusive o histórico. Não dá para desfazer.',
      buttons: [
        'Cancelar',
        {
          text: 'Apagar',
          role: 'destructive',
          handler: () => {
            alterar((b) => ({
              ...b,
              clientes: b.clientes.filter((x) => x.id !== c.id),
              agendamentos: b.agendamentos.filter((a) => a.clienteId !== c.id),
            }));
            setEditando(null);
          },
        },
      ],
    });

  const resumo = historicoCliente(banco, editando?.id ?? '');

  return (
    <>
      <IonSearchbar placeholder="Buscar por nome ou telefone" value={busca} onIonInput={(e) => setBusca(e.detail.value ?? '')} />
      <div className="ion-padding-horizontal">
        <IonButton expand="block" fill="outline" size="small" onClick={() => setImportando(true)}>
          <IonIcon icon={cloudDownload} slot="start" /> Importar do WhatsApp ou do Excel
        </IonButton>
      </div>
      <ImportarClientes aberto={importando} onFechar={() => setImportando(false)} />
      {(() => {
        const n = banco.clientes.filter((c) => alertaSumida(banco, c.id).nivel !== 'ok').length;
        const nd = banco.clientes.filter((c) => !!alertaDesmarcou(banco, c.id)).length;
        return n > 0 || nd > 0 ? (
          <div className="ion-padding-horizontal ion-padding-top">
            {n > 0 && (
              <IonButton size="small" color="warning" fill={soSumidas ? 'solid' : 'outline'} onClick={() => { setSoSumidas(!soSumidas); setSoDesmarcou(false); }}>
                {soSumidas ? 'Mostrar todas' : `⏰ ${n} sem vir há +30 dias`}
              </IonButton>
            )}
            {nd > 0 && (
              <IonButton size="small" color="tertiary" fill={soDesmarcou ? 'solid' : 'outline'} onClick={() => { setSoDesmarcou(!soDesmarcou); setSoSumidas(false); }}>
                {soDesmarcou ? 'Mostrar todas' : `↩️ ${nd} desmarcaram (resgatar)`}
              </IonButton>
            )}
          </div>
        ) : null;
      })()}
      <IonList>
        {lista.length === 0 && (
          <IonItem lines="none">
            <IonNote>Nenhuma cliente cadastrada ainda.</IonNote>
          </IonItem>
        )}
        {lista.map((c) => (
          <IonItem key={c.id} button onClick={() => setEditando({ ...c })} className={alertaDesmarcou(banco, c.id) ? 'cli-desmarcou' : 'cli-' + alertaSumida(banco, c.id).nivel}>
            <IonLabel>
              <h3>{c.nome}</h3>
              <p>
                {c.telefone}
                {c.servicoHabitualId && ` · ${banco.servicos.find((x) => x.id === c.servicoHabitualId)?.nome ?? ''}`}
                {c.molde && ` · molde: ${c.molde}`}
              </p>
              {(() => {
                const h = historicoCliente(banco, c.id);
                const al = alertaSumida(banco, c.id);
                const dm = alertaDesmarcou(banco, c.id);
                return (
                  <>
                  {dm && (
                    <p className="txt-desmarcou">
                      ↩️ Desmarcou {dm.dias === 0 ? 'hoje' : `há ${dm.dias} dia${dm.dias === 1 ? '' : 's'}`} e ainda não voltou
                      {dm.motivo && ` · ${dm.motivo}`}
                    </p>
                  )}
                  <p className={al.nivel !== 'ok' ? 'txt-' + al.nivel : ''}>
                    {al.nivel !== 'ok' && '⏰ '}
                    {h.ultimaData
                      ? `Última visita: ${dataCurta(h.ultimaData)} (${h.diasDesde === 0 ? 'hoje' : `há ${h.diasDesde} dias`}) · ${h.ultimoServico} · média ${dinheiro(h.mediaPorVisita)}`
                      : 'Ainda sem visitas concluídas'}
                  </p>
                  </>
                );
              })()}
            </IonLabel>
            {(alertaSumida(banco, c.id).nivel !== 'ok' || !!alertaDesmarcou(banco, c.id)) && linkWhatsApp(c.telefone) && (
              <IonButton
                slot="end"
                size="small"
                color="success"
                fill="outline"
                onClick={(e) => {
                  e.stopPropagation();
                  abrirWhats(c.nome, c.telefone, !!alertaDesmarcou(banco, c.id));
                }}
              >
                {alertaDesmarcou(banco, c.id) ? 'Remarcar' : 'Chamar'}
              </IonButton>
            )}
          </IonItem>
        ))}
      </IonList>

      <IonFab slot="fixed" vertical="bottom" horizontal="end">
        <IonFabButton onClick={() => setEditando({ id: novoId(), nome: '', telefone: '', observacao: '' })}>
          <IonIcon icon={add} />
        </IonFabButton>
      </IonFab>

      <IonModal isOpen={!!editando} onDidDismiss={() => setEditando(null)}>
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonButton onClick={() => setEditando(null)}>Cancelar</IonButton>
            </IonButtons>
            <IonTitle>Cliente</IonTitle>
            <IonButtons slot="end">
              <IonButton strong onClick={salvar}>
                Salvar
              </IonButton>
            </IonButtons>
          </IonToolbar>
        </IonHeader>
        {editando && (
          <IonContent className="ion-padding">
            <IonInput
              label="Nome"
              labelPlacement="stacked"
              fill="outline"
              value={editando.nome}
              onIonInput={(e) => setEditando({ ...editando, nome: String(e.detail.value ?? '') })}
            />
            <IonInput
              className="ion-margin-top"
              label="Telefone"
              labelPlacement="stacked"
              fill="outline"
              type="tel"
              value={editando.telefone}
              onIonInput={(e) => setEditando({ ...editando, telefone: String(e.detail.value ?? '') })}
            />
            {linkWhatsApp(editando.telefone) && (
              <IonButton size="small" color="success" fill="outline" className="ion-margin-top" onClick={() => abrirWhats(editando.nome, editando.telefone)}>
                Conversar no WhatsApp
              </IonButton>
            )}
            <h3>Detalhes da cliente</h3>
            <IonSelect
              label="Serviço que costuma fazer"
              labelPlacement="stacked"
              fill="outline"
              interface="action-sheet"
              value={editando.servicoHabitualId ?? ''}
              onIonChange={(e) => setEditando({ ...editando, servicoHabitualId: e.detail.value || undefined })}
            >
              <IonSelectOption value="">(nenhum)</IonSelectOption>
              {banco.servicos.map((sv) => (
                <IonSelectOption key={sv.id} value={sv.id}>
                  {sv.nome}
                </IonSelectOption>
              ))}
            </IonSelect>
            <IonInput
              className="ion-margin-top"
              label="Tipo de molde / formato que usa"
              labelPlacement="stacked"
              fill="outline"
              placeholder="Ex.: molde F1 tamanho 4, formato amendoado"
              value={editando.molde ?? ''}
              onIonInput={(e) => setEditando({ ...editando, molde: String(e.detail.value ?? '') })}
            />
            <IonTextarea
              className="ion-margin-top"
              label="Aviso para a página inicial"
              labelPlacement="stacked"
              fill="outline"
              autoGrow
              placeholder="Ex.: prefere esmalte nude · chega sempre 10 min antes · trazer o molde dela"
              helperText="Aparece no resumo do dia quando ela tiver horário marcado"
              value={editando.destaque ?? ''}
              onIonInput={(e) => setEditando({ ...editando, destaque: String(e.detail.value ?? '') })}
            />
            <IonTextarea
              className="ion-margin-top"
              label="Observações (evite dados de saúde sem necessidade)"
              labelPlacement="stacked"
              fill="outline"
              autoGrow
              value={editando.observacao}
              onIonInput={(e) => setEditando({ ...editando, observacao: String(e.detail.value ?? '') })}
            />
            {banco.clientes.some((c) => c.id === editando.id) && (
              <>
                <h3>Histórico</h3>
                <div className="kpis" style={{ padding: 0 }}>
                  <div className="kpi">
                    <div className="kpi-v">{resumo.ultimaData ? dataCurta(resumo.ultimaData) : '—'}</div>
                    <div className="kpi-l">Última visita</div>
                    {resumo.diasDesde !== null && <div className="kpi-n">{resumo.diasDesde === 0 ? 'hoje' : `há ${resumo.diasDesde} dias`}</div>}
                  </div>
                  <div className="kpi">
                    <div className="kpi-v" style={{ fontSize: 16 }}>{resumo.ultimoServico ?? '—'}</div>
                    <div className="kpi-l">Último serviço</div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-v">{resumo.visitas}</div>
                    <div className="kpi-l">Visitas</div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-v">{dinheiro(resumo.totalGasto)}</div>
                    <div className="kpi-l">Total gasto</div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-v">{resumo.visitas ? dinheiro(resumo.mediaPorVisita) : '—'}</div>
                    <div className="kpi-l">Média de gasto por visita</div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-v">{resumo.intervaloMedio !== null ? `${resumo.intervaloMedio} dias` : '—'}</div>
                    <div className="kpi-l">Costuma voltar a cada</div>
                  </div>
                </div>
                {editando && alertaDesmarcou(banco, editando.id) && (
                  <p className="txt-desmarcou caixa-desmarcou">
                    ↩️ Desmarcou há {alertaDesmarcou(banco, editando.id)!.dias} dia(s) e ainda não voltou. Que tal chamar para remarcar?
                  </p>
                )}
                {resumo.desmarcadas > 0 && (
                  <p className="nota-desmarcou">
                    Desmarcou {resumo.desmarcouCliente} vez(es)
                    {resumo.desmarcadas > resumo.desmarcouCliente && ` · ${resumo.desmarcadas - resumo.desmarcouCliente} pelo salão`}
                  </p>
                )}
                {resumo.proximo && (
                  <p>
                    Próximo horário: <b>{dataCurta(resumo.proximo.data)} às {resumo.proximo.inicio}</b>
                  </p>
                )}
                {resumo.todos.length === 0 && <IonNote>Nenhum atendimento ainda.</IonNote>}
                <IonList>
                  {resumo.todos.map((a) => (
                    <IonItem key={a.id}>
                      <IonLabel>
                        <h3>
                          {dataBonita(a.data)} · {a.inicio}
                        </h3>
                        <p>
                          {banco.servicos.find((s) => s.id === a.servicoId)?.nome ?? 'Serviço'} com{' '}
                          {banco.profissionais.find((p) => p.id === a.profissionalId)?.nome ?? '—'}
                          {a.status === 'concluido' ? ` · ✓ ${dinheiro(a.valor ?? 0)}` : a.status === 'cancelado' ? ' · desmarcado' : ' · marcado'}
                        </p>
                        {a.status === 'cancelado' && (a.desmarcadoPor || a.motivoDesmarcar) && (
                          <p className="nota-desmarcou">
                            Desmarcado {a.desmarcadoPor === 'cliente' ? 'pela cliente' : a.desmarcadoPor === 'salao' ? 'pelo salão' : ''}
                            {a.desmarcadoEm && ` em ${dataCurta(a.desmarcadoEm)}`}
                            {a.motivoDesmarcar && `: ${a.motivoDesmarcar}`}
                          </p>
                        )}
                        {a.observacao && <p>Obs.: {a.observacao}</p>}
                      </IonLabel>
                    </IonItem>
                  ))}
                </IonList>
              </>
            )}
            {banco.clientes.some((c) => c.id === editando.id) && (
              <IonButton color="danger" fill="outline" expand="block" style={{ marginTop: 24 }} onClick={() => excluir(editando)}>
                <IonIcon icon={trash} slot="start" /> Apagar cliente e histórico
              </IonButton>
            )}
          </IonContent>
        )}
      </IonModal>
    </>
  );
};

export default Clientes;
