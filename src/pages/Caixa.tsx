import React, { useMemo, useState } from 'react';
import {
  IonButton,
  IonButtons,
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
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
  useIonAlert,
  useIonToast,
} from '@ionic/react';
import { add, chevronBack, chevronForward, download, trash } from 'ionicons/icons';
import { useDados } from '../data/store';
import { CATEGORIAS_DESPESA, Despesa, FORMAS_PAGAMENTO, FormaPagamento, Investimento } from '../data/types';
import {
  dinheiro,
  hojeISO,
  lucroAcumulado,
  mesAtual,
  nomeMes,
  novoId,
  resumoDoMes,
  situacaoEstoque,
  somaDe,
  somarMeses,
} from '../data/util';
import { compartilharArquivo } from '../data/arquivo';
import Materiais from './Materiais';
import { FotoNota, VerFoto } from '../components/FotoNota';
import { apagarFoto } from '../data/fotos';

type Secao = 'resumo' | 'despesas' | 'materiais' | 'investimento';

const num = (v: unknown) => Number(String(v ?? '').replace(',', '.')) || 0;
const pct = (v: number | null) => (v === null ? '—' : `${v.toFixed(0)}%`);

const Kpi: React.FC<{ valor: string; rotulo: string; nota?: string; negativo?: boolean }> = ({ valor, rotulo, nota, negativo }) => (
  <div className="kpi">
    <div className={'kpi-v' + (negativo ? ' neg' : '')}>{valor}</div>
    <div className="kpi-l">{rotulo}</div>
    {nota && <div className="kpi-n">{nota}</div>}
  </div>
);

const SeletorMes: React.FC<{ mes: string; onMudar: (m: string) => void }> = ({ mes, onMudar }) => (
  <div className="seletor-mes">
    <IonButton fill="clear" onClick={() => onMudar(somarMeses(mes, -1))} aria-label="Mês anterior">
      <IonIcon icon={chevronBack} />
    </IonButton>
    <b onClick={() => onMudar(mesAtual())}>{nomeMes(mes)}</b>
    <IonButton fill="clear" onClick={() => onMudar(somarMeses(mes, 1))} aria-label="Próximo mês">
      <IonIcon icon={chevronForward} />
    </IonButton>
  </div>
);

