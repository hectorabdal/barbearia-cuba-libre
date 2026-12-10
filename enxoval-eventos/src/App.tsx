import { ArrowDownToLine, ArrowUpFromLine, History, LayoutDashboard, Package } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import Acervo from "./telas/Acervo";
import Historico from "./telas/Historico";
import Painel from "./telas/Painel";
import Receber from "./telas/Receber";
import Enviar from "./telas/Enviar";
import { Carregando, EscolhaInicial, Login } from "./telas/Conta";
import { IndicadorSync } from "./components/IndicadorSync";
import { useDados } from "./store";

export type Aba = "painel" | "enviar" | "receber" | "historico" | "acervo";
export type Navegar = (aba: Aba) => void;
export type Avisar = (texto: string, tipo?: "ok" | "erro") => void;

const ABAS: { id: Aba; rotulo: string; Icone: typeof Package; titulo: string }[] = [
  { id: "painel", rotulo: "Painel", Icone: LayoutDashboard, titulo: "Enxoval de Eventos" },
  { id: "enviar", rotulo: "Enviar", Icone: ArrowUpFromLine, titulo: "Deixar na Governança" },
  { id: "receber", rotulo: "Receber", Icone: ArrowDownToLine, titulo: "Buscar na Governança" },
  { id: "historico", rotulo: "Histórico", Icone: History, titulo: "Histórico" },
  { id: "acervo", rotulo: "Acervo", Icone: Package, titulo: "Acervo e Backup" },
];

function abaDaUrl(): Aba {
  const h = location.hash.replace("#", "") as Aba;
  return ABAS.some((a) => a.id === h) ? h : "painel";
}

export default function App() {
  const [aba, setAba] = useState<Aba>(abaDaUrl);
  const [aviso, setAviso] = useState<{ texto: string; tipo: "ok" | "erro"; id: number } | null>(null);

  // o botão "voltar" do celular navega entre as abas
  useEffect(() => {
    const ouvir = () => setAba(abaDaUrl());
    window.addEventListener("hashchange", ouvir);
    return () => window.removeEventListener("hashchange", ouvir);
  }, []);

  const navegar: Navegar = useCallback((nova) => {
    if (nova !== abaDaUrl()) location.hash = nova;
    setAba(nova);
    window.scrollTo({ top: 0 });
  }, []);

  const avisar: Avisar = useCallback((texto, tipo = "ok") => {
    setAviso({ texto, tipo, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), aviso.tipo === "erro" ? 4500 : 2500);
    return () => clearTimeout(t);
  }, [aviso]);

  const { nuvem } = useDados();
  const liberado = nuvem.fase === "local" || nuvem.fase === "pronto";
  const atual = ABAS.find((a) => a.id === aba)!;

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 bg-teal-700 pt-[env(safe-area-inset-top)] text-white shadow">
        <div className="mx-auto flex h-14 max-w-xl items-center gap-6 px-4 md:max-w-6xl md:gap-3 lg:gap-6">
          <h1 className="text-lg font-bold md:hidden">{liberado ? atual.titulo : "Enxoval de Eventos"}</h1>
          <h1 className="hidden shrink-0 text-lg font-bold md:block">Enxoval de Eventos</h1>
          {/* no computador a navegação fica no topo */}
          <nav className={`hidden h-full items-stretch gap-1 ${liberado ? "md:flex" : ""}`}>
            {ABAS.map(({ id, rotulo, Icone }) => (
              <button
                key={id}
                type="button"
                onClick={() => navegar(id)}
                aria-current={id === aba ? "page" : undefined}
                className={`flex items-center gap-2 border-b-4 px-2 text-sm font-semibold lg:px-3 ${
                  id === aba ? "border-white text-white" : "border-transparent text-teal-100 hover:text-white"
                }`}
              >
                <Icone className="size-5" />
                {rotulo}
              </button>
            ))}
          </nav>
          <div className="ml-auto">
            <IndicadorSync claro />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 pb-44 pt-4 md:max-w-6xl md:px-6 md:pb-32 md:pt-6">
        {nuvem.fase === "carregando" && <Carregando />}
        {nuvem.fase === "login" && <Login />}
        {nuvem.fase === "escolha" && <EscolhaInicial />}
        {liberado && aba === "painel" && <Painel navegar={navegar} />}
        {liberado && aba === "enviar" && <Enviar navegar={navegar} avisar={avisar} />}
        {liberado && aba === "receber" && <Receber navegar={navegar} avisar={avisar} />}
        {liberado && aba === "historico" && <Historico avisar={avisar} />}
        {liberado && aba === "acervo" && <Acervo avisar={avisar} />}
      </main>

      {aviso && (
        <div
          key={aviso.id}
          role="status"
          onClick={() => setAviso(null)}
          className={`fixed inset-x-4 top-[calc(4rem+env(safe-area-inset-top))] z-40 mx-auto max-w-xl rounded-2xl px-4 py-3 md:right-6 md:left-auto md:w-96 text-base font-semibold text-white shadow-xl ${
            aviso.tipo === "ok" ? "bg-emerald-600" : "bg-red-600"
          }`}
        >
          {aviso.texto}
        </div>
      )}

      <nav className={`pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white md:hidden ${liberado ? "" : "hidden"}`}>
        <div className="mx-auto grid h-[4.5rem] max-w-xl grid-cols-5">
          {ABAS.map(({ id, rotulo, Icone }) => {
            const ativa = id === aba;
            return (
              <button
                key={id}
                type="button"
                onClick={() => navegar(id)}
                aria-current={ativa ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-1 text-xs font-semibold active:bg-slate-100 ${
                  ativa ? "text-teal-700" : "text-slate-500"
                }`}
              >
                <span className={`grid h-8 w-14 place-items-center rounded-full ${ativa ? "bg-teal-100" : ""}`}>
                  <Icone className="size-6" strokeWidth={ativa ? 2.5 : 2} />
                </span>
                {rotulo}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
