import React, { useState } from 'react';
import {
  IonApp,
  IonButton,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonLabel,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonTitle,
  IonToolbar,
  setupIonicReact,
} from '@ionic/react';
import { calendar, home, people, cut, settings, wallet } from 'ionicons/icons';

/* CSS do Ionic */
import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';
import './app.css';

import { DadosProvider, useDados } from './data/store';
import BoasVindas from './pages/BoasVindas';
import Agenda from './pages/Agenda';
import Inicio from './pages/Inicio';
import Clientes from './pages/Clientes';
import Equipe from './pages/Equipe';
import Caixa from './pages/Caixa';
import Ajustes, { FormSalao, SALAO_PADRAO } from './pages/Ajustes';

setupIonicReact();

type Aba = 'inicio' | 'agenda' | 'clientes' | 'caixa' | 'equipe' | 'ajustes';

const TITULOS: Record<Aba, string> = {
  inicio: 'Início',
  agenda: 'Agenda',
  clientes: 'Clientes',
  caixa: 'Caixa e contas',
  equipe: 'Equipe e serviços',
  ajustes: 'Ajustes',
};

const Telas: React.FC = () => {
  const { banco, pronto, alterar } = useDados();
  const [aba, setAba] = useState<Aba>('inicio');
  const [dataAgenda, setDataAgenda] = useState<string | undefined>(undefined);
  const [iniciado, setIniciado] = useState(false);

  if (!pronto)
    return (
      <IonPage>
        <IonContent className="ion-padding ion-text-center">
          <IonSpinner style={{ marginTop: '40vh' }} />
        </IonContent>
      </IonPage>
    );

  // 1) Aceite da política de privacidade
  if (!banco.consentimento) return <BoasVindas />;

  // 2) Configuração do salão na primeira vez
  if (!banco.salao)
    return (
      <IonPage>
        <IonHeader>
          <IonToolbar color="primary">
            <IonTitle>Seu salão</IonTitle>
          </IonToolbar>
        </IonHeader>
        <IonContent className="ion-padding">
          <p>Conte um pouco sobre o seu espaço. Dá para mudar depois em Ajustes.</p>
          <FormSalao inicial={SALAO_PADRAO} textoBotao="Começar" onSalvar={(s) => alterar((b) => ({ ...b, salao: s }))} />
        </IonContent>
      </IonPage>
    );

  // 3) Tela de abertura com o logotipo do salão (se a proprietária colocou um)
  if (banco.salao.logo && !iniciado)
    return (
      <IonPage>
        <IonContent>
          <div className="abertura">
            <img src={banco.salao.logo} alt={`Logotipo de ${banco.salao.nome}`} />
            <h1>{banco.salao.nome}</h1>
            <IonButton size="large" shape="round" onClick={() => setIniciado(true)}>
              Iniciar
            </IonButton>
          </div>
        </IonContent>
      </IonPage>
    );

  // 4) App normal com abas embaixo
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>
            {aba === 'inicio' && banco.salao.logo && <img className="logo-mini" src={banco.salao.logo} alt="" />}
            {aba === 'inicio' ? banco.salao.nome : TITULOS[aba]}
          </IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        {aba === 'inicio' && (
          <Inicio
            irParaAgenda={(d) => {
              setDataAgenda(d);
              setAba('agenda');
            }}
          />
        )}
        {aba === 'agenda' && <Agenda key={dataAgenda} dataInicial={dataAgenda} />}
        {aba === 'clientes' && <Clientes />}
        {aba === 'caixa' && <Caixa />}
        {aba === 'equipe' && <Equipe />}
        {aba === 'ajustes' && <Ajustes />}
      </IonContent>
      <IonFooter>
        <IonToolbar>
          <IonSegment
            value={aba}
            onIonChange={(e) => {
              setDataAgenda(undefined);
              setAba(e.detail.value as Aba);
            }}
            className="abas"
          >
            <IonSegmentButton value="inicio" layout="icon-top">
              <IonIcon icon={home} />
              <IonLabel>Início</IonLabel>
            </IonSegmentButton>
            <IonSegmentButton value="agenda" layout="icon-top">
              <IonIcon icon={calendar} />
              <IonLabel>Agenda</IonLabel>
            </IonSegmentButton>
            <IonSegmentButton value="clientes" layout="icon-top">
              <IonIcon icon={people} />
              <IonLabel>Clientes</IonLabel>
            </IonSegmentButton>
            <IonSegmentButton value="caixa" layout="icon-top">
              <IonIcon icon={wallet} />
              <IonLabel>Caixa</IonLabel>
            </IonSegmentButton>
            <IonSegmentButton value="equipe" layout="icon-top">
              <IonIcon icon={cut} />
              <IonLabel>Equipe</IonLabel>
            </IonSegmentButton>
            <IonSegmentButton value="ajustes" layout="icon-top">
              <IonIcon icon={settings} />
              <IonLabel>Ajustes</IonLabel>
            </IonSegmentButton>
          </IonSegment>
        </IonToolbar>
      </IonFooter>
    </IonPage>
  );
};

const App: React.FC = () => (
  <IonApp>
    <DadosProvider>
      <Telas />
    </DadosProvider>
  </IonApp>
);

export default App;
