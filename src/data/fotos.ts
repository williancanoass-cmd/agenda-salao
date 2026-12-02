// Fotos de notas/comprovantes: no celular ficam como arquivo dentro do app (não pesam no banco de dados);
// no navegador (teste no PC) ficam junto dos dados.
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { lerImagemReduzida } from './arquivo';

const nativo = Capacitor.isNativePlatform();
const PASTA = 'comprovantes';

/** Tira foto com a câmera ou escolhe da galeria. Devolve um data URL (ou null se cancelar). */
export async function capturarFoto(origem: 'camera' | 'galeria'): Promise<string | null> {
  if (nativo) {
    const { Camera, CameraResultType, CameraSource } = await import('@capacitor/camera');
    try {
      const f = await Camera.getPhoto({
        quality: 70,
        width: 1400,
        correctOrientation: true,
        resultType: CameraResultType.DataUrl,
        source: origem === 'camera' ? CameraSource.Camera : CameraSource.Photos,
      });
      return f.dataUrl ?? null;
    } catch {
      return null; // cancelou
    }
  }
  // No navegador: escolhe um arquivo de imagem
  return new Promise((ok) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    if (origem === 'camera') inp.setAttribute('capture', 'environment');
    inp.onchange = () => {
      const f = inp.files?.[0];
      if (!f) return ok(null);
      lerImagemReduzida(f, 1400).then(ok, () => ok(null));
    };
    inp.click();
  });
}

/** Guarda a foto e devolve uma referência para salvar no registro. */
export async function guardarFoto(dataUrl: string): Promise<string> {
  if (!nativo) return dataUrl;
  const nome = `${PASTA}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.jpg`;
  await Filesystem.writeFile({ path: nome, data: dataUrl.split(',')[1], directory: Directory.Data, recursive: true });
  return 'arq:' + nome;
}

/** Lê a foto para mostrar na tela. */
export async function abrirFoto(ref: string): Promise<string | null> {
  if (!ref.startsWith('arq:')) return ref;
  try {
    const r = await Filesystem.readFile({ path: ref.slice(4), directory: Directory.Data });
    return `data:image/jpeg;base64,${r.data}`;
  } catch {
    return null;
  }
}

export async function apagarFoto(ref?: string) {
  if (!ref || !ref.startsWith('arq:')) return;
  await Filesystem.deleteFile({ path: ref.slice(4), directory: Directory.Data }).catch(() => undefined);
}
