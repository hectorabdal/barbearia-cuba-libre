// Sincronização com o Supabase.
// Todo o estado do app fica numa única linha da tabela enxoval_estado
// (uma por usuário). Cada gravação usa "controle de versão otimista":
// lê a versão atual, aplica a operação e só grava se ninguém tiver gravado
// no meio do caminho; se alguém gravou (o outro aparelho), relê e refaz.
// Assim um registro feito no celular nunca apaga um feito no computador.

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { lerBackup, type Estado } from "./dados";
import { SUPABASE_CHAVE_PUBLICA, SUPABASE_URL } from "./supabase-config";

export const nuvemConfigurada = Boolean(SUPABASE_URL && SUPABASE_CHAVE_PUBLICA);

export const supabase: SupabaseClient | null = nuvemConfigurada
  ? createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: "enxoval-eventos:sessao" },
    })
  : null;

const TABELA = "enxoval_estado";

export type Remoto = { estado: Estado; versao: number };

/** Erro de regra de negócio (ex.: saldo insuficiente) — não é problema de conexão. */
export class ErroRegra extends Error {}

function cliente() {
  if (!supabase) throw new Error("Supabase não configurado.");
  return supabase;
}

function erroConexao(e: { message?: string } | null | undefined): Error {
  console.error(e);
  return new Error("Não foi possível falar com a nuvem. Verifique a internet e tente de novo.");
}

export async function buscarVersao(uid: string): Promise<number | null> {
  const { data, error } = await cliente().from(TABELA).select("versao").eq("user_id", uid).maybeSingle();
  if (error) throw erroConexao(error);
  return data ? Number(data.versao) : null;
}

export async function buscarRemoto(uid: string): Promise<Remoto | null> {
  const { data, error } = await cliente().from(TABELA).select("dados, versao").eq("user_id", uid).maybeSingle();
  if (error) throw erroConexao(error);
  if (!data) return null;
  return { estado: lerBackup(JSON.stringify(data.dados)), versao: Number(data.versao) };
}

export async function criarRemoto(uid: string, estado: Estado): Promise<Remoto> {
  const { error } = await cliente().from(TABELA).insert({ user_id: uid, dados: estado, versao: 1 });
  if (error) {
    // outro aparelho criou ao mesmo tempo: usa o que já está lá
    if (error.code === "23505") {
      const r = await buscarRemoto(uid);
      if (r) return r;
    }
    throw erroConexao(error);
  }
  return { estado, versao: 1 };
}

/**
 * Aplica uma operação sobre o estado MAIS RECENTE da nuvem e grava.
 * Lança ErroRegra se a operação for recusada pelas regras do app.
 */
export async function aplicarRemoto(uid: string, op: (e: Estado) => Estado): Promise<Remoto> {
  for (let tentativa = 0; tentativa < 6; tentativa++) {
    const atual = await buscarRemoto(uid);
    if (!atual) throw new Error("Dados da nuvem não encontrados. Saia e entre novamente.");
    let novo: Estado;
    try {
      novo = op(atual.estado);
    } catch (e) {
      throw new ErroRegra(e instanceof Error ? e.message : String(e));
    }
    const versao = atual.versao + 1;
    const { data, error } = await cliente()
      .from(TABELA)
      .update({ dados: novo, versao, atualizado_em: new Date().toISOString() })
      .eq("user_id", uid)
      .eq("versao", atual.versao)
      .select("versao");
    if (error) throw erroConexao(error);
    if (data && data.length === 1) return { estado: novo, versao };
    // alguém gravou entre a leitura e a escrita: tenta de novo com os dados novos
  }
  throw new Error("Muitas gravações ao mesmo tempo. Tente de novo.");
}

/** Avisa quando a linha do usuário muda (gravação feita em outro aparelho). */
export function ouvirMudancas(uid: string, aoMudar: (versao: number) => void): () => void {
  const sb = cliente();
  const canal = sb
    .channel(`enxoval-${uid}`)
    .on("postgres_changes", { event: "*", schema: "public", table: TABELA, filter: `user_id=eq.${uid}` }, (p) => {
      const v = Number((p.new as { versao?: number } | null)?.versao ?? 0);
      aoMudar(v);
    })
    .subscribe();
  return () => {
    sb.removeChannel(canal);
  };
}

export function traduzirErroLogin(msg: string): string {
  if (/invalid login credentials/i.test(msg)) return "E-mail ou senha incorretos.";
  if (/email not confirmed/i.test(msg)) return "E-mail ainda não confirmado. Confirme pelo link recebido ou marque “Auto Confirm” ao criar o usuário.";
  if (/fetch|network/i.test(msg)) return "Sem conexão com a internet.";
  return msg;
}
