import { createClient } from '@supabase/supabase-js'
import { SB_KEY, SB_URL } from '../config'

export const configurado = !SB_URL.includes('SEU-PROJETO') && !SB_KEY.includes('COLE_AQUI')

export const supabase = createClient(
  configurado ? SB_URL : 'https://exemplo.supabase.co',
  configurado ? SB_KEY : 'chave-ausente',
  // PKCE: o link de redefinir senha volta com ?code= na URL e não conflita com as rotas do site (#/...).
  { auth: { flowType: 'pkce' } },
)
