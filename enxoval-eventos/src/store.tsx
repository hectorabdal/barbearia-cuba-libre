import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { calcularSaldos, carregar, salvar, type Estado, type Saldo } from "./dados";

type Resultado = { ok: true } | { ok: false; erro: string };

type Contexto = {
  estado: Estado;
  saldos: Record<string, Saldo>;
  /** Aplica uma operação de dados.ts; devolve erro amigável em vez de quebrar a tela. */
  executar: (op: (e: Estado) => Estado) => Resultado;
  substituir: (novo: Estado) => void;
};

const Ctx = createContext<Contexto | null>(null);

export function ProvedorDados({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>(carregar);

  useEffect(() => {
    try {
      salvar(estado);
    } catch (e) {
      console.error(e);
      alert("Não foi possível salvar no navegador. Exporte um backup para não perder dados.");
    }
  }, [estado]);

  const executar = useCallback(
    (op: (e: Estado) => Estado): Resultado => {
      try {
        setEstado(op(estado));
        return { ok: true };
      } catch (e) {
        return { ok: false, erro: e instanceof Error ? e.message : String(e) };
      }
    },
    [estado],
  );

  const valor = useMemo(
    () => ({ estado, saldos: calcularSaldos(estado), executar, substituir: setEstado }),
    [estado, executar],
  );

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useDados() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useDados fora do ProvedorDados");
  return c;
}
