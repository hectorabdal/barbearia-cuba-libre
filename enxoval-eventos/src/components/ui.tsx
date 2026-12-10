import { Minus, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { hojeISO } from "../dados";

/** Contador com botões grandes de – e +, pensado para o polegar. */
export function Contador({
  valor,
  max,
  min = 0,
  onChange,
  rotulo,
}: {
  valor: number;
  max: number;
  min?: number;
  onChange: (n: number) => void;
  rotulo: string;
}) {
  const ajustar = (n: number) => onChange(Math.max(min, Math.min(max, n)));
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        aria-label={`Diminuir ${rotulo}`}
        onClick={() => ajustar(valor - 1)}
        disabled={valor <= min}
        className="grid size-12 place-items-center rounded-xl bg-slate-200 text-slate-800 active:scale-95 active:bg-slate-300 disabled:opacity-35"
      >
        <Minus className="size-5" strokeWidth={2.5} />
      </button>
      <input
        type="number"
        inputMode="numeric"
        pattern="[0-9]*"
        aria-label={rotulo}
        value={valor === 0 ? "" : valor}
        placeholder="0"
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          const n = parseInt(e.target.value, 10);
          ajustar(Number.isNaN(n) ? 0 : n);
        }}
        className="h-12 w-16 rounded-xl border-2 border-slate-200 bg-white text-center text-xl font-bold tabular-nums text-slate-900 outline-none focus:border-teal-600"
      />
      <button
        type="button"
        aria-label={`Aumentar ${rotulo}`}
        onClick={() => ajustar(valor + 1)}
        disabled={valor >= max}
        className="grid size-12 place-items-center rounded-xl bg-teal-600 text-white active:scale-95 active:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-400"
      >
        <Plus className="size-5" strokeWidth={2.5} />
      </button>
    </div>
  );
}

export function Cartao({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 ${className}`}>{children}</div>;
}

export function TituloSecao({ children, extra }: { children: ReactNode; extra?: ReactNode }) {
  return (
    <div className="mb-2 mt-6 flex items-end justify-between gap-2 px-1 first:mt-0">
      <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">{children}</h2>
      {extra}
    </div>
  );
}

export function CampoData({ valor, onChange, rotulo }: { valor: string; onChange: (v: string) => void; rotulo: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-slate-600">{rotulo}</span>
      <input
        type="date"
        value={valor}
        max={hojeISO()}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 w-full rounded-xl border-2 border-slate-200 bg-white px-3 text-lg font-semibold text-slate-900 outline-none focus:border-teal-600"
      />
    </label>
  );
}

export function CampoTexto({
  valor,
  onChange,
  rotulo,
  placeholder,
}: {
  valor: string;
  onChange: (v: string) => void;
  rotulo: string;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-slate-600">{rotulo}</span>
      <textarea
        value={valor}
        rows={2}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full resize-none rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-base text-slate-900 outline-none focus:border-teal-600"
      />
    </label>
  );
}

/** Botão de confirmação fixo acima da barra de navegação. */
export function BarraConfirmar({
  texto,
  onClick,
  desabilitado,
  cor = "teal",
}: {
  texto: string;
  onClick: () => void;
  desabilitado?: boolean;
  cor?: "teal" | "indigo";
}) {
  const cores =
    cor === "teal" ? "bg-teal-600 active:bg-teal-700" : "bg-indigo-600 active:bg-indigo-700";
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 px-4 md:bottom-6">
      <div className="mx-auto max-w-xl md:max-w-md">
        <button
          type="button"
          onClick={onClick}
          disabled={desabilitado}
          className={`pointer-events-auto h-14 w-full rounded-2xl text-lg font-bold text-white shadow-lg active:scale-[0.99] disabled:bg-slate-400 disabled:shadow-none ${cores}`}
        >
          {texto}
        </button>
      </div>
    </div>
  );
}

export function Vazio({ icone, titulo, texto }: { icone: ReactNode; titulo: string; texto?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 px-6 py-10 text-center">
      <div className="text-slate-400">{icone}</div>
      <p className="font-semibold text-slate-700">{titulo}</p>
      {texto && <p className="text-sm text-slate-500">{texto}</p>}
    </div>
  );
}

/** Etiqueta de "há quantos dias" — sem conceito de atraso, só informação. */
export function EtiquetaDias({ texto }: { texto: string }) {
  return (
    <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-sm font-bold text-amber-800">
      {texto}
    </span>
  );
}