/* ===================== RESUMO DO MÊS ===================== */
const Resumo: React.FC<{ mes: string; setMes: (m: string) => void }> = ({ mes, setMes }) => {
  const { banco } = useDados();
  const [toast] = useIonToast();
  const r = useMemo(() => resumoDoMes(banco, mes), [banco, mes]);
  const meses = useMemo(
    () => [5, 4, 3, 2, 1, 0].map((i) => somarMeses(mes, -i)).map((m) => ({ m, ...resumoDoMes(banco, m) })),
    [banco, mes],
  );
  const maior = Math.max(1, ...meses.map((x) => x.faturamento));
  const paraComprar = banco.materiais.filter((m) => situacaoEstoque(banco, m).st === 'comprar');

  // Ponto de equilíbrio: quantos atendimentos pagam as despesas fixas do mês
  const sobraPorAtendimento = r.concluidos.length
    ? (r.faturamento - r.comissoes - r.materiais) / r.concluidos.length
    : (() => {
        const l = banco.servicos.filter((s) => s.preco > 0).map((s) => s.preco - (s.custoMaterial ?? 0));
        return l.length ? somaDe(l, (x) => x) / l.length : 0;
      })();
  const equilibrio = sobraPorAtendimento > 0 ? Math.ceil(somaDe(banco.despesasFixas, (d) => d.valor) / sobraPorAtendimento) : null;

  const nomeProf = (id: string) => banco.profissionais.find((p) => p.id === id)?.nome ?? '(removida)';
  const nomeServ = (id: string) => banco.servicos.find((s) => s.id === id)?.nome ?? '(removido)';
  const nomeCli = (id: string) => banco.clientes.find((c) => c.id === id)?.nome ?? '(apagada)';

  const exportarPlanilha = () => {
    const linhas: (string | number)[][] = [['Tipo', 'Data', 'Descrição', 'Profissional', 'Forma de pagamento', 'Entrada (R$)', 'Saída (R$)']];
    const f = (v: number) => v.toFixed(2).replace('.', ',');
    r.concluidos
      .slice()
      .sort((a, b) => (a.data + a.inicio).localeCompare(b.data + b.inicio))
      .forEach((a) => {
        linhas.push(['Atendimento', a.data, `${nomeServ(a.servicoId)} - ${nomeCli(a.clienteId)}`, nomeProf(a.profissionalId), FORMAS_PAGAMENTO[a.formaPagamento ?? 'outro'], f(a.valor ?? 0), '']);
        if ((a.comissao ?? 0) > 0) linhas.push(['Comissão', a.data, nomeServ(a.servicoId), nomeProf(a.profissionalId), '', '', f(a.comissao ?? 0)]);
        if ((a.custoMaterial ?? 0) > 0) linhas.push(['Material', a.data, nomeServ(a.servicoId), '', '', '', f(a.custoMaterial ?? 0)]);
      });
    banco.despesas
      .filter((d) => d.data.startsWith(mes))
      .forEach((d) => linhas.push([`Despesa (${d.categoria})`, d.data, d.descricao, '', '', '', f(d.valor)]));
    banco.despesasFixas.forEach((d) => linhas.push(['Despesa fixa', `${mes}-01`, d.nome, '', '', '', f(d.valor)]));
    linhas.push([]);
    linhas.push(['TOTAL', '', '', '', '', f(r.faturamento), f(r.custos)]);
    linhas.push(['LUCRO', '', '', '', '', f(r.lucro), '']);
    const csv = '﻿' + linhas.map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n');
    compartilharArquivo(`caixa-${mes}.csv`, csv, 'text/csv', `Caixa de ${nomeMes(mes)}`).catch(() =>
      toast({ message: 'Não foi possível gerar a planilha.', duration: 2000 }),
    );
  };

  return (
    <>
      <SeletorMes mes={mes} onMudar={setMes} />
      <div className="ion-padding-horizontal">
        <IonNote>Só contam atendimentos concluídos (botão "Concluir" na agenda).</IonNote>
      </div>
      <div className="kpis">
        <Kpi valor={dinheiro(r.faturamento)} rotulo="Faturamento" />
        <Kpi valor={dinheiro(r.custos)} rotulo="Custos" />
        <Kpi valor={dinheiro(r.lucro)} rotulo="Lucro" negativo={r.lucro < 0} />
        <Kpi valor={pct(r.margem)} rotulo="Margem" />
        <Kpi valor={String(r.concluidos.length)} rotulo="Atendimentos" />
        <Kpi valor={dinheiro(r.ticketMedio)} rotulo="Ticket médio" />
        <Kpi
          valor={r.diasContados ? dinheiro(r.lucro / r.diasContados) : '—'}
          rotulo="Ganho por dia"
          nota={r.diasContados ? `lucro ÷ ${r.diasContados} dias` : 'mês não começou'}
          negativo={r.lucro < 0}
        />
        <Kpi
          valor={equilibrio !== null ? String(equilibrio) : '—'}
          rotulo="Atendimentos p/ pagar as fixas"
          nota={equilibrio !== null ? `sobra ~${dinheiro(sobraPorAtendimento)} por atendimento` : 'cadastre preços'}
        />
      </div>

      <IonList>
        <IonListHeader>
          <IonLabel>Para onde foi o dinheiro</IonLabel>
        </IonListHeader>
        <IonItem>
          <IonLabel>Comissões das profissionais</IonLabel>
          <IonNote slot="end">{dinheiro(r.comissoes)}</IonNote>
        </IonItem>
        <IonItem>
          <IonLabel>Material usado nos atendimentos</IonLabel>
          <IonNote slot="end">{dinheiro(r.materiais)}</IonNote>
        </IonItem>
        <IonItem>
          <IonLabel>Despesas fixas do mês</IonLabel>
          <IonNote slot="end">{dinheiro(r.despesasFixas)}</IonNote>
        </IonItem>
        <IonItem>
          <IonLabel>Outras despesas do mês</IonLabel>
          <IonNote slot="end">{dinheiro(r.despesasAvulsas)}</IonNote>
        </IonItem>

        <IonItem lines="none">
          <IonLabel>
            <p>
              Compras de material no mês: {dinheiro(r.comprasMaterial)} (não entra no lucro: o custo entra quando o material é
              usado)
            </p>
          </IonLabel>
        </IonItem>
        {paraComprar.length > 0 && (
          <>
            <IonListHeader>
              <IonLabel color="danger">Materiais para comprar</IonLabel>
            </IonListHeader>
            {paraComprar.map((m) => (
              <IonItem key={m.id}>
                <IonLabel>{m.nome}</IonLabel>
                <IonNote slot="end">
                  tem {Math.round(m.estoque * 100) / 100} {m.unidade}
                </IonNote>
              </IonItem>
            ))}
          </>
        )}

        <IonListHeader>
          <IonLabel>Recebido por forma de pagamento</IonLabel>
        </IonListHeader>
        {Object.keys(r.porForma).length === 0 && (
          <IonItem lines="none">
            <IonNote>Nada recebido neste mês.</IonNote>
          </IonItem>
        )}
        {Object.entries(r.porForma).map(([f, v]) => (
          <IonItem key={f}>
            <IonLabel>{FORMAS_PAGAMENTO[f as FormaPagamento] ?? f}</IonLabel>
            <IonNote slot="end">{dinheiro(v)}</IonNote>
          </IonItem>
        ))}

        <IonListHeader>
          <IonLabel>Por profissional (comissão a pagar)</IonLabel>
        </IonListHeader>
        {r.porProfissional.length === 0 && (
          <IonItem lines="none">
            <IonNote>Nenhum atendimento concluído.</IonNote>
          </IonItem>
        )}
        {r.porProfissional.map((p) => (
          <IonItem key={p.id}>
            <IonLabel>
              <h3>{nomeProf(p.id)}</h3>
              <p>
                {p.atendimentos} atendimento{p.atendimentos > 1 ? 's' : ''} · {dinheiro(p.faturamento)}
              </p>
            </IonLabel>
            <IonNote slot="end">{dinheiro(p.comissao)}</IonNote>
          </IonItem>
        ))}

        <IonListHeader>
          <IonLabel>Serviços mais feitos</IonLabel>
        </IonListHeader>
        {r.topServicos.map((t) => (
          <IonItem key={t.id}>
            <IonLabel>{nomeServ(t.id)}</IonLabel>
            <IonNote slot="end">{t.vezes}×</IonNote>
          </IonItem>
        ))}
      </IonList>

      <div className="ion-padding">
        <h3>Últimos 6 meses</h3>
        <div className="barras">
          {meses.map((x) => (
            <div className="barra-col" key={x.m} onClick={() => setMes(x.m)}>
              <div className="barra-par">
                <i style={{ height: `${Math.max(2, (x.faturamento / maior) * 100)}%` }} className="fat" title={dinheiro(x.faturamento)} />
                <i style={{ height: `${Math.max(2, (Math.max(0, x.lucro) / maior) * 100)}%` }} className="luc" title={dinheiro(x.lucro)} />
              </div>
              <small>{nomeMes(x.m, true)}</small>
            </div>
          ))}
        </div>
        <IonNote>
          <span className="leg fat" /> faturamento &nbsp; <span className="leg luc" /> lucro
        </IonNote>
        <IonButton expand="block" fill="outline" className="ion-margin-top" onClick={exportarPlanilha}>
          <IonIcon icon={download} slot="start" /> Exportar planilha do mês (para a contadora)
        </IonButton>
      </div>
    </>
  );
};

