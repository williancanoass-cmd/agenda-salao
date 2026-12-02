import React, { useEffect, useMemo, useState } from 'react';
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
  IonModal,
  IonNote,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
  useIonAlert,
  useIonToast,
} from '@ionic/react';
import { pricetag } from 'ionicons/icons';
import { useDados } from '../data/store';
import { Agendamento, FORMAS_PAGAMENTO, FormaPagamento } from '../data/types';
import { ajustarEstoque, dinheiro, duracaoDe, fecharAtendimento, paraHora, paraMin, valorComDesconto } from '../data/util';

/** Serviços da visita que ainda faltam concluir (marcados, do mesmo grupo). */
export const pendentesDaVisita = (agendamentos: Agendamento[], grupoId?: string) =>
  grupoId
    ? agendamentos
        .filter((a) => a.grupoId === grupoId && a.status === 'marcado')
        .sort((a, b) => a.inicio.localeCompare(b.inicio))
    : [];

const num = (v: unknown) => Number(String(v ?? '').replace(',', '.')) || 0;

interface Props {
  grupoId: string | null;
  onFechar: () => void;
}

/** Recebe todos os serviços de uma visita de uma vez, com um pagamento só. */
const ConcluirVisita: React.FC<Props> = ({ grupoId, onFechar }) => {
  const { banco, alterar } = useDados();
  const [alerta] = useIonAlert();
  const [toast] = useIonToast();
  const [forma, setForma] = useState<FormaPagamento>('pix');
  const [descontoGeral, setDescontoGeral] = useState(0);
  const [total, setTotal] = useState<number | null>(null); // null = calculado

  const itens = useMemo(() => pendentesDaVisita(banco.agendamentos, grupoId ?? undefined), [banco.agendamentos, grupoId]);
  const subtotal = itens.reduce((t, a) => t + valorComDesconto(banco, a), 0);
  const calculado = Math.max(0, subtotal - descontoGeral);
  const totalFinal = total ?? calculado;

  useEffect(() => {
    setForma('pix');
    setDescontoGeral(0);
    setTotal(null);
  }, [grupoId]);

  const cliente = banco.clientes.find((c) => c.id === itens[0]?.clienteId);

  const pedirDesconto = () =>
    alerta({
      header: 'Desconto na visita',
      message: `Subtotal: ${dinheiro(subtotal)}. Preencha em R$ ou em %.`,
      inputs: [
        { name: 'reais', type: 'number', placeholder: 'Desconto em R$', value: descontoGeral || '' },
        { name: 'pct', type: 'number', placeholder: 'ou em %' },
      ],
      buttons: [
        'Cancelar',
        {
          text: 'Aplicar',
          handler: (v: { reais?: string; pct?: string }) => {
            const pct = num(v.pct);
            const d = pct > 0 ? (subtotal * Math.min(100, pct)) / 100 : num(v.reais);
            setDescontoGeral(Math.round(Math.min(subtotal, Math.max(0, d)) * 100) / 100);
            setTotal(null);
          },
        },
      ],
    });

  const confirmar = () => {
    if (!itens.length) return onFechar();
    // divide o valor recebido entre os serviços, proporcional ao preço de cada um
    const bases = itens.map((a) => valorComDesconto(banco, a));
    const somaBases = bases.reduce((t, x) => t + x, 0);
    let restante = Math.round(totalFinal * 100);
    const partes = bases.map((b, i) => {
      if (i === bases.length - 1) return restante / 100;
      const p = somaBases > 0 ? Math.round((totalFinal * b * 100) / somaBases) : Math.round((totalFinal * 100) / bases.length);
      restante -= p;
      return p / 100;
    });
    alterar((b) => {
      let materiais = b.materiais;
      const fechados = new Map<string, Agendamento>();
      itens.forEach((a, i) => {
        const preco = b.servicos.find((s) => s.id === a.servicoId)?.preco ?? 0;
        const desconto = Math.max(0, Math.round((preco - partes[i]) * 100) / 100);
        const f = fecharAtendimento(b, { ...a, formaPagamento: forma, desconto: desconto || undefined }, partes[i]);
        materiais = ajustarEstoque(materiais, a, f);
        fechados.set(a.id, f);
      });
      return { ...b, materiais, agendamentos: b.agendamentos.map((x) => fechados.get(x.id) ?? x) };
    });
    toast({ message: `Visita concluída: ${dinheiro(totalFinal)} recebidos.`, duration: 2200, color: 'success' });
    onFechar();
  };

  return (
    <IonModal isOpen={!!grupoId} onDidDismiss={onFechar}>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={onFechar}>Cancelar</IonButton>
          </IonButtons>
          <IonTitle>Concluir visita</IonTitle>
          <IonButtons slot="end">
            <IonButton strong onClick={confirmar} disabled={!itens.length}>
              Receber
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <h2 style={{ marginTop: 0 }}>{cliente?.nome ?? 'Cliente'}</h2>
        {!itens.length && <IonNote>Não há serviços pendentes nesta visita.</IonNote>}
        <IonList>
          {itens.map((a) => {
            const s = banco.servicos.find((x) => x.id === a.servicoId);
            const p = banco.profissionais.find((x) => x.id === a.profissionalId);
            return (
              <IonItem key={a.id}>
                <IonLabel>
                  <h3>{s?.nome ?? 'Serviço'}</h3>
                  <p>
                    {a.inicio}–{paraHora(paraMin(a.inicio) + duracaoDe(banco, a))} · {p?.nome ?? '—'}
                    {a.desconto ? ` · desconto ${dinheiro(a.desconto)}` : ''}
                  </p>
                </IonLabel>
                <IonNote slot="end">{dinheiro(valorComDesconto(banco, a))}</IonNote>
              </IonItem>
            );
          })}
          <IonItem lines="none">
            <IonLabel>Subtotal</IonLabel>
            <IonNote slot="end">{dinheiro(subtotal)}</IonNote>
          </IonItem>
          {descontoGeral > 0 && (
            <IonItem lines="none">
              <IonLabel>Desconto na visita</IonLabel>
              <IonNote slot="end">− {dinheiro(descontoGeral)}</IonNote>
            </IonItem>
          )}
        </IonList>

        <IonButton size="small" fill="outline" onClick={pedirDesconto} disabled={!itens.length}>
          <IonIcon icon={pricetag} slot="start" /> {descontoGeral ? 'Mudar desconto' : 'Dar desconto na visita'}
        </IonButton>

        <div className="caixa-pagamento ion-margin-top">
          <IonInput
            label="Total recebido (R$)"
            labelPlacement="stacked"
            fill="outline"
            type="number"
            inputmode="decimal"
            value={totalFinal}
            onIonInput={(e) => setTotal(Math.max(0, num(e.detail.value)))}
          />
          <IonSelect
            className="ion-margin-top"
            label="Forma de pagamento"
            labelPlacement="stacked"
            fill="outline"
            value={forma}
            onIonChange={(e) => setForma(e.detail.value as FormaPagamento)}
          >
            {Object.entries(FORMAS_PAGAMENTO).map(([k, v]) => (
              <IonSelectOption key={k} value={k}>
                {v}
              </IonSelectOption>
            ))}
          </IonSelect>
          <IonNote>
            O valor é dividido entre os serviços pelo preço de cada um, para a comissão de cada profissional e o caixa ficarem certos. O
            material de todos sai do estoque.
          </IonNote>
        </div>
      </IonContent>
    </IonModal>
  );
};

export default ConcluirVisita;
