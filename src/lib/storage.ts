import { supabase } from './supabase'
import { nomeSeguro } from './format'

export type Bucket = 'documentos' | 'recibos'

export async function enviarArquivo(bucket: Bucket, pasta: string, arquivo: File) {
  const path = `${pasta}/${Date.now()}_${nomeSeguro(arquivo.name)}`
  const { error } = await supabase.storage.from(bucket).upload(path, arquivo, {
    contentType: arquivo.type || undefined,
  })
  if (error) throw error
  return path
}

/** Abre o arquivo numa aba nova com um link temporário (60 s). */
export async function abrirArquivo(bucket: Bucket, path: string) {
  const aba = window.open('', '_blank')
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 60)
  if (error || !data) {
    aba?.close()
    alert('Não foi possível abrir o arquivo.')
    return
  }
  if (aba) aba.location.href = data.signedUrl
  else window.location.href = data.signedUrl
}

export async function apagarArquivo(bucket: Bucket, path: string) {
  await supabase.storage.from(bucket).remove([path])
}
