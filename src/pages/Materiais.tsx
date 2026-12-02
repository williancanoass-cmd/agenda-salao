import React, { useMemo, useState } from 'react';
import {
  IonBadge,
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
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
  useIonActionSheet,
  useIonAlert,
  useIonToast,
} from '@ionic/react';
import { add, addCircle, cart, chevronBack, chevronForward, list, removeCircle, share, trash } from 'ionicons/icons';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { useDados } from '../data/store';
import { Material } from '../data/types';
import {
  custoUnidade,
  dinheiro,
  dinheiroFino,
  hojeISO,
  materiaisDoMes,
  mesAtual,
  nomeMes,
  novoId,
  situacaoEstoque,
  somarMeses,
} from '../data/util';
import { comExemplo } from '../data/exemplo';
import { FotoNota, VerFoto } from '../components/FotoNota';

const num = (v: unknown) => Number(String(v ?? '').replace(',', '.')) || 0;
const qtd = (v: number) => (Math.round(v * 100) / 100).toLocaleString('pt-BR');

const BADGE = {
  ok: { cor: 'success', txt: 'Ok' },
  atencao: { cor: 'warning', txt: 'Atenção' },
  comprar: { cor: 'danger', txt: 'Comprar' },
} as const;

type Parte = 'estoque' | 'lista' | 'mes';
type Compra = { m: Material; embalagens: number; total: number; data: string; itemListaId?: string; foto?: string };

/** Quantas embalagens comprar para voltar a ter ~30 dias de uso (ou o mínimo x2). */
function sugestaoEmbalagens(m: Material, usado30: number) {
  const alvo = Math.max(m.minimo * 2, usado30);
  const falta = Math.max(0, alvo - m.estoque);
  return Math.max(1, Math.ceil(falta / Math.max(0.0001, m.embalagem)));
}

