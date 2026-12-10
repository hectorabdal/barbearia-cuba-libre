import { Cloud, CloudAlert, CloudCheck, CloudOff, Loader2 } from "lucide-react";
import { formatarDataHora } from "../dados";
import { useDados } from "../store";

/** Mostra se os dados estão sincronizados com a nuvem. */
export function IndicadorSync({ detalhado = false, claro = false }: { detalhado?: boolean; claro?: boolean }) {
  const { nuvem } = useDados();
  if (!nuvem.ativa || nuvem.fase !== "pronto") return null;

  const info = {
    ok: { Icone: CloudCheck, texto: "Sincronizado", cor: claro ? "text-teal-100" : "text-emerald-700" },
    salvando: { Icone: Loader2, texto: "Sincronizando…", cor: claro ? "text-teal-100" : "text-slate-600" },
    offline: { Icone: CloudOff, texto: "Sem internet: mostrando os últimos dados salvos", cor: claro ? "text-amber-200" : "text-amber-700" },
    erro: {
      Icone: CloudAlert,
      texto: "Sem acesso à nuvem: mostrando os últimos dados salvos",
      cor: claro ? "text-amber-200" : "text-amber-700",
    },
  }[nuvem.sync];
  const Icone = info.Icone ?? Cloud;

  if (!detalhado) {
    return (
      <span title={info.texto} aria-label={info.texto} className={`flex items-center gap-1.5 text-xs font-semibold ${info.cor}`}>
        <Icone className={`size-5 ${nuvem.sync === "salvando" ? "animate-spin" : ""}`} />
        <span className="hidden sm:inline md:hidden xl:inline">{nuvem.sync === "ok" ? "Sincronizado" : nuvem.sync === "salvando" ? "Sincronizando" : "Offline"}</span>
      </span>
    );
  }
  return (
    <div className={`flex items-start gap-2 text-sm font-semibold ${info.cor}`}>
      <Icone className={`mt-0.5 size-5 shrink-0 ${nuvem.sync === "salvando" ? "animate-spin" : ""}`} />
      <div>
        <p>{info.texto}</p>
        {nuvem.sincronizadoEm && (
          <p className="text-xs font-normal text-slate-500">Última sincronização: {formatarDataHora(nuvem.sincronizadoEm.toISOString())}</p>
        )}
        {nuvem.sync === "erro" && (
          <p className="mt-1 text-xs font-normal text-slate-600">
            Se a internet estiver normal, o projeto do Supabase pode ter sido pausado por 7 dias sem uso. Entre no painel
            do Supabase e clique em “Restore project”. Nenhum dado é perdido.
          </p>
        )}
      </div>
    </div>
  );
}
