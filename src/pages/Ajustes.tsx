import React, { useRef, useState } from 'react';
import {
  IonButton,
  IonCheckbox,
  IonContent,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonModal,
  IonNote,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  useIonAlert,
  useIonToast,
} from '@ionic/react';
import { cloudDownload, cloudUpload, documentText, image, trash } from 'ionicons/icons';
import { compartilharArquivo, lerBackup, lerImagemReduzida } from '../data/arquivo';
import { useDados } from '../data/store';
import { Banco, Salao } from '../data/types';
import { NOMES_DIAS, hojeISO } from '../data/util';
import TextoPrivacidade from '../components/TextoPrivacidade';

export const SALAO_PADRAO: Salao = {
  nome: '',
  abre: '09:00',
  fecha: '19:00',
  diasAbertos: [1, 2, 3, 4, 5, 6],
  intervaloMin: 15,
};

/** Formulário com os dados do salão (usado também na primeira configuração). */
export const FormSalao: React.FC<{ inicial: Salao; textoBotao: string; onSalvar: (s: Salao) => void }> = ({
  inicial,
  textoBotao,
  onSalvar,
}) => {
  const [s, setS] = useState<Salao>(inicial);
  const fotoRef = useRef<HTMLInputElement>(null);
  const [toastLogo] = useIonToast();
  return (
    <div>
      <div className="logo-editor">
        <div className="logo-caixa" onClick={() => fotoRef.current?.click()}>
          {s.logo ? <img src={s.logo} alt="Logotipo do salão" /> : <span>Toque para colocar o logotipo</span>}
        </div>
        <div>
          <IonButton size="small" fill="outline" onClick={() => fotoRef.current?.click()}>
            <IonIcon icon={image} slot="start" /> {s.logo ? 'Trocar logotipo' : 'Escolher logotipo'}
          </IonButton>
          {s.logo && (
            <IonButton size="small" fill="clear" color="danger" onClick={() => setS({ ...s, logo: undefined })}>
              Tirar
            </IonButton>
          )}
          <IonNote>
            <br />
            Aparece na abertura do app, com o botão "Iniciar".
          </IonNote>
        </div>
        <input
          ref={fotoRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            lerImagemReduzida(f)
              .then((logo) => setS((atual) => ({ ...atual, logo })))
              .catch(() => toastLogo({ message: 'Não consegui abrir essa imagem.', duration: 2000 }));
          }}
        />
      </div>
      <IonInput
        className="ion-margin-top"
        label="Nome do salão / estúdio"
        labelPlacement="stacked"
        fill="outline"
        value={s.nome}
        onIonInput={(e) => setS({ ...s, nome: String(e.detail.value ?? '') })}
      />
      <div className="duas-colunas ion-margin-top">
        <IonInput label="Abre às" labelPlacement="stacked" fill="outline" type="time" value={s.abre}
          onIonChange={(e) => setS({ ...s, abre: String(e.detail.value || s.abre) })} />
        <IonInput label="Fecha às" labelPlacement="stacked" fill="outline" type="time" value={s.fecha}
          onIonChange={(e) => setS({ ...s, fecha: String(e.detail.value || s.fecha) })} />
      </div>
      <IonInput
        className="ion-margin-top"
        label="Horários de quantos em quantos minutos"
        labelPlacement="stacked"
        fill="outline"
        type="number"
        value={s.intervaloMin}
        onIonInput={(e) => setS({ ...s, intervaloMin: Math.max(5, Number(e.detail.value) || 15) })}
      />
      <p>Dias que abre:</p>
      <div className="dias">
        {NOMES_DIAS.map((nome, i) => (
          <IonCheckbox
            key={i}
            labelPlacement="end"
            checked={s.diasAbertos.includes(i)}
            onIonChange={(e) =>
              setS({
                ...s,
                diasAbertos: e.detail.checked ? [...s.diasAbertos, i].sort() : s.diasAbertos.filter((d) => d !== i),
              })
            }
          >
            {nome}
          </IonCheckbox>
        ))}
      </div>
      <IonButton expand="block" className="ion-margin-top" disabled={!s.nome.trim()} onClick={() => onSalvar(s)}>
        {textoBotao}
      </IonButton>
    </div>
  );
};

