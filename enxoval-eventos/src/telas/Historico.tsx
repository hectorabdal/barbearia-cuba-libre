import { ArrowDownToLine, ArrowUpFromLine, History, PackagePlus, SlidersHorizontal, Undo2 } from "lucide-react";
import { useState } from "react";
import type { Avisar } from "../App";
import { Cartao, Vazio } from "../components/ui";
import { desfazerMovimento, formatarData, formatarDataHora, type Movimento, type TipoMovimento } from "../dados";
import { useDados } from "../store";

type Filtro = "todos" | "envio" | "recebimento" | "ajuste";

const INFO: Record<TipoMovimento, { rotulo: string; cor: string; Icone: typeof History }> = {
  envio: { rotulo: "Envio", cor: "bg-teal-100 text-teal-800", Icone: ArrowUpFromLine },
  recebimento: { rotulo: "Recebimento", cor: "bg-indigo-100 text-indigo-800", Icone: ArrowDownToLine },
  ajuste: { rotulo: "Ajuste de estoque", cor: "bg-slate-200 text-slate-800", Icone: SlidersHorizontal },
  cadastro: { rotulo: "Novo item", cor: "bg-slate-200 text-slate-800", Icone: PackagePlus },
};

const FILTROS: { id: Filtro; rotulo: string }[] = [
  { id: "todos", rotulo: "Todos" },
  { id: "envio", rotulo: "Envios" },
  { id: "recebimento", rotulo: "Recebimentos" },
  { id: "ajuste", rotulo: "Ajustes" },
];

export default function Historico({ avisar }: { avisar: Avisar }) {
  const { estado, executar } = useDados();
  const [tipo, setTipo] = useState<Filtro>("todos");
  const [itemId, setItemId] = useState("");
  const [limite, setLimite] = useState(50);

  const nomes = Object.fromEntries(estado.itens.map((i) => [i.id, i.nome]));
  const datasRemessa = Object.fromEntries(estado.remessas.map((r) => [r.id, r.dataEnvio]));

  const lista = [...estado.movimentos]
    .filter((m) => tipo === "todos" || m.tipo === tipo || (tipo === "ajuste" && m.tipo === "cadastro"))
    .filter((m) => !itemId || m.linhas.some((l) => l.itemId === itemId))
    .sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm));

  const desfazer = async (m: Movimento) => {
    if (!confirm(`Desfazer este ${INFO[m.tipo].rotulo.toLowerCase()} de ${formatarData(m.data)}? Os saldos voltam ao que eram antes.`)) return;
    const r = await executar((e) => desfazerMovimento(e, m.id));
    avisar(r.ok ? "Lançamento desfeito." : r.erro, r.ok ? "ok" : "erro");
  };

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto pb-2">
        {FILTROS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setTipo(f.id)}
            className={`h-10 shrink-0 rounded-full px-4 text-sm font-bold ${
              tipo === f.id ? "bg-teal-700 text-white" : "bg-white text-slate-700 ring-1 ring-slate-300"
            }`}
          >
            {f.rotulo}
          </button>
        ))}
      </div>
      <select
        value={itemId}
        onChange={(e) => setItemId(e.target.value)}
        className="mt-1 h-12 w-full rounded-xl border-2 border-slate-200 bg-white px-3 text-base font-semibold text-slate-800 md:max-w-sm"
      >
        <option value="">Todos os itens</option>
        {estado.itens.map((i) => (
          <option key={i.id} value={i.id}>
            {i.nome}
            {i.ativo ? "" : " (oculto)"}
          </option>
        ))}
      </select>

      <p className="mb-2 mt-4 px-1 text-sm text-slate-500">
        {lista.length} lançamento{lista.length === 1 ? "" : "s"}
      </p>

      {lista.length === 0 ? (
        <Vazio icone={<History className="size-10" />} titulo="Nenhuma movimentação encontrada" />
      ) : (
        <div className="grid gap-2 md:grid-cols-2">
          {lista.slice(0, limite).map((m) => {
            const { rotulo, cor, Icone } = INFO[m.tipo];
            const linhas = itemId ? m.linhas.filter((l) => l.itemId === itemId) : m.linhas;
            const total = linhas.reduce((s, l) => s + l.quantidade, 0);
            return (
              <Cartao key={m.id} className="!p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${cor}`}>
                      <Icone className="size-3.5" /> {rotulo}
                    </span>
                    <p className="mt-1 font-bold text-slate-900">{formatarData(m.data, true)}</p>
                  </div>
                  {m.tipo !== "cadastro" && (
                    <button
                      type="button"
                      onClick={() => desfazer(m)}
                      className="flex h-10 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-slate-500 active:bg-slate-100 md:hover:bg-slate-100"
                    >
                      <Undo2 className="size-4" /> Desfazer
                    </button>
                  )}
                </div>
                <ul className="mt-2 divide-y divide-slate-100 text-[15px]">
                  {linhas.map((l, idx) => (
                    <li key={idx} className="flex justify-between gap-2 py-1.5">
                      <span className="text-slate-700">
                        {nomes[l.itemId] ?? "Item removido"}
                        {m.tipo === "recebimento" && l.remessaId && datasRemessa[l.remessaId] && (
                          <span className="block text-xs text-slate-400">
                            da remessa de {formatarData(datasRemessa[l.remessaId])}
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 font-bold tabular-nums text-slate-900">
                        {m.tipo === "ajuste" || m.tipo === "cadastro"
                          ? `${l.totalAnterior} → ${l.totalNovo}`
                          : l.quantidade}
                      </span>
                    </li>
                  ))}
                </ul>
                {(m.tipo === "envio" || m.tipo === "recebimento") && linhas.length > 1 && (
                  <p className="text-right text-xs text-slate-500">Total: {total} peças</p>
                )}
                {m.observacao && <p className="mt-1 text-sm italic text-slate-500">“{m.observacao}”</p>}
                <p className="mt-1 text-[11px] text-slate-400">Registrado em {formatarDataHora(m.criadoEm)}</p>
              </Cartao>
            );
          })}
        </div>
      )}
      {lista.length > limite && (
        <button
          type="button"
          onClick={() => setLimite((l) => l + 50)}
          className="mt-3 h-12 w-full rounded-2xl bg-white font-bold text-teal-700 ring-1 ring-slate-300"
        >
          Mostrar mais
        </button>
      )}
    </div>
  );
}
