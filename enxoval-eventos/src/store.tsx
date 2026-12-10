import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { calcularSaldos, carregar, salvar, type Estado, type Saldo } from "./dados";
import {
  ErroRegra,
  aplicarRemoto,
  buscarRemoto,
  buscarVersao,
  criarRemoto,
  nuvemConfigurada,
  ouvirMudancas,
  supabase,
  traduzirErroLogin,
  type Remoto,
} from "./nuvem";

export type Resultado = { ok: true } | { ok: false; erro: string };

/** local: sem nuvem · carregando · login · escolha (conflito na 1ª sincronização) · pronto */
export type Fase = "local" | "carregando" | "login" | "escolha" | "pronto";
export type Sync = "ok" | "salvando" | "offline" | "erro";

type Contexto = {
  estado: Estado;
  saldos: Record<string, Saldo>;
  /** Aplica uma operação de dados.ts (no modo nuvem, sobre os dados mais recentes). */
  executar: (op: (e: Estado) => Estado) => Promise<Resultado>;
  substituir: (novo: Estado) => Promise<Resultado>;
  ocupado: boolean;
  nuvem: {
    ativa: boolean;
    fase: Fase;
    sync: Sync;
    email: string | null;
    sincronizadoEm: Date | null;
    remotoPendente: Remoto | null; // usado na tela de escolha
    entrar: (email: string, senha: string) => Promise<Resultado>;
    sair: () => Promise<void>;
    escolher: (origem: "nuvem" | "aparelho") => Promise<Resultado>;
    recarregar: () => Promise<void>;
  };
};

const Ctx = createContext<Contexto | null>(null);
const CHAVE_VINCULO = "enxoval-eventos:vinculado"; // uid cujo cache local já está sincronizado

const assinatura = (e: Estado) => JSON.stringify([e.itens, e.remessas, e.movimentos]);

