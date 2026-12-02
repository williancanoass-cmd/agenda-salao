import React from 'react';
import { IonButton, IonIcon } from '@ionic/react';
import { chevronBack, chevronForward } from 'ionicons/icons';
import { hojeISO, nomeMes, somarMeses } from '../data/util';

interface Props {
  mes: string; // "2026-12"
  onMudarMes: (mes: string) => void;
  selecionada?: string; // "2026-12-02"
  onEscolher: (data: string) => void;
  /** Quantos horários tem no dia (mostra a bolinha com o número). */
  contar?: (data: string) => number;
  /** Dia em que o salão não abre (fica cinza). */
  fechado?: (data: string) => boolean;
  /** Bloqueia dias passados (usado na hora de marcar). */
  bloquearPassado?: boolean;
}

const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

/** Calendário do mês: toque num dia para escolher. */
const CalendarioMes: React.FC<Props> = ({ mes, onMudarMes, selecionada, onEscolher, contar, fechado, bloquearPassado }) => {
  const [a, m] = mes.split('-').map(Number);
  const primeiroDia = new Date(a, m - 1, 1).getDay();
  const diasNoMes = new Date(a, m, 0).getDate();
  const hoje = hojeISO();
  const celulas: (string | null)[] = [
    ...Array.from({ length: primeiroDia }, () => null),
    ...Array.from({ length: diasNoMes }, (_, i) => `${mes}-${String(i + 1).padStart(2, '0')}`),
  ];
  while (celulas.length % 7) celulas.push(null);
  const maior = Math.max(1, ...celulas.map((d) => (d && contar ? contar(d) : 0)));

  return (
    <div className="calendario">
      <div className="cal-topo">
        <IonButton fill="clear" size="small" onClick={() => onMudarMes(somarMeses(mes, -1))} aria-label="Mês anterior">
          <IonIcon icon={chevronBack} />
        </IonButton>
        <b onClick={() => onMudarMes(hoje.slice(0, 7))}>{nomeMes(mes)}</b>
        <IonButton fill="clear" size="small" onClick={() => onMudarMes(somarMeses(mes, 1))} aria-label="Próximo mês">
          <IonIcon icon={chevronForward} />
        </IonButton>
      </div>
      <div className="cal-grade">
        {SEMANA.map((s, i) => (
          <div key={'s' + i} className="cal-sem">
            {s}
          </div>
        ))}
        {celulas.map((d, i) => {
          if (!d) return <div key={i} />;
          const n = contar ? contar(d) : 0;
          const passado = d < hoje;
          const bloqueado = bloquearPassado && passado;
          const cls = [
            'cal-dia',
            d === hoje ? 'hoje' : '',
            d === selecionada ? 'sel' : '',
            fechado?.(d) ? 'fechado' : '',
            passado ? 'passado' : '',
            bloqueado ? 'bloq' : '',
          ].join(' ');
          return (
            <button key={d} className={cls} disabled={bloqueado} onClick={() => onEscolher(d)}>
              <span>{Number(d.slice(8))}</span>
              {n > 0 && (
                <i className="cal-n" style={{ opacity: 0.45 + 0.55 * (n / maior) }}>
                  {n}
                </i>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default CalendarioMes;
