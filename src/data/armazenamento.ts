// Guarda os dados SÓ no aparelho: banco SQLite no Android, IndexedDB no navegador/iPhone (app instalado pelo Safari).
// Nada é enviado para servidor nenhum.
import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection } from '@capacitor-community/sqlite';
import { Banco, bancoVazio } from './types';

const NOME_BANCO = 'agenda_salao';
const CHAVE = 'banco';
const nativo = Capacitor.isNativePlatform();

let conexao: SQLiteDBConnection | null = null;

/* ---------- Navegador / iPhone: IndexedDB (aguenta bem mais que o localStorage, por causa das fotos) ---------- */
let idb: Promise<IDBDatabase> | null = null;

function abrirIdb(): Promise<IDBDatabase> {
  if (!idb)
    idb = new Promise((ok, erro) => {
      const r = indexedDB.open(NOME_BANCO, 1);
      r.onupgradeneeded = () => r.result.createObjectStore('dados');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => erro(r.error);
    });
  return idb;
}

async function idbFazer<T>(modo: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await abrirIdb();
  return new Promise((ok, erro) => {
    const t = db.transaction('dados', modo);
    const req = fn(t.objectStore('dados'));
    t.oncomplete = () => ok(req.result);
    t.onerror = () => erro(t.error);
    t.onabort = () => erro(t.error);
  });
}

async function webLer(): Promise<string | null> {
  try {
    const v = await idbFazer<string | undefined>('readonly', (s) => s.get(CHAVE));
    if (typeof v === 'string') return v;
  } catch (e) {
    console.error('IndexedDB indisponível, usando localStorage', e);
  }
  // versão antiga guardava no localStorage
  return localStorage.getItem(NOME_BANCO);
}

async function webGravar(texto: string): Promise<void> {
  try {
    await idbFazer('readwrite', (s) => s.put(texto, CHAVE));
    localStorage.removeItem(NOME_BANCO);
  } catch (e) {
    console.error('IndexedDB falhou, usando localStorage', e);
    localStorage.setItem(NOME_BANCO, texto);
  }
}

async function webApagar(): Promise<void> {
  await idbFazer('readwrite', (s) => s.delete(CHAVE)).catch(() => undefined);
  localStorage.removeItem(NOME_BANCO);
}

/** Pede ao navegador para não apagar os dados sozinho. */
if (!nativo && typeof navigator !== 'undefined' && navigator.storage?.persist) {
  navigator.storage.persist().catch(() => undefined);
}

async function abrir(): Promise<SQLiteDBConnection> {
  if (conexao) return conexao;
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  await sqlite.checkConnectionsConsistency().catch(() => undefined);
  const existe = (await sqlite.isConnection(NOME_BANCO, false)).result;
  conexao = existe
    ? await sqlite.retrieveConnection(NOME_BANCO, false)
    : await sqlite.createConnection(NOME_BANCO, false, 'no-encryption', 1, false);
  await conexao.open();
  await conexao.execute('CREATE TABLE IF NOT EXISTS dados (chave TEXT PRIMARY KEY NOT NULL, valor TEXT NOT NULL);');
  return conexao;
}

export async function carregar(): Promise<Banco> {
  let texto: string | null = null;
  if (nativo) {
    const db = await abrir();
    const r = await db.query('SELECT valor FROM dados WHERE chave = ?;', [CHAVE]);
    texto = r.values && r.values.length ? r.values[0].valor : null;
  } else {
    texto = await webLer();
  }
  if (!texto) return bancoVazio();
  try {
    return { ...bancoVazio(), ...JSON.parse(texto) };
  } catch {
    return bancoVazio();
  }
}

export async function salvar(banco: Banco): Promise<void> {
  const texto = JSON.stringify(banco);
  if (nativo) {
    const db = await abrir();
    await db.run('INSERT OR REPLACE INTO dados (chave, valor) VALUES (?, ?);', [CHAVE, texto]);
  } else {
    await webGravar(texto);
  }
}

export async function apagarTudo(): Promise<void> {
  if (nativo) {
    const db = await abrir();
    await db.run('DELETE FROM dados;', []);
  } else {
    await webApagar();
  }
}
