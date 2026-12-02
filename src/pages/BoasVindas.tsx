import React, { useRef, useState } from 'react';
import {
  IonButton,
  IonCheckbox,
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonAlert,
  useIonToast,
} from '@ionic/react';
import { Banco } from '../data/types';
import { lerBackup } from '../data/arquivo';
import { useDados } from '../data/store';
import { VERSAO_POLITICA } from '../data/types';
import TextoPrivacidade from '../components/TextoPrivacidade';

/** Primeira abertura: aceite da política de privacidade (LGPD). */
const BoasVindas: React.FC = () => {
  const { alterar, substituir } = useDados();
  const [aceito, setAceito] = useState(false);
  const arquivo = useRef<HTMLInputElement>(null);
  const [alerta] = useIonAlert();
  const [toast] = useIonToast();

  // Restaurar um backup já na primeira tela (ex.: levar os dados do PC para o celular)
  const restaurar = async (f: File) => {
    try {
      const r = await lerBackup(f);
      if (!r.ok) {
        alerta({ header: 'Não deu para restaurar', message: r.erro, buttons: ['Entendi'] });
        return;
      }
      const dados = r.dados as unknown as Banco;
      alerta({
        header: 'Restaurar backup?',
        message: `${dados.salao?.nome ?? 'Salão'}: ${dados.clientes.length} cliente(s), ${dados.servicos?.length ?? 0} serviço(s), ${dados.agendamentos.length} horário(s).`,
        buttons: [
          'Cancelar',
          {
            text: 'Restaurar',
            handler: () => {
              substituir({ ...dados, consentimento: dados.consentimento ?? { aceitoEm: new Date().toISOString(), versao: VERSAO_POLITICA } }).then(() =>
                toast({ message: 'Backup restaurado!', duration: 2000, color: 'success' }),
              );
            },
          },
        ],
      });
    } catch (e) {
      alerta({ header: 'Não deu para restaurar', message: String((e as Error)?.message ?? e), buttons: ['Entendi'] });
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>Bem-vinda à Agenda do Salão</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <div className="caixa-restaurar">
          <span>Já usava o app em outro aparelho?</span>
          <IonButton expand="block" fill="outline" onClick={() => arquivo.current?.click()}>
            Restaurar backup
          </IonButton>
        </div>
        <TextoPrivacidade />
        <IonCheckbox
          labelPlacement="end"
          checked={aceito}
          onIonChange={(e) => setAceito(e.detail.checked)}
          style={{ margin: '16px 0' }}
        >
          Li e aceito a política de privacidade
        </IonCheckbox>
        <IonButton
          expand="block"
          disabled={!aceito}
          onClick={() =>
            alterar((b) => ({
              ...b,
              consentimento: { aceitoEm: new Date().toISOString(), versao: VERSAO_POLITICA },
            }))
          }
        >
          Continuar
        </IonButton>
        <input
          ref={arquivo}
          type="file"
          accept="application/json,.json,*/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) restaurar(f);
          }}
        />
      </IonContent>
    </IonPage>
  );
};

export default BoasVindas;
