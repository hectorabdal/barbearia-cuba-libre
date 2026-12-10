import { CloudDownload, Loader2, LogIn, Smartphone } from "lucide-react";
import { useState } from "react";
import { Cartao } from "../components/ui";
import { formatarDataHora, type Estado } from "../dados";
import { baixarBackup } from "../baixar";
import { useDados } from "../store";

const campo =
  "h-12 w-full rounded-xl border-2 border-slate-200 bg-white px-3 text-base text-slate-900 outline-none focus:border-teal-600";

export function Carregando() {
  return (
    <div className="grid min-h-[60dvh] place-items-center text-slate-500">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="size-10 animate-spin" />
        <p className="font-semibold">Sincronizando…</p>
      </div>
    </div>
  );
}

export function Login() {
  const { nuvem } = useDados();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    const r = await nuvem.entrar(email, senha);
    setEnviando(false);
    if (!r.ok) setErro(r.erro);
  };

  return (
    <div className="mx-auto max-w-sm pt-6">
      <Cartao>
        <form onSubmit={enviar} className="space-y-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Entrar</h2>
            <p className="text-sm text-slate-500">
              Use a mesma conta no celular e no computador para os dados ficarem iguais nos dois. Você só precisa
              entrar uma vez em cada aparelho.
            </p>
          </div>
          <input
            className={campo}
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="E-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            className={campo}
            type="password"
            autoComplete="current-password"
            placeholder="Senha"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
          />
          {erro && <p className="text-sm font-semibold text-red-600">{erro}</p>}
          <button
            type="submit"
            disabled={enviando}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-teal-600 font-bold text-white active:bg-teal-700 disabled:bg-slate-400"
          >
            {enviando ? <Loader2 className="size-5 animate-spin" /> : <LogIn className="size-5" />}
            Entrar
          </button>
        </form>
      </Cartao>
    </div>
  );
}

function resumo(e: Estado) {
  const ultimo = [...e.movimentos].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))[0];
  return `${e.movimentos.length} movimentações${ultimo ? ` · último registro em ${formatarDataHora(ultimo.criadoEm)}` : ""}`;
}

/** Primeira sincronização de um aparelho que já tinha registros próprios. */
export function EscolhaInicial() {
  const { estado, nuvem, ocupado } = useDados();
  const [erro, setErro] = useState("");
  const remoto = nuvem.remotoPendente;
  if (!remoto) return null;

  const escolher = async (origem: "nuvem" | "aparelho") => {
    if (origem === "aparelho" && !confirm("Os dados da nuvem serão substituídos pelos deste aparelho. Continuar?")) return;
    const r = await nuvem.escolher(origem);
    if (!r.ok) setErro(r.erro);
  };

  return (
    <div className="mx-auto max-w-md space-y-3 pt-4">
      <h2 className="px-1 text-xl font-bold text-slate-900">Qual versão dos dados usar?</h2>
      <p className="px-1 text-sm text-slate-600">
        Este aparelho tem registros que são diferentes dos que estão na nuvem. Escolha qual deles vale a partir de agora.
        Os dois aparelhos vão passar a mostrar a mesma coisa.
      </p>
      <button
        type="button"
        disabled={ocupado}
        onClick={() => escolher("nuvem")}
        className="flex w-full items-start gap-3 rounded-2xl bg-teal-600 p-4 text-left text-white shadow active:bg-teal-700"
      >
        <CloudDownload className="mt-0.5 size-6 shrink-0" />
        <span>
          <span className="block font-bold">Usar os dados da nuvem (recomendado)</span>
          <span className="block text-sm text-teal-50">{resumo(remoto.estado)}</span>
        </span>
      </button>
      <button
        type="button"
        disabled={ocupado}
        onClick={() => escolher("aparelho")}
        className="flex w-full items-start gap-3 rounded-2xl bg-white p-4 text-left ring-1 ring-slate-300 active:bg-slate-50"
      >
        <Smartphone className="mt-0.5 size-6 shrink-0 text-slate-600" />
        <span>
          <span className="block font-bold text-slate-900">Usar os dados deste aparelho</span>
          <span className="block text-sm text-slate-500">{resumo(estado)}</span>
        </span>
      </button>
      {erro && <p className="px-1 text-sm font-semibold text-red-600">{erro}</p>}
      <button
        type="button"
        onClick={() => baixarBackup(estado)}
        className="h-11 w-full rounded-xl text-sm font-semibold text-teal-700 active:bg-teal-50"
      >
        Na dúvida, baixe antes um backup deste aparelho
      </button>
    </div>
  );
}
