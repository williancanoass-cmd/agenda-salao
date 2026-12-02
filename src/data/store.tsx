import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Banco, bancoVazio } from './types';
import * as armazenamento from './armazenamento';

interface Contexto {
  banco: Banco;
  pronto: boolean;
  /** Altera os dados e salva no aparelho. */
  alterar: (fn: (b: Banco) => Banco) => void;
  /** Substitui tudo (usado ao restaurar um backup). */
  substituir: (b: Banco) => Promise<void>;
  /** Apaga todos os dados do aparelho (direito de exclusão - LGPD). */
  apagarTudo: () => Promise<void>;
}

const Ctx = createContext<Contexto | null>(null);

export const DadosProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [banco, setBanco] = useState<Banco>(bancoVazio());
  const [pronto, setPronto] = useState(false);
  const fila = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    armazenamento
      .carregar()
      .then(setBanco)
      .catch((e) => console.error('Erro ao carregar dados', e))
      .finally(() => setPronto(true));
  }, []);

  const gravar = (b: Banco) => {
    fila.current = fila.current
      .then(() => armazenamento.salvar(b))
      .catch((e) => console.error('Erro ao salvar dados', e));
  };

  const alterar = useCallback((fn: (b: Banco) => Banco) => {
    setBanco((atual) => {
      const novo = fn(atual);
      gravar(novo);
      return novo;
    });
  }, []);

  const substituir = useCallback(async (b: Banco) => {
    const novo = { ...bancoVazio(), ...b };
    setBanco(novo);
    gravar(novo);
    await fila.current;
  }, []);

  const apagarTudo = useCallback(async () => {
    await fila.current;
    await armazenamento.apagarTudo();
    setBanco(bancoVazio());
  }, []);

  return (
    <Ctx.Provider value={{ banco, pronto, alterar, substituir, apagarTudo }}>{children}</Ctx.Provider>
  );
};

export const useDados = (): Contexto => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useDados fora do DadosProvider');
  return c;
};
