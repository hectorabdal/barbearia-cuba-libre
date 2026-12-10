import { ArrowDownToLine, ArrowUpFromLine, CircleCheck, ShieldAlert } from "lucide-react";
import type { Navegar } from "../App";
import { Cartao, EtiquetaDias, TituloSecao, Vazio } from "../components/ui";
import { diasDesde, formatarData, pendente, remessasAbertas, textoEnviadoHa, type Item } from "../dados";
import { useDados } from "../store";

export function agruparItens(itens: Item[]) {
  const grupos = new Map<string, Item[]>();
  for (const i of itens) {
    if (!grupos.has(i.grupo)) grupos.set(i.grupo, []);
    grupos.get(i.grupo)!.push(i);
  }
  return [...grupos.entries()];
}

export default function Painel({ navegar }: { navegar: Navegar }) {
  const { estado, saldos, nuvem } = useDados();
  const itens = estado.itens.filter((i) => i.ativo);
  const abertas = remessasAbertas(estado);
  const nomes = Object.fromEntries(estado.itens.map((i) => [i.id, i.nome]));
  const totalLav = itens.reduce((s, i) => s + saldos[i.id].lavanderia, 0);
  const totalAcervo = itens.reduce((s, i) => s + i.total, 0);

  const diasSemBackup = estado.ultimoBackup
    ? Math.floor((Date.now() - new Date(estado.ultimoBackup).getTime()) / 86_400_000)
    : null;
  // com a nuvem o backup em arquivo é só garantia extra, então o lembrete é mais espaçado
  const limite = nuvem.ativa ? 30 : 7;
  const lembrarBackup =
    estado.movimentos.length > 0 &&
    (diasSemBackup === null ? !nuvem.ativa || estado.movimentos.length >= 30 : diasSemBackup >= limite);

  return (
    <div className="md:grid md:grid-cols-[1fr_22rem] md:items-start md:gap-6">
      {/* coluna principal: ações + itens */}
      <div>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => navegar("enviar")}
            className="flex min-h-24 flex-col items-start justify-between rounded-2xl bg-teal-600 p-4 text-left text-white shadow active:scale-[0.98] active:bg-teal-700 md:hover:bg-teal-700"
          >
            <ArrowUpFromLine className="size-7" />
            <span className="text-base font-bold leading-tight">Deixar na Governança</span>
          </button>
          <button
            type="button"
            onClick={() => navegar("receber")}
            className="flex min-h-24 flex-col items-start justify-between rounded-2xl bg-indigo-600 p-4 text-left text-white shadow active:scale-[0.98] active:bg-indigo-700 md:hover:bg-indigo-700"
          >
            <ArrowDownToLine className="size-7" />
            <span className="text-base font-bold leading-tight">Buscar na Governança</span>
          </button>
        </div>

        {lembrarBackup && (
          <button
            type="button"
            onClick={() => navegar("acervo")}
            className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-amber-50 p-3 text-left text-sm text-amber-900 ring-1 ring-amber-200"
          >
            <ShieldAlert className="size-6 shrink-0" />
            <span>
              <strong>
                {diasSemBackup === null ? "Nenhum backup feito ainda." : `Último backup há ${diasSemBackup} dias.`}
              </strong>{" "}
              Toque para exportar e não perder seus registros.
            </span>
          </button>
        )}

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <Resumo rotulo="Acervo" valor={totalAcervo} cor="text-slate-900" />
          <Resumo rotulo="Disponível" valor={totalAcervo - totalLav} cor="text-emerald-700" />
          <Resumo rotulo="Na Lavanderia" valor={totalLav} cor="text-amber-700" />
        </div>

        {agruparItens(itens).map(([grupo, lista]) => (
          <section key={grupo} className="mt-4">
            <TituloSecao>{grupo}</TituloSecao>
            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3">
              {lista.map((item) => {
                const s = saldos[item.id];
                const pct = s.total ? (s.disponivel / s.total) * 100 : 0;
                return (
                  <Cartao key={item.id} className="!p-3">
                    <p className="font-bold text-slate-900">{item.nome}</p>
                    <div className="mt-2 grid grid-cols-3 gap-1 text-center">
                      <Numero rotulo="Total" valor={s.total} cor="text-slate-900" />
                      <Numero rotulo="Disponível" valor={s.disponivel} cor="text-emerald-700" />
                      <Numero rotulo="Lavanderia" valor={s.lavanderia} cor={s.lavanderia ? "text-amber-700" : "text-slate-300"} />
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-amber-200">
                      <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                    </div>
                  </Cartao>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* remessas em aberto (no computador fica na lateral) */}
      <aside className="md:sticky md:top-20">
        <TituloSecao extra={abertas.length ? <span className="text-sm font-semibold text-slate-500">{abertas.length}</span> : null}>
          Na Lavanderia — remessas em aberto
        </TituloSecao>
        {abertas.length === 0 ? (
          <Vazio icone={<CircleCheck className="size-10" />} titulo="Nada na lavanderia" texto="Todo o enxoval está disponível." />
        ) : (
          <div className="space-y-2">
            {abertas.map((r) => {
              const pend = r.itens.filter((l) => pendente(l) > 0);
              const qtd = pend.reduce((s, l) => s + pendente(l), 0);
              const parcial = r.itens.some((l) => l.recebido > 0);
              return (
                <Cartao key={r.id} className="!p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <EtiquetaDias texto={textoEnviadoHa(r.dataEnvio)} />
                    <span className="text-sm text-slate-500">{formatarData(r.dataEnvio, true)}</span>
                  </div>
                  <ul className="mt-2 divide-y divide-slate-100">
                    {pend.map((l) => (
                      <li key={l.itemId} className="flex justify-between gap-2 py-1.5 text-[15px]">
                        <span className="text-slate-700">{nomes[l.itemId]}</span>
                        <span className="shrink-0 font-bold tabular-nums text-slate-900">
                          {pendente(l)}
                          {l.recebido > 0 && <span className="font-normal text-slate-400"> de {l.enviado}</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-1 flex justify-between text-xs text-slate-500">
                    <span>{parcial ? "Retorno parcial" : "Aguardando retorno"}</span>
                    <span>
                      {qtd} peça{qtd === 1 ? "" : "s"}
                    </span>
                  </div>
                  {r.observacao && <p className="mt-1 text-sm italic text-slate-500">“{r.observacao}”</p>}
                </Cartao>
              );
            })}
          </div>
        )}
        {abertas.length > 0 && (
          <p className="mt-2 px-1 text-xs text-slate-500">
            Mais antiga: {diasDesde(abertas[0].dataEnvio)} dia(s) na lavanderia.
          </p>
        )}
      </aside>
    </div>
  );
}

function Resumo({ rotulo, valor, cor }: { rotulo: string; valor: number; cor: string }) {
  return (
    <div className="rounded-2xl bg-white px-2 py-3 ring-1 ring-slate-200">
      <p className={`text-2xl font-extrabold tabular-nums ${cor}`}>{valor}</p>
      <p className="text-xs font-semibold text-slate-500">{rotulo}</p>
    </div>
  );
}

function Numero({ rotulo, valor, cor }: { rotulo: string; valor: number; cor: string }) {
  return (
    <div>
      <p className={`text-2xl font-extrabold tabular-nums ${cor}`}>{valor}</p>
      <p className="text-[10px] font-semibold uppercase text-slate-500">{rotulo}</p>
    </div>
  );
}
