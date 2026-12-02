import React, { useEffect, useState } from 'react';
import { IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonModal, IonTitle, IonToolbar, useIonActionSheet, useIonToast } from '@ionic/react';
import { camera, closeCircle, images } from 'ionicons/icons';
import { abrirFoto, capturarFoto, guardarFoto } from '../data/fotos';

/** Botão para fotografar a nota / print, com miniatura e visualização em tela cheia. */
export const FotoNota: React.FC<{ valor?: string; onMudar: (ref: string | undefined) => void; rotulo?: string }> = ({
  valor,
  onMudar,
  rotulo = 'Foto da nota ou print',
}) => {
  const [menu] = useIonActionSheet();
  const [toast] = useIonToast();
  const [img, setImg] = useState<string | null>(null);
  const [cheia, setCheia] = useState(false);

  useEffect(() => {
    let vivo = true;
    if (valor) abrirFoto(valor).then((d) => vivo && setImg(d));
    else setImg(null);
    return () => {
      vivo = false;
    };
  }, [valor]);

  const pegar = async (origem: 'camera' | 'galeria') => {
    const d = await capturarFoto(origem);
    if (!d) return;
    try {
      onMudar(await guardarFoto(d));
    } catch {
      toast({ message: 'Não consegui guardar a foto.', duration: 2000 });
    }
  };

  return (
    <div className="foto-nota">
      {img ? (
        <>
          <img src={img} alt={rotulo} onClick={() => setCheia(true)} />
          <IonButton fill="clear" color="danger" size="small" onClick={() => onMudar(undefined)}>
            <IonIcon icon={closeCircle} slot="start" /> Remover foto
          </IonButton>
        </>
      ) : (
        <IonButton
          fill="outline"
          size="small"
          onClick={() =>
            menu({
              header: rotulo,
              buttons: [
                { text: 'Tirar foto com a câmera', handler: () => void pegar('camera') },
                { text: 'Escolher da galeria (print)', handler: () => void pegar('galeria') },
                { text: 'Voltar', role: 'cancel' },
              ],
            })
          }
        >
          <IonIcon icon={camera} slot="start" /> {rotulo}
        </IonButton>
      )}
      <IonModal isOpen={cheia} onDidDismiss={() => setCheia(false)}>
        <IonHeader>
          <IonToolbar>
            <IonTitle>{rotulo}</IonTitle>
            <IonButtons slot="end">
              <IonButton onClick={() => setCheia(false)}>Fechar</IonButton>
            </IonButtons>
          </IonToolbar>
        </IonHeader>
        <IonContent>{img && <img src={img} alt={rotulo} style={{ width: '100%' }} />}</IonContent>
      </IonModal>
    </div>
  );
};

/** Ícone clicável que abre a foto guardada (para listas). */
export const VerFoto: React.FC<{ valor: string }> = ({ valor }) => {
  const [img, setImg] = useState<string | null>(null);
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <IonButton
        fill="clear"
        size="small"
        onClick={async (e) => {
          e.stopPropagation();
          setImg(await abrirFoto(valor));
          setAberto(true);
        }}
        aria-label="Ver foto da nota"
      >
        <IonIcon icon={images} />
      </IonButton>
      <IonModal isOpen={aberto} onDidDismiss={() => setAberto(false)}>
        <IonHeader>
          <IonToolbar>
            <IonTitle>Nota / comprovante</IonTitle>
            <IonButtons slot="end">
              <IonButton onClick={() => setAberto(false)}>Fechar</IonButton>
            </IonButtons>
          </IonToolbar>
        </IonHeader>
        <IonContent>{img ? <img src={img} alt="Nota" style={{ width: '100%' }} /> : <p className="ion-padding">Foto não encontrada.</p>}</IonContent>
      </IonModal>
    </>
  );
};