export function ProvedorDados({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>(carregar);
  const [ocupado, setOcupado] = useState(false);
  const [fase, setFase] = useState<Fase>(nuvemConfigurada ? "carregando" : "local");
  const [sync, setSync] = useState<Sync>("ok");
  const [uid, setUid] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [sincronizadoEm, setSincronizadoEm] = useState<Date | null>(null);
  const [remotoPendente, setRemotoPendente] = useState<Remoto | null>(null);
  const versaoRef = useRef(0);
  const estadoRef = useRef(estado);
  estadoRef.current = estado;

  // cache local sempre atualizado (leitura offline e garantia extra)
  useEffect(() => {
    try {
      salvar(estado);
    } catch (e) {
      console.error(e);
      alert("Não foi possível salvar no navegador. Exporte um backup para não perder dados.");
    }
  }, [estado]);

  const receber = useCallback((r: Remoto) => {
    versaoRef.current = r.versao;
    setEstado(r.estado);
    setSincronizadoEm(new Date());
    setSync("ok");
  }, []);

  // ------------------------------------------------------------ sessão
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      const s = data.session;
      setUid(s?.user.id ?? null);
      setEmail(s?.user.email ?? null);
      if (!s) setFase("login");
    });
    const { data } = supabase.auth.onAuthStateChange((_ev, s) => {
      setUid(s?.user.id ?? null);
      setEmail(s?.user.email ?? null);
      if (!s) setFase("login");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // ------------------------------------------------------------ 1ª carga ao entrar
  useEffect(() => {
    if (!uid) return;
    let cancelado = false;
    const vinculado = localStorage.getItem(CHAVE_VINCULO) === uid;
    // aparelho já sincronizado antes: mostra o cache na hora (funciona offline)
    if (vinculado) {
      setFase("pronto");
      setSync("salvando");
    } else {
      setFase("carregando");
    }
    (async () => {
      try {
        const remoto = await buscarRemoto(uid);
        if (cancelado) return;
        const local = estadoRef.current;
        if (!remoto) {
          receber(await criarRemoto(uid, local));
          localStorage.setItem(CHAVE_VINCULO, uid);
          setFase("pronto");
          return;
        }
        const conflito = !vinculado && local.movimentos.length > 0 && assinatura(local) !== assinatura(remoto.estado);
        if (conflito) {
          setRemotoPendente(remoto);
          setFase("escolha");
          return;
        }
        receber(remoto);
        localStorage.setItem(CHAVE_VINCULO, uid);
        setFase("pronto");
      } catch (e) {
        console.error(e);
        if (cancelado) return;
        setSync(navigator.onLine ? "erro" : "offline");
        if (!vinculado) setFase("pronto"); // segue com o que tem no aparelho
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [uid, receber]);

  // ------------------------------------------------------------ manter atualizado
  const recarregar = useCallback(async () => {
    if (!uid) return;
    try {
      const v = await buscarVersao(uid);
      if (v !== null && v !== versaoRef.current) {
        const r = await buscarRemoto(uid);
        if (r) receber(r);
      } else {
        setSync("ok");
        setSincronizadoEm(new Date());
      }
    } catch {
      setSync(navigator.onLine ? "erro" : "offline");
    }
  }, [uid, receber]);

  useEffect(() => {
    if (!uid || fase !== "pronto") return;
    const parar = ouvirMudancas(uid, (v) => {
      if (v > versaoRef.current) recarregar();
    });
    const aoVoltar = () => document.visibilityState === "visible" && recarregar();
    const offline = () => setSync("offline");
    document.addEventListener("visibilitychange", aoVoltar);
    window.addEventListener("focus", aoVoltar);
    window.addEventListener("online", recarregar);
    window.addEventListener("offline", offline);
    return () => {
      parar();
      document.removeEventListener("visibilitychange", aoVoltar);
      window.removeEventListener("focus", aoVoltar);
      window.removeEventListener("online", recarregar);
      window.removeEventListener("offline", offline);
    };
  }, [uid, fase, recarregar]);

  // ------------------------------------------------------------ gravar
  const executar = useCallback(
    async (op: (e: Estado) => Estado): Promise<Resultado> => {
      if (!nuvemConfigurada) {
        try {
          setEstado(op(estadoRef.current));
          return { ok: true };
        } catch (e) {
          return { ok: false, erro: e instanceof Error ? e.message : String(e) };
        }
      }
      if (!uid) return { ok: false, erro: "Entre na sua conta para registrar." };
      if (!navigator.onLine) {
        setSync("offline");
        return { ok: false, erro: "Sem internet. Conecte-se para registrar (assim os dois aparelhos ficam iguais)." };
      }
      setOcupado(true);
      setSync("salvando");
      try {
        receber(await aplicarRemoto(uid, op));
        return { ok: true };
      } catch (e) {
        if (e instanceof ErroRegra) {
          setSync("ok");
          // os dados podem ter mudado no outro aparelho: atualiza a tela
          recarregar();
          return { ok: false, erro: e.message };
        }
        setSync(navigator.onLine ? "erro" : "offline");
        return { ok: false, erro: e instanceof Error ? e.message : String(e) };
      } finally {
        setOcupado(false);
      }
    },
    [uid, receber, recarregar],
  );

  const substituir = useCallback((novo: Estado) => executar(() => novo), [executar]);

  // ------------------------------------------------------------ conta
  const entrar = useCallback(async (mail: string, senha: string): Promise<Resultado> => {
    if (!supabase) return { ok: false, erro: "Nuvem não configurada." };
    const { error } = await supabase.auth.signInWithPassword({ email: mail.trim(), password: senha });
    return error ? { ok: false, erro: traduzirErroLogin(error.message) } : { ok: true };
  }, []);

  const sair = useCallback(async () => {
    localStorage.removeItem(CHAVE_VINCULO);
    await supabase?.auth.signOut();
  }, []);

  const escolher = useCallback(
    async (origem: "nuvem" | "aparelho"): Promise<Resultado> => {
      if (!uid || !remotoPendente) return { ok: false, erro: "Nada para escolher." };
      if (origem === "nuvem") {
        receber(remotoPendente);
      } else {
        const local = estadoRef.current;
        setOcupado(true);
        try {
          receber(await aplicarRemoto(uid, () => local));
        } catch (e) {
          return { ok: false, erro: e instanceof Error ? e.message : String(e) };
        } finally {
          setOcupado(false);
        }
      }
      localStorage.setItem(CHAVE_VINCULO, uid);
      setRemotoPendente(null);
      setFase("pronto");
      return { ok: true };
    },
    [uid, remotoPendente, receber],
  );

  const valor = useMemo<Contexto>(
    () => ({
      estado,
      saldos: calcularSaldos(estado),
      executar,
      substituir,
      ocupado,
      nuvem: {
        ativa: nuvemConfigurada,
        fase,
        sync,
        email,
        sincronizadoEm,
        remotoPendente,
        entrar,
        sair,
        escolher,
        recarregar,
      },
    }),
    [estado, executar, substituir, ocupado, fase, sync, email, sincronizadoEm, remotoPendente, entrar, sair, escolher, recarregar],
  );

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useDados() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useDados fora do ProvedorDados");
  return c;
}