/** Gera o arquivo com todos os dados e abre o "Compartilhar" do celular. */
const exportar = (banco: Banco) =>
  compartilharArquivo(`agenda-salao-backup-${hojeISO()}.json`, JSON.stringify(banco, null, 2), 'application/json', 'Backup da agenda');

const Ajustes: React.FC = () => {
  const { banco, alterar, substituir, apagarTudo } = useDados();
  const [alerta] = useIonAlert();
  const [toast] = useIonToast();
  const [verPolitica, setVerPolitica] = useState(false);
  const arquivo = useRef<HTMLInputElement>(null);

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
        message: 'Os dados atuais deste celular serão trocados pelos do arquivo.',
        buttons: [
          'Cancelar',
          {
            text: 'Restaurar',
            handler: () => {
              substituir(dados).then(() => toast({ message: 'Backup restaurado.', duration: 2000 }));
            },
          },
        ],
      });
    } catch {
      toast({ message: 'Esse arquivo não é um backup válido do app.', duration: 2500, color: 'danger' });
    }
  };

  const confirmarApagar = () =>
    alerta({
      header: 'Apagar TODOS os dados?',
      message:
        'Apaga a agenda, clientes, equipe e serviços deste celular. Não dá para desfazer. Faça um backup antes, se quiser guardar.',
      inputs: [{ name: 'conf', type: 'text', placeholder: 'Digite APAGAR para confirmar' }],
      buttons: [
        'Cancelar',
        {
          text: 'Apagar tudo',
          role: 'destructive',
          handler: (v: { conf?: string }) => {
            if ((v.conf ?? '').trim().toUpperCase() !== 'APAGAR') {
              toast({ message: 'Nada foi apagado.', duration: 2000 });
              return;
            }
            apagarTudo();
          },
        },
      ],
    });

  return (
    <div className="ion-padding">
      <h2>Dados do salão</h2>
      {banco.salao && (
        <FormSalao
          key={JSON.stringify(banco.salao)}
          inicial={banco.salao}
          textoBotao="Salvar alterações"
          onSalvar={(s) => {
            alterar((b) => ({ ...b, salao: s }));
            toast({ message: 'Salvo.', duration: 1500 });
          }}
        />
      )}

      <IonList className="ion-margin-top">
        <IonListHeader>
          <IonLabel>Privacidade e seus dados (LGPD)</IonLabel>
        </IonListHeader>
        <IonItem button onClick={() => exportar(banco).catch(() => toast({ message: 'Não foi possível exportar.', duration: 2000 }))}>
          <IonIcon icon={cloudUpload} slot="start" />
          <IonLabel>
            <h3>Exportar meus dados / backup</h3>
            <p>Gera um arquivo para salvar no Drive, e-mail etc.</p>
          </IonLabel>
        </IonItem>
        <IonItem button onClick={() => arquivo.current?.click()}>
          <IonIcon icon={cloudDownload} slot="start" />
          <IonLabel>
            <h3>Restaurar backup</h3>
            <p>Escolher um arquivo exportado antes</p>
          </IonLabel>
        </IonItem>
        <IonItem button onClick={() => setVerPolitica(true)}>
          <IonIcon icon={documentText} slot="start" />
          <IonLabel>Política de privacidade</IonLabel>
        </IonItem>
        <IonItem button onClick={confirmarApagar}>
          <IonIcon icon={trash} slot="start" color="danger" />
          <IonLabel color="danger">Apagar todos os dados do app</IonLabel>
        </IonItem>
      </IonList>
      {banco.consentimento && (
        <IonNote>
          Política aceita em {new Date(banco.consentimento.aceitoEm).toLocaleString('pt-BR')} (versão{' '}
          {banco.consentimento.versao}).
        </IonNote>
      )}

      <input
        ref={arquivo}
        type="file"
        accept="application/json,.json"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) restaurar(f);
          e.target.value = '';
        }}
      />

      <IonModal isOpen={verPolitica} onDidDismiss={() => setVerPolitica(false)}>
        <IonHeader>
          <IonToolbar>
            <IonTitle>Privacidade</IonTitle>
            <IonButtons slot="end">
              <IonButton onClick={() => setVerPolitica(false)}>Fechar</IonButton>
            </IonButtons>
          </IonToolbar>
        </IonHeader>
        <IonContent className="ion-padding">
          <TextoPrivacidade />
        </IonContent>
      </IonModal>
    </div>
  );
};

export default Ajustes;
