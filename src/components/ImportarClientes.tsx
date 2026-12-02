import React, { useMemo, useRef, useState } from 'react';
import {
  IonButton,
  IonButtons,
  IonCheckbox,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonModal,
  IonNote,
  IonSearchbar,
  IonSpinner,
  IonTitle,
  IonToolbar,
  useIonToast,
} from '@ionic/react';
import { documentText, grid, logoWhatsapp, phonePortrait } from 'ionicons/icons';
import { Capacitor } from '@capacitor/core';
import { useDados } from '../data/store';
import { ClienteImportado, jaExiste, lerContatosDoCelular, lerPlanilha } from '../data/importar';
import { novoId } from '../data/util';

interface Props {
  aberto: boolean;
  onFechar: () => void;
}

const ImportarClientes: React.FC<Props> = ({ aberto, onFechar }) => {
  const { banco, alterar } = useDados();
  const [toast] = useIonToast();
  const [lista, setLista] = useState<ClienteImportado[] | null>(null);
  const [marcados, setMarcados] = useState<Set<number>>(new Set());
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(false);
  const arquivo = useRef<HTMLInputElement>(null);
  const nativo = Capacitor.isNativePlatform();

  const fechar = () => {
    setLista(null);
    setMarcados(new Set());
    setBusca('');
    onFechar();
  };

  const mostrar = (l: ClienteImportado[], origem: string) => {
    if (!l.length) {
      toast({ message: `Nenhum contato encontrado em ${origem}.`, duration: 2500 });
      return;
    }
    setLista(l);
    // já vem marcado quem ainda não está cadastrado (exceto contatos do celular, que são muitos)
    setMarcados(new Set(origem === 'contatos' ? [] : l.map((c, i) => (jaExiste(banco.clientes, c) ? -1 : i)).filter((i) => i >= 0)));
  };

  const doCelular = async () => {
    setCarregando(true);
    try {
      mostrar(await lerContatosDoCelular(), 'contatos');
    } catch (e) {
      const m = (e as Error).message;
      toast({
        message:
          m === 'sem-permissao'
            ? 'Sem permissão para ler os contatos. Libere em Configurações do celular > Apps > Agenda do Salão > Permissões.'
            : m === 'so-no-celular'
              ? 'Isso só funciona no app instalado no celular.'
              : 'Não foi possível ler os contatos.',
        duration: 4000,
      });
    } finally {
      setCarregando(false);
    }
  };

  const deArquivo = async (f: File) => {
    setCarregando(true);
    try {
      mostrar(await lerPlanilha(f), 'o arquivo');
    } catch {
      toast({ message: 'Não consegui ler esse arquivo. Use Excel (.xlsx), .csv ou .vcf.', duration: 3000, color: 'danger' });
    } finally {
      setCarregando(false);
    }
  };

  const visiveis = useMemo(() => {
    if (!lista) return [];
    const q = busca.trim().toLowerCase();
    return lista.map((c, i) => ({ c, i })).filter(({ c }) => !q || c.nome.toLowerCase().includes(q) || c.telefone.includes(q));
  }, [lista, busca]);

  const importar = () => {
    if (!lista) return;
    const novos = lista
      .filter((_, i) => marcados.has(i))
      .filter((c) => !jaExiste(banco.clientes, c))
      .map((c) => ({
        id: novoId(),
        nome: c.nome.trim(),
        telefone: c.telefone.trim(),
        observacao: c.observacao.trim(),
        molde: c.molde.trim() || undefined,
      }));
    alterar((b) => ({ ...b, clientes: [...b.clientes, ...novos] }));
    toast({ message: `${novos.length} cliente(s) importada(s).`, duration: 2500, color: 'success' });
    fechar();
  };

  const alternar = (i: number) => {
    const n = new Set(marcados);
    if (n.has(i)) n.delete(i);
    else n.add(i);
    setMarcados(n);
  };

  return (
    <IonModal isOpen={aberto} onDidDismiss={fechar}>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={lista ? () => setLista(null) : fechar}>{lista ? 'Voltar' : 'Fechar'}</IonButton>
          </IonButtons>
          <IonTitle>Importar clientes</IonTitle>
          {lista && (
            <IonButtons slot="end">
              <IonButton strong disabled={!marcados.size} onClick={importar}>
                Importar ({marcados.size})
              </IonButton>
            </IonButtons>
          )}
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        {carregando && (
          <div className="ion-text-center">
            <IonSpinner />
          </div>
        )}

        {!lista && !carregando && (
          <>
            <IonList>
              <IonItem button detail onClick={doCelular} disabled={!nativo}>
                <IonIcon icon={logoWhatsapp} slot="start" color="success" />
                <IonLabel className="ion-text-wrap">
                  <h2>Contatos do WhatsApp / do celular</h2>
                  <p>
                    O WhatsApp usa os contatos do celular. Você escolhe quais são clientes.
                    {!nativo && ' (só no app instalado no celular)'}
                  </p>
                </IonLabel>
              </IonItem>
              <IonItem button detail onClick={() => arquivo.current?.click()}>
                <IonIcon icon={grid} slot="start" color="success" />
                <IonLabel className="ion-text-wrap">
                  <h2>Planilha do Excel ou CSV</h2>
                  <p>Precisa ter uma coluna "Nome" e uma "Telefone" (ou Celular/WhatsApp). Pode ter "Observação" e "Molde".</p>
                </IonLabel>
              </IonItem>
              <IonItem button detail onClick={() => arquivo.current?.click()}>
                <IonIcon icon={documentText} slot="start" />
                <IonLabel className="ion-text-wrap">
                  <h2>Arquivo de contatos (.vcf)</h2>
                  <p>Do Google Contatos (Exportar → vCard) ou contato compartilhado pelo WhatsApp.</p>
                </IonLabel>
              </IonItem>
            </IonList>
            <IonNote>
              <IonIcon icon={phonePortrait} /> Os contatos são lidos só no seu celular e não são enviados para lugar nenhum.
              Clientes que já estão cadastradas (mesmo telefone) não são repetidas.
            </IonNote>
          </>
        )}

        {lista && !carregando && (
          <>
            <IonSearchbar placeholder="Buscar" value={busca} onIonInput={(e) => setBusca(e.detail.value ?? '')} />
            <div className="ion-padding-bottom">
              <IonButton size="small" fill="outline" onClick={() => setMarcados(new Set(visiveis.filter(({ c }) => !jaExiste(banco.clientes, c)).map(({ i }) => i)))}>
                Marcar todos {busca && 'da busca'}
              </IonButton>
              <IonButton size="small" fill="clear" onClick={() => setMarcados(new Set())}>
                Desmarcar
              </IonButton>
            </div>
            <IonList>
              {visiveis.slice(0, 500).map(({ c, i }) => {
                const existe = jaExiste(banco.clientes, c);
                return (
                  <IonItem key={i} lines="full">
                    <IonCheckbox slot="start" disabled={existe} checked={marcados.has(i)} onIonChange={() => alternar(i)} aria-label={c.nome} />
                    <IonLabel>
                      <h3>{c.nome}</h3>
                      <p>
                        {c.telefone || 'sem telefone'}
                        {existe && ' · já cadastrada'}
                      </p>
                    </IonLabel>
                  </IonItem>
                );
              })}
            </IonList>
            {visiveis.length > 500 && <IonNote>Mostrando 500 de {visiveis.length}. Use a busca para achar as outras.</IonNote>}
          </>
        )}

        <input
          ref={arquivo}
          type="file"
          accept=".xlsx,.csv,.txt,.vcf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/vcard,text/x-vcard"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) deArquivo(f);
            e.target.value = '';
          }}
        />
      </IonContent>
    </IonModal>
  );
};

export default ImportarClientes;
