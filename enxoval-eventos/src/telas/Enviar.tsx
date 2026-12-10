import { useState } from "react";
import type { Avisar, Navegar } from "../App";
import { BarraConfirmar, CampoData, CampoTexto, Cartao, Contador, TituloSecao } from "../components/ui";
import { formatarData, hojeISO, registrarEnvio } from "../dados";
import { useDados } from "../store";
import { agruparItens } from "./Painel";

export default function Enviar({ navegar, avisar }: { navegar: Navegar; avisar: Avisar }) {
  const { estado, saldos, executar, ocupado } = useDados();
  const [data, setData] = useState(hojeISO);
  const [obs, setObs] = useState("");
  const [qtd, setQtd] = useState<Record<string, number>>({});

  const itens = estado.itens.filter((i) => i.ativo);
  const total = Object.values(qtd).reduce((s, n) => s + n, 0);

  const confirmar = async () => {
    const resumo = itens
      .filter((i) => qtd[i.id] > 0)
      .map((i) => `• ${qtd[i.id]} × ${i.nome}`)
      .join("\n");
    if (!confirm(`Registrar envio em ${formatarData(data)}?\n\n${resumo}`)) return;
    const r = await executar((e) => registrarEnvio(e, data, obs, qtd));
    if (!r.ok) return avisar(r.erro, "erro");
    avisar(`Envio registrado: ${total} peça${total === 1 ? "" : "s"} na lavanderia.`);
    navegar("painel");
  };

  return (
    <div className="flex flex-col gap-4 md:grid md:grid-cols-[1fr_20rem] md:items-start md:gap-6">
      <div className="order-2 md:sticky md:top-20">
        <Cartao className="space-y-3">
          <CampoData rotulo="Data em que deixei na governança" valor={data} onChange={setData} />
          {data !== hojeISO() && (
            <p className="text-sm font-semibold text-amber-700">Atenção: registrando com data diferente de hoje.</p>
          )}
          <CampoTexto rotulo="Observação (opcional)" valor={obs} onChange={setObs} placeholder="Ex.: evento do salão nobre" />
        </Cartao>
      </div>

      <div className="order-1">
        {agruparItens(itens).map(([grupo, lista]) => (
          <section key={grupo} className="mt-4 first:mt-0">
            <TituloSecao>{grupo}</TituloSecao>
            <div className="grid gap-2 lg:grid-cols-2">
              {lista.map((item) => {
                const disp = saldos[item.id].disponivel;
                const n = qtd[item.id] ?? 0;
                return (
                  <Cartao key={item.id} className={`!p-3 ${n > 0 ? "ring-2 ring-teal-500" : ""}`}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold leading-tight text-slate-900">{item.nome}</p>
                        <p className={`text-sm ${disp ? "text-slate-500" : "text-red-600"}`}>
                          {disp} disponível{disp === 1 ? "" : "is"}
                        </p>
                      </div>
                      <Contador
                        rotulo={item.nome}
                        valor={n}
                        max={disp}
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
        texto={ocupado ? "Salvando…" : total ? `Registrar envio · ${total} peça${total === 1 ? "" : "s"}` : "Selecione as peças"}
        onClick={confirmar}
        desabilitado={!total || !data || ocupado}
      />
    </div>
  );
}