const Materiais: React.FC = () => {
  const { banco, alterar } = useDados();
  const [parte, setParte] = useState<Parte>('estoque');
  const [busca, setBusca] = useState('');
  const [mes, setMes] = useState(mesAtual());
  const [editando, setEditando] = useState<Material | null>(null);
  const [comprando, setComprando] = useState<Compra | null>(null);
  const [alerta] = useIonAlert();
  const [toast] = useIonToast();
  const [menu] = useIonActionSheet();
  // lista "Material usado no mês" começa escondida; o app lembra a escolha
  const [verUsado, setVerUsado] = useState(() => {
    try {
      return localStorage.getItem('ver-material-usado') === '1';
    } catch {
      return false;
    }
  });
  const alternarUsado = () =>
    setVerUsado((v) => {
      try {
        localStorage.setItem('ver-material-usado', v ? '0' : '1');
      } catch {
        /* sem problema */
      }
      return !v;
    });

  const lista = banco.materiais
    .filter((m) => !busca.trim() || m.nome.toLowerCase().includes(busca.trim().toLowerCase()))
    .map((m) => ({ m, s: situacaoEstoque(banco, m) }))
    .sort((a, b) => {
      const ordem = { comprar: 0, atencao: 1, ok: 2 };
      return ordem[a.s.st] - ordem[b.s.st] || a.m.nome.localeCompare(b.m.nome, 'pt-BR');
    });

  const valorEmEstoque = banco.materiais.reduce((t, m) => t + custoUnidade(m) * m.estoque, 0);
  const listaCompras = banco.listaCompras ?? [];
  const naLista = (id: string) => listaCompras.some((i) => i.materialId === id);

  /* ---------- cadastro ---------- */
  const salvar = () => {
    if (!editando || !editando.nome.trim()) return toast({ message: 'Informe o nome.', duration: 1500 });
    if (editando.embalagem <= 0) return toast({ message: 'Informe quanto vem na embalagem.', duration: 1800 });
    alterar((b) => ({
      ...b,
      materiais: b.materiais.some((m) => m.id === editando.id)
        ? b.materiais.map((m) => (m.id === editando.id ? editando : m))
        : [...b.materiais, editando],
    }));
    setEditando(null);
  };

  const excluir = (m: Material) =>
    alerta({
      header: `Excluir ${m.nome}?`,
      message: 'Ele sai também da lista de material dos serviços e da lista de compras.',
      buttons: [
        'Cancelar',
        {
          text: 'Excluir',
          role: 'destructive',
          handler: () => {
            alterar((b) => ({
              ...b,
              materiais: b.materiais.filter((x) => x.id !== m.id),
              listaCompras: (b.listaCompras ?? []).filter((i) => i.materialId !== m.id),
              servicos: b.servicos.map((s) => ({ ...s, materiais: (s.materiais ?? []).filter((u) => u.materialId !== m.id) })),
            }));
            setEditando(null);
          },
        },
      ],
    });

  /* ---------- entrada / saída manual ---------- */
  const movimentar = (m: Material, tipo: 'entrada' | 'saida') =>
    alerta({
      header: tipo === 'entrada' ? `Colocar no estoque: ${m.nome}` : `Tirar do estoque: ${m.nome}`,
      message:
        tipo === 'entrada'
          ? `Tem ${qtd(m.estoque)} ${m.unidade}. Use para acertar a contagem ou algo que ganhou. (Compra é pelo carrinho.)`
          : `Tem ${qtd(m.estoque)} ${m.unidade}. Use para material gasto fora dos atendimentos, quebrado ou vencido. O custo entra no mês.`,
      inputs: [
        { name: 'qtd', type: 'number', placeholder: `Quantidade (${m.unidade})` },
        { name: 'motivo', type: 'text', placeholder: tipo === 'entrada' ? 'Motivo (ex.: contagem)' : 'Motivo (ex.: caiu, venceu)' },
      ],
      buttons: [
        'Cancelar',
        {
          text: 'Confirmar',
          handler: (v: { qtd: string; motivo: string }) => {
            const q = num(v.qtd);
            if (q <= 0) return false;
            alterar((b) => ({
              ...b,
              materiais: b.materiais.map((x) =>
                x.id === m.id ? { ...x, estoque: Math.max(0, Math.round((x.estoque + (tipo === 'entrada' ? q : -q)) * 1000) / 1000) } : x,
              ),
              movimentos: [
                ...(b.movimentos ?? []),
                {
                  id: novoId(),
                  data: hojeISO(),
                  materialId: m.id,
                  tipo,
                  qtd: q,
                  custo: tipo === 'saida' ? Math.round(custoUnidade(m) * q * 100) / 100 : 0,
                  motivo: v.motivo?.trim() || (tipo === 'entrada' ? 'ajuste' : 'uso avulso'),
                },
              ],
            }));
            setEditando(null);
            toast({ message: 'Estoque atualizado.', duration: 1500 });
            return true;
          },
        },
      ],
    });

  /* ---------- lista de compras ---------- */
  const colocarNaLista = (m: Material, embalagens?: number) => {
    if (naLista(m.id)) return toast({ message: `${m.nome} já está na lista de compras.`, duration: 1500 });
    const e = embalagens ?? sugestaoEmbalagens(m, situacaoEstoque(banco, m).usado30);
    alterar((b) => ({ ...b, listaCompras: [...(b.listaCompras ?? []), { id: novoId(), materialId: m.id, embalagens: e }] }));
    toast({ message: `${m.nome} foi para a lista de compras.`, duration: 1500 });
  };

  const adicionarAcabando = () => {
    const faltando = banco.materiais.filter((m) => situacaoEstoque(banco, m).st !== 'ok' && !naLista(m.id));
    if (!faltando.length) return toast({ message: 'Nada acabando no momento.', duration: 1800 });
    alterar((b) => ({
      ...b,
      listaCompras: [
        ...(b.listaCompras ?? []),
        ...faltando.map((m) => ({ id: novoId(), materialId: m.id, embalagens: sugestaoEmbalagens(m, situacaoEstoque(b, m).usado30) })),
      ],
    }));
    toast({ message: `${faltando.length} material(is) adicionado(s) à lista.`, duration: 1800 });
  };

  const escolherParaLista = () =>
    menu({
      header: 'Adicionar à lista',
      buttons: [
        ...banco.materiais
          .filter((m) => !naLista(m.id))
          .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
          .map((m) => ({ text: m.nome, handler: () => colocarNaLista(m) })),
        { text: 'Fechar', role: 'cancel' },
      ],
    });

  const mudarEmbalagens = (id: string, delta: number) =>
    alterar((b) => ({
      ...b,
      listaCompras: (b.listaCompras ?? []).map((i) => (i.id === id ? { ...i, embalagens: Math.max(1, i.embalagens + delta) } : i)),
    }));

  const tirarDaLista = (id: string) => alterar((b) => ({ ...b, listaCompras: (b.listaCompras ?? []).filter((i) => i.id !== id) }));

  const itensLista = listaCompras
    .map((i) => ({ i, m: banco.materiais.find((x) => x.id === i.materialId) }))
    .filter((x): x is { i: (typeof listaCompras)[number]; m: Material } => !!x.m);
  const totalLista = itensLista.reduce((t, { i, m }) => t + i.embalagens * m.precoEmbalagem, 0);

  const compartilharLista = async () => {
    const texto =
      `🛒 Lista de compras - ${banco.salao?.nome ?? ''}\n\n` +
      itensLista.map(({ i, m }) => `☐ ${m.nome}: ${i.embalagens} embalagem(ns) de ${qtd(m.embalagem)} ${m.unidade} (~${dinheiro(i.embalagens * m.precoEmbalagem)})`).join('\n') +
      `\n\nTotal estimado: ${dinheiro(totalLista)}`;
    try {
      if (Capacitor.isNativePlatform()) await Share.share({ title: 'Lista de compras', text: texto });
      else if (navigator.share) await navigator.share({ title: 'Lista de compras', text: texto });
      else {
        await navigator.clipboard.writeText(texto);
        toast({ message: 'Lista copiada. Cole no WhatsApp.', duration: 2000 });
      }
    } catch {
      /* cancelou */
    }
  };

  /* ---------- registrar compra ---------- */
  const confirmarCompra = () => {
    if (!comprando || comprando.embalagens <= 0) return;
    const { m, embalagens, total, data, itemListaId, foto } = comprando;
    alterar((b) => ({
      ...b,
      materiais: b.materiais.map((x) =>
        x.id === m.id
          ? {
              ...x,
              estoque: Math.round((x.estoque + embalagens * x.embalagem) * 1000) / 1000,
              precoEmbalagem: total > 0 ? Math.round((total / embalagens) * 100) / 100 : x.precoEmbalagem,
            }
          : x,
      ),
      compras: [...b.compras, { id: novoId(), data, materialId: m.id, embalagens, total, foto }],
      listaCompras: itemListaId ? (b.listaCompras ?? []).filter((i) => i.id !== itemListaId) : b.listaCompras ?? [],
    }));
    setComprando(null);
    toast({ message: 'Compra registrada e estoque atualizado.', duration: 1800 });
  };

  /* ---------- mês ---------- */
  const resumoMes = useMemo(() => materiaisDoMes(banco, mes), [banco, mes]);
  const seisMeses = useMemo(
    () => [5, 4, 3, 2, 1, 0].map((i) => somarMeses(mesAtual(), -i)).map((m) => ({ m, ...materiaisDoMes(banco, m) })),
    [banco],
  );
  const comprasDoMes = banco.compras.filter((c) => c.data.startsWith(mes)).sort((a, b) => b.data.localeCompare(a.data));

  return (
    <>
      <IonSegment value={parte} onIonChange={(e) => setParte(e.detail.value as Parte)} className="sub-segmento">
        <IonSegmentButton value="estoque">
          <IonLabel>Estoque</IonLabel>
        </IonSegmentButton>
        <IonSegmentButton value="lista">
          <IonLabel>Compras{listaCompras.length ? ` (${listaCompras.length})` : ''}</IonLabel>
        </IonSegmentButton>
        <IonSegmentButton value="mes">
          <IonLabel>Gastos do mês</IonLabel>
        </IonSegmentButton>
      </IonSegment>

      {/* ================= ESTOQUE ================= */}
      {parte === 'estoque' && (
        <>
          <div className="ion-padding-horizontal ion-padding-top">
            <IonNote>
              O estoque baixa sozinho quando você conclui um atendimento. Toque no material para colocar ou tirar do estoque à mão.
            </IonNote>
          </div>
          <IonSearchbar placeholder="Buscar material" value={busca} onIonInput={(e) => setBusca(e.detail.value ?? '')} />
          <IonList>
            <IonListHeader>
              <IonLabel>Materiais ({dinheiro(valorEmEstoque)} em estoque)</IonLabel>
              <IonButton onClick={() => setEditando({ id: novoId(), nome: '', unidade: 'un', embalagem: 1, precoEmbalagem: 0, estoque: 0, minimo: 0 })}>
                <IonIcon icon={add} slot="start" /> Novo
              </IonButton>
            </IonListHeader>
            {lista.length === 0 && !busca && (
              <IonItem lines="none">
                <IonButton fill="outline" onClick={() => alterar((b) => comExemplo(b))}>
                  Carregar exemplo de unhas e depilação
                </IonButton>
              </IonItem>
            )}
            {lista.map(({ m, s }) => (
              <IonItem key={m.id} button onClick={() => setEditando({ ...m })}>
                <IonLabel>
                  <h3>{m.nome}</h3>
                  <p>
                    Tem <b>{qtd(m.estoque)} {m.unidade}</b>
                    {s.dias !== null && ` · dura ~${Math.max(0, Math.floor(s.dias))} dias`} · {dinheiroFino(custoUnidade(m))}/{m.unidade}
                  </p>
                </IonLabel>
                <IonBadge slot="end" color={BADGE[s.st].cor}>
                  {BADGE[s.st].txt}
                </IonBadge>
                <IonButton
                  slot="end"
                  fill="clear"
                  color={naLista(m.id) ? 'medium' : 'primary'}
                  onClick={(e) => {
                    e.stopPropagation();
                    colocarNaLista(m);
                  }}
                >
                  <IonIcon icon={list} />
                </IonButton>
                <IonButton
                  slot="end"
                  fill="clear"
                  onClick={(e) => {
                    e.stopPropagation();
                    setComprando({ m, embalagens: 1, total: m.precoEmbalagem, data: hojeISO() });
                  }}
                >
                  <IonIcon icon={cart} />
                </IonButton>
              </IonItem>
            ))}
          </IonList>
          {lista.length > 0 && (
            <div className="ion-padding-horizontal">
              <IonNote>
                <IonIcon icon={list} /> põe na lista de compras · <IonIcon icon={cart} /> registra uma compra (soma no estoque)
              </IonNote>
            </div>
          )}
        </>
      )}

      {/* ================= LISTA DE COMPRAS ================= */}
      {parte === 'lista' && (
        <>
          <div className="acoes-topo ion-padding">
            <IonButton size="small" onClick={adicionarAcabando}>
              Adicionar o que está acabando
            </IonButton>
            <IonButton size="small" fill="outline" onClick={escolherParaLista} disabled={!banco.materiais.length}>
              <IonIcon icon={add} slot="start" /> Item
            </IonButton>
            <IonButton size="small" fill="outline" onClick={compartilharLista} disabled={!itensLista.length}>
              <IonIcon icon={share} slot="start" /> Enviar (WhatsApp)
            </IonButton>
          </div>
          {itensLista.length === 0 ? (
            <p className="vazio">A lista está vazia.</p>
          ) : (
            <IonList>
              {itensLista.map(({ i, m }) => (
                <IonItem key={i.id}>
                  <IonCheckbox
                    slot="start"
                    aria-label={`Comprei ${m.nome}`}
                    checked={false}
                    onIonChange={() =>
                      setComprando({ m, embalagens: i.embalagens, total: Math.round(i.embalagens * m.precoEmbalagem * 100) / 100, data: hojeISO(), itemListaId: i.id })
                    }
                  />
                  <IonLabel>
                    <h3>{m.nome}</h3>
                    <p>
                      {i.embalagens} × {qtd(m.embalagem)} {m.unidade} · ~{dinheiro(i.embalagens * m.precoEmbalagem)} · tem {qtd(m.estoque)} {m.unidade}
                    </p>
                  </IonLabel>
                  <IonButton slot="end" fill="clear" onClick={() => mudarEmbalagens(i.id, -1)}>
                    <IonIcon icon={removeCircle} />
                  </IonButton>
                  <IonButton slot="end" fill="clear" onClick={() => mudarEmbalagens(i.id, 1)}>
                    <IonIcon icon={addCircle} />
                  </IonButton>
                  <IonButton slot="end" fill="clear" color="danger" onClick={() => tirarDaLista(i.id)}>
                    <IonIcon icon={trash} />
                  </IonButton>
                </IonItem>
              ))}
              <IonItem lines="none">
                <IonLabel>
                  <b>Total estimado</b>
                </IonLabel>
                <IonNote slot="end">
                  <b>{dinheiro(totalLista)}</b>
                </IonNote>
              </IonItem>
            </IonList>
          )}
          <div className="ion-padding-horizontal">
            <IonNote>Marque o quadradinho quando comprar: você confirma quanto pagou e o estoque é atualizado.</IonNote>
          </div>
        </>
      )}

      {/* ================= GASTOS DO MÊS ================= */}
      {parte === 'mes' && (
        <>
          <div className="seletor-mes">
            <IonButton fill="clear" onClick={() => setMes(somarMeses(mes, -1))} aria-label="Mês anterior">
              <IonIcon icon={chevronBack} />
            </IonButton>
            <b onClick={() => setMes(mesAtual())}>{nomeMes(mes)}</b>
            <IonButton fill="clear" onClick={() => setMes(somarMeses(mes, 1))} aria-label="Próximo mês">
              <IonIcon icon={chevronForward} />
            </IonButton>
          </div>
          <div className="kpis">
            <div className="kpi">
              <div className="kpi-v">{dinheiro(resumoMes.comprado)}</div>
              <div className="kpi-l">Gastei comprando material</div>
            </div>
            <div className="kpi">
              <div className="kpi-v">{dinheiro(resumoMes.usado)}</div>
              <div className="kpi-l">Material usado</div>
              <div className="kpi-n">o que saiu do estoque</div>
            </div>
            <div className="kpi">
              <div className="kpi-v">{dinheiro(resumoMes.faturamento)}</div>
              <div className="kpi-l">Retornou em serviços</div>
              <div className="kpi-n">{resumoMes.atendimentos} atendimento(s)</div>
            </div>
            <div className="kpi">
              <div className={'kpi-v' + (resumoMes.lucro < 0 ? ' neg' : '')}>{dinheiro(resumoMes.lucro)}</div>
              <div className="kpi-l">Lucro do mês</div>
              <div className="kpi-n">já descontado tudo</div>
            </div>
          </div>
          {resumoMes.retornoPorReal !== null && (
            <div className="ion-padding-horizontal">
              <p>
                Cada <b>R$ 1,00</b> de material usado trouxe <b>{dinheiro(resumoMes.retornoPorReal)}</b> em serviços.
              </p>
            </div>
          )}

          <IonList>
            <IonItem button detail={false} lines="full" className="cabecalho-dobra" onClick={alternarUsado}>
              <IonLabel>
                <b>Material usado no mês</b>
                <p>
                  {resumoMes.porMaterial.length} material(is) · {dinheiro(resumoMes.usado)}
                </p>
              </IonLabel>
              <IonNote slot="end">{verUsado ? 'Esconder ▲' : 'Mostrar ▼'}</IonNote>
            </IonItem>
            {verUsado && resumoMes.porMaterial.length === 0 && (
              <IonItem lines="none">
                <IonNote>Nenhum material usado neste mês.</IonNote>
              </IonItem>
            )}
            {verUsado &&
              resumoMes.porMaterial.map((p) => (
                <IonItem key={p.id}>
                  <IonLabel>
                    <h3>{p.nome}</h3>
                    <p>
                      {qtd(p.qtd)} {p.unidade}
                    </p>
                  </IonLabel>
                  <IonNote slot="end">{dinheiro(p.custo)}</IonNote>
                </IonItem>
              ))}

            <IonListHeader>
              <IonLabel>Compras do mês</IonLabel>
            </IonListHeader>
            {comprasDoMes.length === 0 && (
              <IonItem lines="none">
                <IonNote>Nenhuma compra registrada.</IonNote>
              </IonItem>
            )}
            {comprasDoMes.map((c) => {
              const m = banco.materiais.find((x) => x.id === c.materialId);
              return (
                <IonItem key={c.id}>
                  <IonLabel>
                    <h3>{m?.nome ?? '(removido)'}</h3>
                    <p>
                      {c.data.split('-').reverse().join('/')} · {c.embalagens} embalagem(ns)
                    </p>
                  </IonLabel>
                  {c.foto && (
                    <div slot="end">
                      <VerFoto valor={c.foto} />
                    </div>
                  )}
                  <IonNote slot="end">{dinheiro(c.total)}</IonNote>
                </IonItem>
              );
            })}
          </IonList>

          <div className="ion-padding">
            <h3>Últimos 6 meses</h3>
            <table className="tabela-meses">
              <thead>
                <tr>
                  <th>Mês</th>
                  <th>Comprei</th>
                  <th>Usei</th>
                  <th>Serviços</th>
                  <th>Lucro</th>
                </tr>
              </thead>
              <tbody>
                {seisMeses.map((x) => (
                  <tr key={x.m} onClick={() => setMes(x.m)} className={x.m === mes ? 'atual' : ''}>
                    <td>{nomeMes(x.m, true)}</td>
                    <td>{dinheiro(x.comprado)}</td>
                    <td>{dinheiro(x.usado)}</td>
                    <td>{dinheiro(x.faturamento)}</td>
                    <td className={x.lucro < 0 ? 'neg' : ''}>{dinheiro(x.lucro)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <IonNote>
              "Comprei" é o que saiu do bolso em material. "Usei" é o custo do material que foi gasto nos atendimentos, e é o que entra no lucro (assim a
              compra não conta duas vezes).
            </IonNote>
          </div>
        </>
      )}

      {/* ================= MODAIS ================= */}
      <IonModal isOpen={!!editando} onDidDismiss={() => setEditando(null)}>
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonButton onClick={() => setEditando(null)}>Cancelar</IonButton>
            </IonButtons>
            <IonTitle>Material</IonTitle>
            <IonButtons slot="end">
              <IonButton strong onClick={salvar}>
                Salvar
              </IonButton>
            </IonButtons>
          </IonToolbar>
        </IonHeader>
        {editando && (
          <IonContent className="ion-padding">
            {banco.materiais.some((m) => m.id === editando.id) && (
              <div className="acoes-topo">
                <IonButton size="small" fill="outline" onClick={() => movimentar(editando, 'entrada')}>
                  <IonIcon icon={addCircle} slot="start" /> Colocar no estoque
                </IonButton>
                <IonButton size="small" fill="outline" color="warning" onClick={() => movimentar(editando, 'saida')}>
                  <IonIcon icon={removeCircle} slot="start" /> Tirar do estoque
                </IonButton>
                <IonButton size="small" fill="outline" onClick={() => colocarNaLista(editando)} disabled={naLista(editando.id)}>
                  <IonIcon icon={list} slot="start" /> {naLista(editando.id) ? 'Já na lista' : 'Pôr na lista'}
                </IonButton>
              </div>
            )}
            <IonInput label="Nome" labelPlacement="stacked" fill="outline" value={editando.nome}
              onIonInput={(e) => setEditando({ ...editando, nome: String(e.detail.value ?? '') })} />
            <IonInput className="ion-margin-top" label="Unidade (ml, g, un, par, folha...)" labelPlacement="stacked" fill="outline"
              value={editando.unidade} onIonInput={(e) => setEditando({ ...editando, unidade: String(e.detail.value ?? '') })} />
            <div className="duas-colunas ion-margin-top">
              <IonInput label={`Quanto vem na embalagem (${editando.unidade})`} labelPlacement="stacked" fill="outline" type="number"
                inputmode="decimal" value={editando.embalagem} onIonInput={(e) => setEditando({ ...editando, embalagem: num(e.detail.value) })} />
              <IonInput label="Preço da embalagem (R$)" labelPlacement="stacked" fill="outline" type="number" inputmode="decimal"
                value={editando.precoEmbalagem} onIonInput={(e) => setEditando({ ...editando, precoEmbalagem: num(e.detail.value) })} />
            </div>
            <p>
              Custo por {editando.unidade || 'unidade'}: <b>{dinheiroFino(custoUnidade(editando))}</b>
            </p>
            <div className="duas-colunas">
              <IonInput label={`Quantidade em estoque (${editando.unidade})`} labelPlacement="stacked" fill="outline" type="number"
                inputmode="decimal" value={editando.estoque} onIonInput={(e) => setEditando({ ...editando, estoque: num(e.detail.value) })} />
              <IonInput label={`Avisar quando chegar em (${editando.unidade})`} labelPlacement="stacked" fill="outline" type="number"
                inputmode="decimal" value={editando.minimo} onIonInput={(e) => setEditando({ ...editando, minimo: num(e.detail.value) })} />
            </div>
            {editando.embalagem > 0 && (
              <IonNote>
                = {qtd(editando.estoque / editando.embalagem)} embalagem(ns) · vale {dinheiro(custoUnidade(editando) * editando.estoque)}
              </IonNote>
            )}
            {(() => {
              const movs = (banco.movimentos ?? []).filter((x) => x.materialId === editando.id).slice(-5).reverse();
              return movs.length ? (
                <>
                  <h3>Últimos ajustes</h3>
                  {movs.map((x) => (
                    <div key={x.id} className="mov">
                      {x.data.split('-').reverse().join('/')} · {x.tipo === 'entrada' ? '+' : '−'}
                      {qtd(x.qtd)} {editando.unidade} · {x.motivo}
                    </div>
                  ))}
                </>
              ) : null;
            })()}
            {banco.materiais.some((m) => m.id === editando.id) && (
              <IonButton color="danger" fill="outline" expand="block" style={{ marginTop: 24 }} onClick={() => excluir(editando)}>
                <IonIcon icon={trash} slot="start" /> Excluir material
              </IonButton>
            )}
          </IonContent>
        )}
      </IonModal>

      <IonModal isOpen={!!comprando} onDidDismiss={() => setComprando(null)}>
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonButton onClick={() => setComprando(null)}>Cancelar</IonButton>
            </IonButtons>
            <IonTitle>Registrar compra</IonTitle>
            <IonButtons slot="end">
              <IonButton strong onClick={confirmarCompra}>
                Salvar
              </IonButton>
            </IonButtons>
          </IonToolbar>
        </IonHeader>
        {comprando && (
          <IonContent className="ion-padding">
            <h2>{comprando.m.nome}</h2>
            <p>
              Cada embalagem tem {qtd(comprando.m.embalagem)} {comprando.m.unidade}.
            </p>
            <IonInput label="Quantas embalagens" labelPlacement="stacked" fill="outline" type="number" inputmode="numeric"
              value={comprando.embalagens}
              onIonInput={(e) => {
                const n = Math.max(0, num(e.detail.value));
                setComprando({ ...comprando, embalagens: n, total: Math.round(n * comprando.m.precoEmbalagem * 100) / 100 });
              }} />
            <IonInput className="ion-margin-top" label="Total pago (R$)" labelPlacement="stacked" fill="outline" type="number"
              inputmode="decimal" value={comprando.total} onIonInput={(e) => setComprando({ ...comprando, total: num(e.detail.value) })} />
            <IonInput className="ion-margin-top" label="Data" labelPlacement="stacked" fill="outline" type="date" value={comprando.data}
              onIonChange={(e) => e.detail.value && setComprando({ ...comprando, data: String(e.detail.value) })} />
            <p>
              O estoque vai para{' '}
              <b>
                {qtd(comprando.m.estoque + comprando.embalagens * comprando.m.embalagem)} {comprando.m.unidade}
              </b>
              .{comprando.itemListaId && ' E o item sai da lista de compras.'}
            </p>
            <FotoNota valor={comprando.foto} onMudar={(foto) => setComprando({ ...comprando, foto })} />
          </IonContent>
        )}
      </IonModal>
    </>
  );
};

export default Materiais;
