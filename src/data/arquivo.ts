import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

/** Gera um arquivo e abre o "Compartilhar" do celular (no PC, baixa o arquivo). */
export async function compartilharArquivo(nome: string, texto: string, tipo: string, titulo: string) {
  if (Capacitor.isNativePlatform()) {
    const r = await Filesystem.writeFile({ path: nome, data: texto, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: titulo, files: [r.uri] });
  } else {
    // iPhone/Android pelo navegador: abre o "Compartilhar" (Salvar em Arquivos, WhatsApp, e-mail...)
    const arq = typeof File !== 'undefined' ? new File([texto], nome, { type: tipo }) : null;
    if (arq && navigator.canShare?.({ files: [arq] })) {
      try {
        await navigator.share({ title: titulo, files: [arq] });
        return;
      } catch (e) {
        if ((e as Error)?.name === 'AbortError') return; // cancelou
      }
    }
    const url = URL.createObjectURL(new Blob([texto], { type: tipo }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
}

/** Lê uma imagem e reduz para no máximo `max` px (para não pesar no celular). Devolve um data URL. */
export function lerImagemReduzida(arquivo: File, max = 400): Promise<string> {
  return new Promise((ok, erro) => {
    const leitor = new FileReader();
    leitor.onerror = () => erro(new Error('leitura'));
    leitor.onload = () => {
      const img = new Image();
      img.onerror = () => erro(new Error('imagem'));
      img.onload = () => {
        const esc = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * esc);
        c.height = Math.round(img.height * esc);
        const ctx = c.getContext('2d');
        if (!ctx) return erro(new Error('canvas'));
        ctx.drawImage(img, 0, 0, c.width, c.height);
        // PNG mantém o fundo transparente do logo; foto vira JPEG (mais leve)
        ok(/png|webp|svg/i.test(arquivo.type) ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(leitor.result);
    };
    leitor.readAsDataURL(arquivo);
  });
}

/** Lê um arquivo de backup do app. Dá uma mensagem clara se não for um backup válido. */
export async function lerBackup(arquivo: File): Promise<{ ok: true; dados: Record<string, unknown> } | { ok: false; erro: string }> {
  let texto = '';
  try {
    texto = await arquivo.text();
  } catch {
    return { ok: false, erro: `Não consegui abrir o arquivo "${arquivo.name}".` };
  }
  texto = texto.replace(/^﻿/, '').trim();
  let dados: unknown;
  try {
    dados = JSON.parse(texto);
  } catch {
    const kb = Math.round(arquivo.size / 1024);
    return {
      ok: false,
      erro: `O arquivo "${arquivo.name}" (${kb} KB) não é um backup do app. Escolha o arquivo que começa com "agenda-salao-backup".`,
    };
  }
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return { ok: false, erro: 'Esse arquivo não tem os dados do app.' };
  const d = dados as Record<string, unknown>;
  const pareceBackup = ['clientes', 'agendamentos', 'servicos', 'profissionais', 'salao'].some((k) => k in d);
  if (!pareceBackup) return { ok: false, erro: `O arquivo "${arquivo.name}" é de outro programa, não do Agenda do Salão.` };
  // completa o que faltar (backups de versões antigas)
  for (const k of ['clientes', 'agendamentos', 'servicos', 'profissionais', 'materiais', 'compras', 'despesas', 'despesasFixas', 'investimentos', 'listaCompras', 'movimentos'])
    if (!Array.isArray(d[k])) d[k] = [];
  return { ok: true, dados: d };
}
