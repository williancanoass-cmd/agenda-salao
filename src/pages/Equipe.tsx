import React, { useState } from 'react';
import {
  IonButton,
  IonButtons,
  IonCheckbox,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonModal,
  IonNote,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToggle,
  IonToolbar,
  useIonAlert,
} from '@ionic/react';
import { add, trash } from 'ionicons/icons';
import { useDados } from '../data/store';
import { Profissional, Servico } from '../data/types';
import { CORES, custoMaterialServico, dinheiro, novoId } from '../data/util';
import { comExemplo } from '../data/exemplo';

/** Cadastro de profissionais e de serviços. */
const Equipe: React.FC = () => {
  const { banco, alterar } = useDados();
  const [prof, setProfState] = useState<Profissional | null>(null);
  const [servsDaProf, setServsDaProf] = useState<string[]>([]);
  // Ao abrir uma profissional, carrega os serviços que ela faz (nova = todos)
  const setProf = (p: Profissional | null) => {
    if (p && (!prof || prof.id !== p.id)) {
      const existe = banco.profissionais.some((x) => x.id === p.id);
      setServsDaProf(existe ? banco.servicos.filter((s) => s.profissionalIds.includes(p.id)).map((s) => s.id) : banco.servicos.map((s) => s.id));
    }
    setProfState(p);
  };
  const [serv, setServ] = useState<Servico | null>(null);
  const [alerta] = useIonAlert();

  const salvarProf = () => {
    if (!prof || !prof.nome.trim()) return;
    alterar((b) => ({
      ...b,
      profissionais: b.profissionais.some((p) => p.id === prof.id)
        ? b.profissionais.map((p) => (p.id === prof.id ? prof : p))
        : [...b.profissionais, prof],
      servicos: b.servicos.map((s) => {
        const tem = s.profissionalIds.includes(prof.id);
        const quer = servsDaProf.includes(s.id);
        if (tem === quer) return s;
        return { ...s, profissionalIds: quer ? [...s.profissionalIds, prof.id] : s.profissionalIds.filter((id) => id !== prof.id) };
      }),
    }));
    setProf(null);
  };

  const salvarServ = () => {
    if (!serv || !serv.nome.trim()) return;
    alterar((b) => ({
      ...b,
      servicos: b.servicos.some((s) => s.id === serv.id)
        ? b.servicos.map((s) => (s.id === serv.id ? serv : s))
        : [...b.servicos, serv],
    }));
    setServ(null);
  };

  const excluirProf = (p: Profissional) =>
    alerta({
      header: `Excluir ${p.nome}?`,
      message: 'Os horários já marcados com ela continuam na agenda. Se preferir, apenas desative.',
      buttons: [
        'Cancelar',
        {
          text: 'Excluir',
          role: 'destructive',
          handler: () => {
            alterar((b) => ({
              ...b,
              profissionais: b.profissionais.filter((x) => x.id !== p.id),
              servicos: b.servicos.map((s) => ({
                ...s,
                profissionalIds: s.profissionalIds.filter((id) => id !== p.id),
              })),
            }));
            setProf(null);
          },
        },
      ],
    });

  const carregarExemplo = () =>
    alerta({
      header: 'Carregar exemplo?',
      message:
        'Adiciona 14 serviços de unhas e depilação e 36 materiais com preço e quanto cada serviço gasta (manicure, pedicure, gel, buço, virilha...). Depois é só ajustar preços e apagar o que não usa. Nada do que você já cadastrou é apagado.',
      buttons: [
        'Cancelar',
        { text: 'Carregar', handler: () => alterar((b) => comExemplo(b)) },
      ],
    });

  const excluirServ = (s: Servico) =>
    alerta({
      header: `Excluir ${s.nome}?`,
      buttons: [
        'Cancelar',
        {
          text: 'Excluir',
          role: 'destructive',
          handler: () => {
            alterar((b) => ({ ...b, servicos: b.servicos.filter((x) => x.id !== s.id) }));
            setServ(null);
          },
        },
      ],
    });

  return (
    <>
      <IonList>
        <IonListHeader>
          <IonLabel>Profissionais</IonLabel>
          <IonButton
            onClick={() =>
              setProf({
                id: novoId(),
                nome: '',
                cor: CORES[banco.profissionais.length % CORES.length],
                ativo: true,
              })
            }
          >
            <IonIcon icon={add} slot="start" /> Nova
          </IonButton>
        </IonListHeader>
        {banco.profissionais.length === 0 && (
          <IonItem lines="none">
            <IonNote>Cadastre quem trabalha no salão. Cada uma terá a própria agenda.</IonNote>
          </IonItem>
        )}
        {banco.profissionais.map((p) => (
          <IonItem key={p.id} button onClick={() => setProf({ ...p })}>
            <span className="bolinha" style={{ background: p.cor }} slot="start" />
            <IonLabel>
              <h3>{p.nome}</h3>
              <p>
                Comissão: {p.comissaoPct ?? 0}% · {banco.servicos.filter((s) => s.profissionalIds.includes(p.id)).length} serviço(s)
              </p>
            </IonLabel>
            {!p.ativo && <IonNote slot="end">inativa</IonNote>}
          </IonItem>
        ))}

        <IonListHeader>
          <IonLabel>Serviços</IonLabel>
          <IonButton
            onClick={() =>
              setServ({
                id: novoId(),
                nome: '',
                duracaoMin: 60,
                preco: 0,
                profissionalIds: banco.profissionais.map((p) => p.id),
              })
            }
          >
            <IonIcon icon={add} slot="start" /> Novo
          </IonButton>
        </IonListHeader>
        {banco.servicos.length === 0 && (
          <IonItem lines="none">
            <IonNote>Cadastre os serviços com duração e preço (ex.: Esmaltação em gel, 60 min).</IonNote>
          </IonItem>
        )}
        {!banco.servicos.some((s) => s.id.startsWith('ex-')) && (
          <IonItem lines="none">
            <IonButton fill="outline" size="default" onClick={carregarExemplo}>
              Carregar exemplo de unhas e depilação
            </IonButton>
          </IonItem>
        )}
        {banco.servicos.map((s) => (
          <IonItem key={s.id} button onClick={() => setServ({ ...s })}>
            <IonLabel>
              <h3>{s.nome}</h3>
              <p>
                {s.duracaoMin} min · {dinheiro(s.preco)}
                {(() => {
                  const c = custoMaterialServico(banco, s);
                  return c > 0 ? ` · material ${dinheiro(c)} · sobra ${dinheiro(s.preco - c)}` : ' · sem custo de material';
                })()}
              </p>
            </IonLabel>
          </IonItem>
        ))}
      </IonList>

      {/* Formulário de profissional */}
      <IonModal isOpen={!!prof} onDidDismiss={() => setProf(null)}>
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonButton onClick={() => setProf(null)}>Cancelar</IonButton>
            </IonButtons>
            <IonTitle>Profissional</IonTitle>
            <IonButtons slot="end">
              <IonButton strong onClick={salvarProf}>
                Salvar
              </IonButton>
            </IonButtons>
          </IonToolbar>
        </IonHeader>
        {prof && (
          <IonContent className="ion-padding">
            <IonInput
              label="Nome"
              labelPlacement="stacked"
              fill="outline"
              value={prof.nome}
              onIonInput={(e) => setProf({ ...prof, nome: String(e.detail.value ?? '') })}
            />
            <IonInput
              className="ion-margin-top"
              label="Comissão (% do valor de cada atendimento)"
              labelPlacement="stacked"
              fill="outline"
              type="number"
              inputmode="decimal"
              helperText="Deixe 0 se for a dona ou se não recebe comissão"
              value={prof.comissaoPct ?? 0}
              onIonInput={(e) =>
                setProf({ ...prof, comissaoPct: Math.min(100, Math.max(0, Number(String(e.detail.value).replace(',', '.')) || 0)) })
              }
            />
            <p>Cor na agenda:</p>
            <div className="cores">
              {CORES.map((c) => (
                <button
                  key={c}
                  className={'cor' + (prof.cor === c ? ' escolhida' : '')}
                  style={{ background: c }}
                  onClick={() => setProf({ ...prof, cor: c })}
                  aria-label={c}
                />
              ))}
            </div>
            <IonToggle
              checked={prof.ativo}
              onIonChange={(e) => setProf({ ...prof, ativo: e.detail.checked })}
              style={{ marginTop: 16 }}
            >
              Ativa (aparece na agenda)
            </IonToggle>
            <h3>Serviços que ela faz</h3>
            {banco.servicos.length === 0 ? (
              <IonNote>Nenhum serviço cadastrado ainda.</IonNote>
            ) : (
              <>
                <IonButton
                  size="small"
                  fill="outline"
                  onClick={() =>
                    setServsDaProf(servsDaProf.length === banco.servicos.length ? [] : banco.servicos.map((s) => s.id))
                  }
                >
                  {servsDaProf.length === banco.servicos.length ? 'Desmarcar todos' : 'Marcar todos'}
                </IonButton>
                {banco.servicos.map((s) => (
                  <IonItem key={s.id} lines="none">
                    <IonCheckbox
                      labelPlacement="end"
                      justify="start"
                      checked={servsDaProf.includes(s.id)}
                      onIonChange={(e) =>
                        setServsDaProf(e.detail.checked ? [...servsDaProf, s.id] : servsDaProf.filter((id) => id !== s.id))
                      }
                    >
                      {s.nome}
                    </IonCheckbox>
                  </IonItem>
                ))}
              </>
            )}
            {banco.profissionais.some((p) => p.id === prof.id) && (
              <IonButton color="danger" fill="outline" expand="block" style={{ marginTop: 24 }} onClick={() => excluirProf(prof)}>
                <IonIcon icon={trash} slot="start" /> Excluir profissional
              </IonButton>
            )}
          </IonContent>
        )}
      </IonModal>

      {/* Formulário de serviço */}
      <IonModal isOpen={!!serv} onDidDismiss={() => setServ(null)}>
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonButton onClick={() => setServ(null)}>Cancelar</IonButton>
            </IonButtons>
            <IonTitle>Serviço</IonTitle>
            <IonButtons slot="end">
              <IonButton strong onClick={salvarServ}>
                Salvar
              </IonButton>
            </IonButtons>
          </IonToolbar>
        </IonHeader>
        {serv && (
          <IonContent className="ion-padding">
            <IonInput
              label="Nome do serviço"
              labelPlacement="stacked"
              fill="outline"
              value={serv.nome}
              onIonInput={(e) => setServ({ ...serv, nome: String(e.detail.value ?? '') })}
            />
            <IonInput
              className="ion-margin-top"
              label="Duração (minutos)"
              labelPlacement="stacked"
              fill="outline"
              type="number"
              inputmode="numeric"
              value={serv.duracaoMin}
              onIonInput={(e) => setServ({ ...serv, duracaoMin: Math.max(5, Number(e.detail.value) || 0) })}
            />
            <IonInput
              className="ion-margin-top"
              label="Preço (R$)"
              labelPlacement="stacked"
              fill="outline"
              type="number"
              inputmode="decimal"
              value={serv.preco}
              onIonInput={(e) => setServ({ ...serv, preco: Number(String(e.detail.value).replace(',', '.')) || 0 })}
            />
            <h3>Material usado em cada atendimento</h3>
            {banco.materiais.length === 0 ? (
              <>
                <IonNote>
                  Dica: cadastre seus materiais em <b>Caixa → Materiais</b> para o custo ser calculado sozinho e o estoque
                  baixar automaticamente. Enquanto isso, informe um valor aproximado:
                </IonNote>
                <IonInput
                  className="ion-margin-top"
                  label="Custo de material por atendimento (R$)"
                  labelPlacement="stacked"
                  fill="outline"
                  type="number"
                  inputmode="decimal"
                  value={serv.custoMaterial ?? 0}
                  onIonInput={(e) => setServ({ ...serv, custoMaterial: Number(String(e.detail.value).replace(',', '.')) || 0 })}
                />
              </>
            ) : (
              <>
                {(serv.materiais ?? []).map((u, k) => {
                  const m = banco.materiais.find((x) => x.id === u.materialId);
                  return (
                    <div className="linha-material" key={k}>
                      <span className="grow">{m?.nome ?? '(removido)'}</span>
                      <IonInput
                        aria-label="Quantidade"
                        fill="outline"
                        type="number"
                        inputmode="decimal"
                        style={{ maxWidth: 90 }}
                        value={u.qtd}
                        onIonInput={(e) => {
                          const l = [...(serv.materiais ?? [])];
                          l[k] = { ...u, qtd: Number(String(e.detail.value).replace(',', '.')) || 0 };
                          setServ({ ...serv, materiais: l });
                        }}
                      />
                      <span className="un">{m?.unidade}</span>
                      <IonButton
                        fill="clear"
                        color="danger"
                        aria-label="Tirar material"
                        onClick={() => setServ({ ...serv, materiais: (serv.materiais ?? []).filter((_, i) => i !== k) })}
                      >
                        <IonIcon icon={trash} />
                      </IonButton>
                    </div>
                  );
                })}
                <IonSelect
                  className="ion-margin-top"
                  label="+ Adicionar material"
                  labelPlacement="stacked"
                  fill="outline"
                  interface="action-sheet"
                  value={null}
                  onIonChange={(e) => {
                    if (!e.detail.value) return;
                    setServ({ ...serv, materiais: [...(serv.materiais ?? []), { materialId: e.detail.value, qtd: 1 }] });
                  }}
                >
                  {banco.materiais
                    .filter((m) => !(serv.materiais ?? []).some((u) => u.materialId === m.id))
                    .map((m) => (
                      <IonSelectOption key={m.id} value={m.id}>
                        {m.nome} ({m.unidade})
                      </IonSelectOption>
                    ))}
                </IonSelect>
                {!(serv.materiais ?? []).length && (
                  <IonInput
                    className="ion-margin-top"
                    label="Ou um custo aproximado (R$)"
                    labelPlacement="stacked"
                    fill="outline"
                    type="number"
                    inputmode="decimal"
                    value={serv.custoMaterial ?? 0}
                    onIonInput={(e) => setServ({ ...serv, custoMaterial: Number(String(e.detail.value).replace(',', '.')) || 0 })}
                  />
                )}
              </>
            )}
            <p>
              <b>Custo de material: {dinheiro(custoMaterialServico(banco, serv))}</b>
              {serv.preco > 0 && ` · sobra ${dinheiro(serv.preco - custoMaterialServico(banco, serv))} (antes da comissão)`}
            </p>
            <p>Quem faz este serviço:</p>
            {banco.profissionais.length === 0 && <IonNote>Cadastre as profissionais primeiro.</IonNote>}
            {banco.profissionais.map((p) => (
              <IonItem key={p.id} lines="none">
                <IonCheckbox
                  labelPlacement="end"
                  justify="start"
                  checked={serv.profissionalIds.includes(p.id)}
                  onIonChange={(e) =>
                    setServ({
                      ...serv,
                      profissionalIds: e.detail.checked
                        ? [...serv.profissionalIds, p.id]
                        : serv.profissionalIds.filter((id) => id !== p.id),
                    })
                  }
                >
                  {p.nome}
                </IonCheckbox>
              </IonItem>
            ))}
            {banco.servicos.some((s) => s.id === serv.id) && (
              <IonButton color="danger" fill="outline" expand="block" style={{ marginTop: 24 }} onClick={() => excluirServ(serv)}>
                <IonIcon icon={trash} slot="start" /> Excluir serviço
              </IonButton>
            )}
          </IonContent>
        )}
      </IonModal>
    </>
  );
};

export default Equipe;
