// Leitura de clientes de outras fontes: contatos do celular, arquivo .vcf e planilha (Excel/CSV).
import { Capacitor } from '@capacitor/core';
import { Cliente } from './types';

export interface ClienteImportado {
  nome: string;
  telefone: string;
  observacao: string;
  molde: string;
}

export const soDigitos = (t: string) => (t || '').replace(/\D/g, '');

/** Chave para achar repetidas: últimos 8 dígitos do telefone, ou o nome. */
export const chaveCliente = (nome: string, tel: string) => {
  const d = soDigitos(tel);
  return d.length >= 8 ? 'tel:' + d.slice(-8) : 'nome:' + nome.trim().toLowerCase();
};

export const jaExiste = (clientes: Cliente[], c: ClienteImportado) => {
  const k = chaveCliente(c.nome, c.telefone);
  return clientes.some((x) => chaveCliente(x.nome, x.telefone) === k);
};

/** Tira repetidas dentro da própria lista importada. */
export const semRepetidas = (l: ClienteImportado[]) => {
  const vistos = new Set<string>();
  return l.filter((c) => {
    if (!c.nome.trim()) return false;
    const k = chaveCliente(c.nome, c.telefone);
    if (vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
};

/* ---------- Contatos do celular (os mesmos que aparecem no WhatsApp) ---------- */
export async function lerContatosDoCelular(): Promise<ClienteImportado[]> {
  if (!Capacitor.isNativePlatform()) throw new Error('so-no-celular');
  const { Contacts } = await import('@capacitor-community/contacts');
  const perm = await Contacts.requestPermissions();
  if (perm.contacts !== 'granted' && perm.contacts !== 'limited') throw new Error('sem-permissao');
  const r = await Contacts.getContacts({ projection: { name: true, phones: true } });
  const lista: ClienteImportado[] = [];
  r.contacts.forEach((c) => {
    const nome = c.name?.display || [c.name?.given, c.name?.family].filter(Boolean).join(' ');
    const tel = c.phones?.find((p) => p.isPrimary)?.number || c.phones?.[0]?.number || '';
    if (nome) lista.push({ nome: nome.trim(), telefone: tel.trim(), observacao: '', molde: '' });
  });
  return semRepetidas(lista).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

/* ---------- Arquivo de contatos .vcf (Google Contatos, ou contato compartilhado do WhatsApp) ---------- */
export function lerVcf(texto: string): ClienteImportado[] {
  const linhas = texto.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/);
  const lista: ClienteImportado[] = [];
  let atual: ClienteImportado | null = null;
  let n = '';
  const valor = (l: string) => l.slice(l.indexOf(':') + 1).trim();
  const decodQP = (l: string, v: string) =>
    /ENCODING=QUOTED-PRINTABLE/i.test(l)
      ? decodeURIComponent(v.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/gi, '%$1'))
      : v.replace(/\\,/g, ',').replace(/\\;/g, ';');
  for (const l of linhas) {
    const u = l.toUpperCase();
    if (u.startsWith('BEGIN:VCARD')) {
      atual = { nome: '', telefone: '', observacao: '', molde: '' };
      n = '';
    } else if (u.startsWith('END:VCARD') && atual) {
      if (!atual.nome && n) atual.nome = n;
      if (atual.nome) lista.push(atual);
      atual = null;
    } else if (atual) {
      if (u.startsWith('FN')) atual.nome = decodQP(l, valor(l));
      else if (u.startsWith('N:') || u.startsWith('N;')) {
        const p = decodQP(l, valor(l)).split(';');
        n = [p[1], p[2], p[0]].filter(Boolean).join(' ').trim();
      } else if ((u.startsWith('TEL') || u.includes('.TEL')) && !atual.telefone) atual.telefone = valor(l);
      else if (u.startsWith('NOTE')) atual.observacao = decodQP(l, valor(l));
    }
  }
  return semRepetidas(lista);
}

/* ---------- Planilha (Excel .xlsx ou .csv) ---------- */
function lerCsv(texto: string): string[][] {
  const primeira = texto.split(/\r?\n/)[0] ?? '';
  const sep = (primeira.match(/;/g)?.length ?? 0) >= (primeira.match(/,/g)?.length ?? 0) ? ';' : ',';
  const linhas: string[][] = [];
  let campo = '';
  let linha: string[] = [];
  let aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const ch = texto[i];
    if (aspas) {
      if (ch === '"' && texto[i + 1] === '"') {
        campo += '"';
        i++;
      } else if (ch === '"') aspas = false;
      else campo += ch;
    } else if (ch === '"') aspas = true;
    else if (ch === sep) {
      linha.push(campo);
      campo = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && texto[i + 1] === '\n') i++;
      linha.push(campo);
      linhas.push(linha);
      linha = [];
      campo = '';
    } else campo += ch;
  }
  if (campo || linha.length) {
    linha.push(campo);
    linhas.push(linha);
  }
  return linhas;
}

const sem = (t: string) =>
  String(t ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

/** Descobre as colunas pelo cabeçalho (Nome, Telefone/Celular/WhatsApp, Observação, Molde). */
function linhasParaClientes(linhas: string[][]): ClienteImportado[] {
  const limpas = linhas.map((l) => l.map((c) => String(c ?? '').trim())).filter((l) => l.some((c) => c));
  if (!limpas.length) return [];
  let iCab = limpas.findIndex((l) => l.some((c) => /^(nome|name|cliente|nome completo|contato)/.test(sem(c))));
  let col = { nome: 0, tel: 1, obs: -1, molde: -1 };
  if (iCab >= 0) {
    const cab = limpas[iCab].map(sem);
    const achar = (re: RegExp) => cab.findIndex((c) => re.test(c));
    col = {
      nome: Math.max(0, achar(/^(nome|name|cliente|contato)/)),
      tel: achar(/(tel|fone|cel|whats|phone|numero|zap)/),
      obs: achar(/(obs|nota|note|anota)/),
      molde: achar(/(molde|formato)/),
    };
  } else iCab = -1;
  return semRepetidas(
    limpas.slice(iCab + 1).map((l) => ({
      nome: l[col.nome] ?? '',
      telefone: col.tel >= 0 ? l[col.tel] ?? '' : '',
      observacao: col.obs >= 0 ? l[col.obs] ?? '' : '',
      molde: col.molde >= 0 ? l[col.molde] ?? '' : '',
    })),
  );
}

export async function lerPlanilha(arquivo: File): Promise<ClienteImportado[]> {
  const nome = arquivo.name.toLowerCase();
  if (nome.endsWith('.csv') || nome.endsWith('.txt')) return linhasParaClientes(lerCsv(await arquivo.text()));
  if (nome.endsWith('.vcf')) return lerVcf(await arquivo.text());
  const { readSheet } = await import('read-excel-file/browser');
  const dados = await readSheet(arquivo);
  return linhasParaClientes(dados.map((l) => l.map((c) => (c === null || c === undefined ? '' : String(c)))));
}