/* ===================== DESPESAS ===================== */
const Despesas: React.FC<{ mes: string; setMes: (m: string) => void }> = ({ mes, setMes }) => {
  const { banco, alterar } = useDados();
  const [alerta] = useIonAlert();
  const [toast] = useIonToast();
  const [editando, setEditando] = useState<Despesa | null>(null);

  const doMes = banco.despesas.filter((d) => d.data.startsWith(mes)).sort((a, b) => b.data.localeCompare(a.data));

  const editarFixa = (id?: string) => {
    const atual = banco.despesasFixas.find((d) => d.id === id);
    alerta({
      header: atual ? 'Editar despesa fixa' : 'Nova despesa fixa',
      inputs: [
        { name: 'nome', type: 'text', placeholder: 'Ex.: Aluguel, Luz, Internet', value: atual?.nome ?? '' },
        { name: 'valor', type: 'number', placeholder: 'Valor por mês (R$)', value: atual?.valor ?? '' },
      ],
      buttons: [
        ...(atual
          ? [{ text: 'Excluir', role: 'destructive', handler: () => alterar((b) => ({ ...b, despesasFixas: b.despesasFixas.filter((d) => d.id !== atual.id) })) }]
          : []),
        'Cancelar',
        {
          text: 'Salvar',
          handler: (v: { nome: string; valor: string }) => {
            if (!v.nome?.trim()) {
              toast({ message: 'Informe o nome.', duration: 1500 });
              return false;
            }
            const nova = { id: atual?.id ?? novoId(), nome: v.nome.trim(), valor: num(v.valor) };
            alterar((b) => ({
              ...b,
              despesasFixas: atual ? b.despesasFixas.map((d) => (d.id === nova.id ? nova : d)) : [...b.despesasFixas, nova],
            }));
            return true;
          },
        },
      ],
    });
  };

  const salvarAvulsa = () => {
    if (!editando || !editando.descricao.trim() || editando.valor <= 0)
      return toast({ message: 'Preencha a descrição e o valor.', duration: 1800 });
    alterar((b) => ({
      ...b,
      despesas: b.despesas.some((d) => d.id === editando.id)
        ? b.despesas.map((d) => (d.id === editando.id ? editando : d))
        : [...b.despesas, editando],
    }));
    setEditando(null);
  };

  return (
    <>
      <IonList>
        <IonListHeader>
          <IonLabel>Despesas fixas (todo mês)</IonLabel>
          <IonButton onClick={() => editarFixa()}>
            <IonIcon icon={add} slot="start" /> Nova
          </IonButton>
        </IonListHeader>
        {banco.despesasFixas.length === 0 && (
          <IonItem lines="none">
            <IonNote>Ex.: aluguel, luz, água, internet, contador, sistema, MEI (DAS).</IonNote>
          </IonItem>
        )}
        {banco.despesasFixas.map((d) => (
          <IonItem key={d.id} button onClick={() => editarFixa(d.id)}>
            <IonLabel>{d.nome}</IonLabel>
            <IonNote slot="end">{dinheiro(d.valor)}</IonNote>
          </IonItem>
        ))}
        {banco.despesasFixas.length > 0 && (
          <IonItem lines="none">
            <IonLabel>
              <b>Total por mês</b>
            </IonLabel>
            <IonNote slot="end">
              <b>{dinheiro(somaDe(banco.despesasFixas, (d) => d.valor))}</b>
            </IonNote>
          </IonItem>
        )}
      </IonList>

      <SeletorMes mes={mes} onMudar={setMes} />
      <IonList>
        <IonListHeader>
          <IonLabel>Outras despesas do mês</IonLabel>
          <IonButton
            onClick={() =>
              setEditando({
                id: novoId(),
                data: mes === mesAtual() ? hojeISO() : `${mes}-01`,
                descricao: '',
                categoria: CATEGORIAS_DESPESA[0],
                valor: 0,
              })
            }
          >
            <IonIcon icon={add} slot="start" /> Nova
          </IonButton>
        </IonListHeader>
        {doMes.length === 0 && (
          <IonItem lines="none">
            <IonNote>Compras de material, conserto de equipamento, anúncios...</IonNote>
          </IonItem>
        )}
        {doMes.map((d) => (
          <IonItem key={d.id} button onClick={() => setEditando({ ...d })}>
            <IonLabel>
              <h3>{d.descricao}</h3>
              <p>
                {d.data.split('-').reverse().join('/')} · {d.categoria}
              </p>
            </IonLabel>
            {d.foto && (
              <div slot="end">
                <VerFoto valor={d.foto} />
              </div>
            )}
            <IonNote slot="end">{dinheiro(d.valor)}</IonNote>
          </IonItem>
        ))}
        {doMes.length > 0 && (
          <IonItem lines="none">
            <IonLabel>
              <b>Total do mês</b>
            </IonLabel>
            <IonNote slot="end">
              <b>{dinheiro(somaDe(doMes, (d) => d.valor))}</b>
            </IonNote>
          </IonItem>
        )}
      </IonList>

      <IonModal isOpen={!!editando} onDidDismiss={() => setEditando(null)}>
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonButton onClick={() => setEditando(null)}>Cancelar</IonButton>
            </IonButtons>
            <IonTitle>Despesa</IonTitle>
            <IonButtons slot="end">
              <IonButton strong onClick={salvarAvulsa}>
                Salvar
              </IonButton>
            </IonButtons>
          </IonToolbar>
        </IonHeader>
        {editando && (
          <IonContent className="ion-padding">
            <IonInput label="Descrição" labelPlacement="stacked" fill="outline" value={editando.descricao}
              onIonInput={(e) => setEditando({ ...editando, descricao: String(e.detail.value ?? '') })} />
            <IonInput className="ion-margin-top" label="Valor (R$)" labelPlacement="stacked" fill="outline" type="number" inputmode="decimal"
              value={editando.valor || ''} onIonInput={(e) => setEditando({ ...editando, valor: num(e.detail.value) })} />
            <IonInput className="ion-margin-top" label="Data" labelPlacement="stacked" fill="outline" type="date" value={editando.data}
              onIonChange={(e) => e.detail.value && setEditando({ ...editando, data: String(e.detail.value) })} />
            <IonSelect className="ion-margin-top" label="Categoria" labelPlacement="stacked" fill="outline" value={editando.categoria}
              onIonChange={(e) => setEditando({ ...editando, categoria: e.detail.value })}>
              {CATEGORIAS_DESPESA.map((c) => (
                <IonSelectOption key={c} value={c}>
                  {c}
                </IonSelectOption>
              ))}
            </IonSelect>
            <div className="ion-margin-top">
              <FotoNota valor={editando.foto} onMudar={(foto) => setEditando({ ...editando, foto })} />
            </div>
            {banco.despesas.some((d) => d.id === editando.id) && (
              <IonButton color="danger" fill="outline" expand="block" style={{ marginTop: 24 }}
                onClick={() => {
                  apagarFoto(editando.foto);
                  alterar((b) => ({ ...b, despesas: b.despesas.filter((d) => d.id !== editando.id) }));
                  setEditando(null);
                }}>
                <IonIcon icon={trash} slot="start" /> Excluir despesa
              </IonButton>
            )}
          </IonContent>
        )}
      </IonModal>
    </>
  );
};

