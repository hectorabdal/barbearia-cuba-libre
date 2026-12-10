import { CircleCheck } from "lucide-react";
import { useState } from "react";
import type { Avisar, Navegar } from "../App";
import { BarraConfirmar, CampoData, CampoTexto, Cartao, Contador, TituloSecao, Vazio } from "../components/ui";
import { formatarData, hojeISO, pendente, registrarRecebimento, remessasAbertas, textoEnviadoHa } from "../dados";
import { useDados } from "../store";
import { agruparItens } from "./Painel";

export default function Receber({ navegar, avisar }: { navegar: Navegar; avisar: Avisar }) {
  const { estado, saldos, executar, ocupado } = useDados();
  const [data, setData] = useState(hojeISO);
  const [obs, setObs] = useState("");
  const [qtd, setQtd] = useState<Record<string, number>>({});

  const itens = estado.itens.filter((i) => saldos[i.id]?.lavanderia > 0);
  const abertas = remessasAbertas(estado);
  const total = Object.values(qtd).reduce((s, n) => s + n, 0);

  // data de envio mais antiga ainda pendente de cada item
  const maisAntiga: Record<string, string> = {};
  for (const r of abertas) {
    for (const l of r.itens) if (pendente(l) > 0 && !maisAntiga[l.itemId]) maisAntiga[l.itemId] = r.dataEnvio;
  }

  if (!itens.length) {
    return (
      <Vazio
        icone={<CircleCheck className="size-10" />}
        titulo="Nenhuma peça na lavanderia"
        texto="Quando você registrar um envio, as peças aparecem aqui para dar entrada no retorno."
      />
    );
  }

  const tudo = Object.fromEntries(itens.map((i) => [i.id, saldos[i.id].lavanderia]));
  const estaTudo = itens.every((i) => qtd[i.id] === saldos[i.id].lavanderia);

  const confirmar = async () => {
    const resumo = itens
      .filter((i) => qtd[i.id] > 0)
      .map((i) => `• ${qtd[i.id]} × ${i.nome}`)
      .join("\n");
    if (!confirm(`Registrar recebimento em ${formatarData(data)}?\n\n${resumo}`)) return;
    const r = await executar((e) => registrarRecebimento(e, data, obs, qtd));
    if (!r.ok) return avisar(r.erro, "erro");
    avisar(`Recebimento registrado: ${total} peça${total === 1 ? "" : "s"} de volta ao estoque.`);
    navegar("painel");
  };

  return (
    <div className="flex flex-col gap-4 md:grid md:grid-cols-[1fr_20rem] md:items-start md:gap-6">
      <div className="order-2 md:sticky md:top-20">
        <Cartao className="space-y-3">
          <CampoData rotulo="Data em que busquei na governança" valor={data} onChange={setData} />
          {data !== hojeISO() && (
            <p className="text-sm font-semibold text-amber-700">Atenção: registrando com data diferente de hoje.</p>
          )}
          <CampoTexto rotulo="Observação (opcional)" valor={obs} onChange={setObs} placeholder="Ex.: faltou 1 toalha bege" />
          <p className="text-xs leading-snug text-slate-500">
            Informe só o que voltou. As peças são baixadas das remessas mais antigas primeiro; o que faltar continua
            “Na Lavanderia” com a data original de envio.
          </p>
        </Cartao>
      </div>

      <div className="order-1">
        <button
          type="button"
          onClick={() => setQtd(estaTudo ? {} : tudo)}
          className="mb-1 h-12 w-full rounded-2xl bg-white text-base font-bold text-indigo-700 ring-2 ring-indigo-200 active:bg-indigo-50 md:hover:bg-indigo-50"
        >
          {estaTudo ? "Limpar quantidades" : "Voltou tudo (preencher máximo)"}
        </button>

        {agruparItens(itens).map(([grupo, lista]) => (
          <section key={grupo} className="mt-4 first:mt-0">
            <TituloSecao>{grupo}</TituloSecao>
            <div className="grid gap-2 lg:grid-cols-2">
              {lista.map((item) => {
                const lav = saldos[item.id].lavanderia;
                const n = qtd[item.id] ?? 0;
                return (
                  <Cartao key={item.id} className={`!p-3 ${n > 0 ? "ring-2 ring-indigo-500" : ""}`}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold leading-tight text-slate-900">{item.nome}</p>
                        <p className="text-sm text-slate-500">{lav} na lavanderia</p>
                        <p className="text-xs text-amber-700">{textoEnviadoHa(maisAntiga[item.id])} (mais antiga)</p>
                        {n < lav && (
                          <button
                            type="button"
                            onClick={() => setQtd((q) => ({ ...q, [item.id]: lav }))}
                            className="mt-1 text-sm font-bold text-indigo-700 underline underline-offset-2"
                          >
                            Todas ({lav})
                          </button>
                        )}
                      </div>
                      <Contador
                        rotulo={item.nome}
                        valor={n}
                        max={lav}
                        onChange={(v) => setQtd((q) => ({ ...q, [item.id]: v }))}
                      />
                    </div>
                  </Cartao>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <BarraConfirmar
        cor="indigo"
        texto={ocupado ? "Salvando…" : total ? `Registrar recebimento · ${total} peça${total === 1 ? "" : "s"}` : "Informe o que voltou"}
        onClick={confirmar}
        desabilitado={!total || !data || ocupado}
      />
    </div>
  );
}
