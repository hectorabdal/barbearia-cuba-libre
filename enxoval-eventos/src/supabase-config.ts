// ============================================================================
// CONFIGURAÇÃO DO SUPABASE (sincronização entre celular e computador)
// ----------------------------------------------------------------------------
// Cole aqui os dados do seu projeto (Supabase → Project Settings → API):
//   - Project URL          → SUPABASE_URL
//   - Publishable/anon key → SUPABASE_CHAVE_PUBLICA
// Essa chave é pública por natureza (a segurança vem das regras do banco),
// então pode ficar neste arquivo sem problema.
// Se deixar vazio, o app funciona só no modo local (sem sincronizar).
// ============================================================================

const URL_DO_PROJETO = "https://isxeadgysfcsnuglvkwg.supabase.co";
const CHAVE_PUBLICA = ""; // ex.: "sb_publishable_..." ou "eyJhbGciOi..."

// (alternativa para quem prefere variáveis de ambiente: VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)
export const SUPABASE_URL = URL_DO_PROJETO || import.meta.env.VITE_SUPABASE_URL || "";
export const SUPABASE_CHAVE_PUBLICA = CHAVE_PUBLICA || import.meta.env.VITE_SUPABASE_ANON_KEY || "";