/* ===================== INVESTIMENTO INICIAL ===================== */
const Investimentos: React.FC = () => {
  const { banco, alterar } = useDados();
  const [alerta] = useIonAlert();
  const total = somaDe(banco.investimentos, (i) => i.valor);
  const acc = lucroAcumulado(banco);
  const falta = Math.max(0, total - acc.lucro);
  const recuperado = total ? Math.min(100, Math.max(0, (acc.lucro / total) * 100)) : 0;
  const lucroMedioMes = acc.meses ? acc.lucro / acc.meses : 0;

  const editar = (item?: Investimento) =>
    alerta({
      header: item ? 'Editar item' : 'Novo item do investimento',
      inputs: [
        { name: 'nome', type: 'text', placeholder: 'Ex.: Mesa de manicure, Cabine UV', value: item?.nome ?? '' },
        { name: 'valor', type: 'number', placeholder: 'Valor pago (R$)', value: item?.valor ?? '' },
      ],
      buttons: [
        ...(item
          ? [{ text: 'Excluir', role: 'destructive', handler: () => alterar((b) => ({ ...b, investimentos: b.investimentos.filter((x) => x.id !== item.id) })) }]
          : []),
        'Cancelar',
        {
          text: 'Salvar',
          handler: (v: { nome: string; valor: string }) => {
            if (!v.nome?.trim()) return false;
            const novo = { id: item?.id ?? novoId(), nome: v.nome.trim(), valor: num(v.valor) };
            alterar((b) => ({
              ...b,
              investimentos: item ? b.investimentos.map((x) => (x.id === novo.id ? novo : x)) : [...b.investimentos, novo],
            }));
            return true;
          },
        },
      ],
    });

  return (
    <>
      <div className="kpis">
        <Kpi valor={dinheiro(total)} rotulo="Investimento" />
        <Kpi valor={dinheiro(acc.lucro)} rotulo="Lucro acumulado" negativo={acc.lucro < 0} />
        <Kpi valor={dinheiro(falta)} rotulo="Falta recuperar" />
      </div>
      <div className="ion-padding-horizontal">
        <div className="progresso">
          <div style={{ width: `${recuperado}%` }} />
        </div>
        <p>
          <b>{recuperado.toFixed(0)}% recuperado.</b>{' '}
          {!total
            ? 'Cadastre o que você gastou para montar o salão.'
            : falta <= 0
              ? 'Investimento recuperado! Agora é lucro.'
              : lucroMedioMes > 0
                ? `No ritmo atual (${dinheiro(lucroMedioMes)} de lucro por mês), recupera em cerca de ${(falta / lucroMedioMes).toFixed(1)} meses.`
                : 'Conclua atendimentos para ver a previsão.'}
        </p>
        <IonNote>O lucro acumulado já desconta comissões, material e despesas de cada mês.</IonNote>
      </div>
      <IonList>
        <IonListHeader>
          <IonLabel>Itens do investimento</IonLabel>
          <IonButton onClick={() => editar()}>
            <IonIcon icon={add} slot="start" /> Novo
          </IonButton>
        </IonListHeader>
        {banco.investimentos.map((i) => (
          <IonItem key={i.id} button onClick={() => editar(i)}>
            <IonLabel>{i.nome}</IonLabel>
            <IonNote slot="end">{dinheiro(i.valor)}</IonNote>
          </IonItem>
        ))}
      </IonList>
    </>
  );
};

/* ===================== TELA ===================== */
const Caixa: React.FC = () => {
  const [secao, setSecao] = useState<Secao>('resumo');
  const [mes, setMes] = useState(mesAtual());
  return (
    <>
      <IonSegment value={secao} onIonChange={(e) => setSecao(e.detail.value as Secao)}>
        <IonSegmentButton value="resumo">
          <IonLabel>Resumo</IonLabel>
        </IonSegmentButton>
        <IonSegmentButton value="despesas">
          <IonLabel>Despesas</IonLabel>
        </IonSegmentButton>
        <IonSegmentButton value="materiais">
          <IonLabel>Materiais</IonLabel>
        </IonSegmentButton>
        <IonSegmentButton value="investimento">
          <IonLabel>Investido</IonLabel>
        </IonSegmentButton>
      </IonSegment>
      {secao === 'resumo' && <Resumo mes={mes} setMes={setMes} />}
      {secao === 'despesas' && <Despesas mes={mes} setMes={setMes} />}
      {secao === 'materiais' && <Materiais />}
      {secao === 'investimento' && <Investimentos />}
    </>
  );
};

export default Caixa;
