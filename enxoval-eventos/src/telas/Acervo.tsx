import { Download, Eye, EyeOff, LogOut, Pencil, Plus, RefreshCw, RotateCcw, Share2, Upload } from "lucide-react";
import { IndicadorSync } from "../components/IndicadorSync";
import { useRef, useState } from "react";
import type { Avisar } from "../App";
import { Cartao, Contador, TituloSecao } from "../components/ui";
import {
  GRUPOS_PADRAO,
  ajustarTotal,
  alternarAtivo,
  cadastrarItem,
  editarItem,
  estadoInicial,
  formatarDataHora,
  gerarBackup,
  hojeISO,
  lerBackup,
  type Item,
} from "../dados";
import { baixarBackup } from "../baixar";
import { useDados } from "../store";

const campo =
  "h-12 w-full rounded-xl border-2 border-slate-200 bg-white px-3 text-base text-slate-900 outline-none focus:border-teal-600";
const botaoPrim = "h-12 rounded-xl bg-teal-600 px-4 font-bold text-white active:bg-teal-700 md:hover:bg-teal-700 disabled:bg-slate-300";
const botaoSec = "h-12 rounded-xl bg-slate-100 px-4 font-semibold text-slate-700 active:bg-slate-200 md:hover:bg-slate-200";

export default function Acervo({ avisar }: { avisar: Avisar }) {
  const { estado } = useDados();
  const [mostrarOcultos, setMostrarOcultos] = useState(false);
  const ocultos = estado.itens.filter((i) => !i.ativo).length;
  const itens = estado.itens.filter((i) => i.ativo || mostrarOcultos);
  const grupos = [...new Set([...GRUPOS_PADRAO, ...estado.itens.map((i) => i.grupo)])];

  return (
    <div className="md:grid md:grid-cols-[1fr_22rem] md:items-start md:gap-6">
      <div>
        <TituloSecao
          extra={
            ocultos > 0 && (
              <button type="button" onClick={() => setMostrarOcultos((v) => !v)} className="text-sm font-semibold text-teal-700">
                {mostrarOcultos ? "Esconder ocultos" : `Ver ocultos (${ocultos})`}
              </button>
            )
          }
        >
          Quantidade total do acervo
        </TituloSecao>
        <div className="grid gap-2 lg:grid-cols-2">
          {itens.map((item) => (
            <LinhaItem key={item.id} item={item} grupos={grupos} avisar={avisar} />
          ))}
        </div>

        <TituloSecao>Cadastrar novo tipo de peça</TituloSecao>
        <NovoItem grupos={grupos} avisar={avisar} />
      </div>

      <aside className="md:sticky md:top-20">
        <TituloSecao>Sincronização</TituloSecao>
        <Sincronizacao />
        <TituloSecao>Backup dos dados</TituloSecao>
        <Backup avisar={avisar} />
      </aside>
    </div>
  );
}

function LinhaItem({ item, grupos, avisar }: { item: Item; grupos: string[]; avisar: Avisar }) {
  const { saldos, executar } = useDados();
  const s = saldos[item.id];
  const [modo, setModo] = useState<"ver" | "total" | "nome">("ver");
  const [novoTotal, setNovoTotal] = useState(item.total);
  const [motivo, setMotivo] = useState("");
  const [nome, setNome] = useState(item.nome);
  const [grupo, setGrupo] = useState(item.grupo);

  const abrir = (m: typeof modo) => {
    setNovoTotal(item.total);
    setMotivo("");
    setNome(item.nome);
    setGrupo(item.grupo);
    setModo(m);
  };

  const salvarTotal = async () => {
    const r = await executar((e) => ajustarTotal(e, item.id, novoTotal, motivo));
    if (!r.ok) return avisar(r.erro, "erro");
    avisar(`${item.nome}: total ajustado para ${novoTotal}.`);
    setModo("ver");
  };

  const salvarNome = async () => {
    const r = await executar((e) => editarItem(e, item.id, nome, grupo));
    if (!r.ok) return avisar(r.erro, "erro");
    avisar("Item atualizado.");
    setModo("ver");
  };

  const ocultar = async () => {
    if (item.ativo && !confirm(`Ocultar “${item.nome}”? Ele some das telas, mas o histórico é mantido.`)) return;
    const r = await executar((e) => alternarAtivo(e, item.id));
    avisar(r.ok ? (item.ativo ? "Item ocultado." : "Item reativado.") : r.erro, r.ok ? "ok" : "erro");
  };

  const diff = novoTotal - item.total;

  return (
    <Cartao className={`!p-3 ${item.ativo ? "" : "opacity-60"}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold leading-tight text-slate-900">{item.nome}</p>
          <p className="text-xs text-slate-500">
            {item.grupo} · {s.disponivel} disp. · {s.lavanderia} na lav.
          </p>
        </div>
        <p className="text-3xl font-extrabold tabular-nums text-slate-900">{item.total}</p>
      </div>

      {modo === "ver" && (
        <div className="mt-2 flex gap-2">
          {item.ativo && (
            <button type="button" onClick={() => abrir("total")} className={`${botaoPrim} flex-1`}>
              Ajustar total
            </button>
          )}
          <button type="button" onClick={() => abrir("nome")} aria-label="Editar nome" className={botaoSec}>
            <Pencil className="size-5" />
          </button>
          <button type="button" onClick={ocultar} aria-label={item.ativo ? "Ocultar" : "Reativar"} className={botaoSec}>
            {item.ativo ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        </div>
      )}

      {modo === "total" && (
        <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-600">Novo total</span>
            <Contador rotulo="Novo total" valor={novoTotal} min={s.lavanderia} max={9999} onChange={setNovoTotal} />
          </div>
          {diff !== 0 && (
            <p className={`text-sm font-bold ${diff > 0 ? "text-emerald-700" : "text-red-700"}`}>
              {diff > 0 ? `+${diff} peça(s) entrando no acervo` : `${diff} peça(s) baixadas do acervo`}
            </p>
          )}
          {s.lavanderia > 0 && (
            <p className="text-xs text-slate-500">Mínimo {s.lavanderia}, pois há peças na lavanderia.</p>
          )}
          <input
            className={campo}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Motivo (ex.: peças novas, baixa por dano)"
          />
          <div className="flex gap-2">
            <button type="button" onClick={() => setModo("ver")} className={`${botaoSec} flex-1`}>
              Cancelar
            </button>
            <button type="button" onClick={salvarTotal} disabled={diff === 0} className={`${botaoPrim} flex-1`}>
              Salvar
            </button>
          </div>
        </div>
      )}

      {modo === "nome" && (
        <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
          <input className={campo} value={nome} onChange={(e) => setNome(e.target.value)} aria-label="Nome" />
          <SeletorGrupo valor={grupo} onChange={setGrupo} grupos={grupos} />
          <div className="flex gap-2">
            <button type="button" onClick={() => setModo("ver")} className={`${botaoSec} flex-1`}>
              Cancelar
            </button>
            <button type="button" onClick={salvarNome} className={`${botaoPrim} flex-1`}>
              Salvar
            </button>
          </div>
        </div>
      )}
    </Cartao>
  );
}

function SeletorGrupo({ valor, onChange, grupos }: { valor: string; onChange: (v: string) => void; grupos: string[] }) {
  return (
    <>
      <input
        className={campo}
        list="lista-grupos"
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Grupo (ex.: Lycras, Capas, Toalhas)"
        aria-label="Grupo"
      />
      <datalist id="lista-grupos">
        {grupos.map((g) => (
          <option key={g} value={g} />
        ))}
      </datalist>
    </>
  );
}

function NovoItem({ grupos, avisar }: { grupos: string[]; avisar: Avisar }) {
  const { executar } = useDados();
  const [nome, setNome] = useState("");
  const [grupo, setGrupo] = useState("");
  const [total, setTotal] = useState(0);

  const salvar = async () => {
    const r = await executar((e) => cadastrarItem(e, nome, grupo, total));
    if (!r.ok) return avisar(r.erro, "erro");
    avisar(`“${nome.trim()}” cadastrado.`);
    setNome("");
    setGrupo("");
    setTotal(0);
  };

  return (
    <Cartao className="space-y-2">
      <input className={campo} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome (ex.: Toalha Retangular Branca)" />
      <SeletorGrupo valor={grupo} onChange={setGrupo} grupos={grupos} />
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-slate-600">Quantidade total</span>
        <Contador rotulo="Quantidade total" valor={total} max={9999} onChange={setTotal} />
      </div>
      <button type="button" onClick={salvar} disabled={!nome.trim()} className={`${botaoPrim} flex w-full items-center justify-center gap-2`}>
        <Plus className="size-5" /> Cadastrar item
      </button>
    </Cartao>
  );
}

function Sincronizacao() {
  const { nuvem } = useDados();
  if (!nuvem.ativa) {
    return (
      <Cartao>
        <p className="text-sm text-slate-600">
          <strong>Modo local:</strong> sem sincronização entre aparelhos. Para usar no celular e no computador ao mesmo
          tempo, configure o Supabase (veja o README do projeto).
        </p>
      </Cartao>
    );
  }
  const sair = async () => {
    if (!confirm("Sair da conta neste aparelho? Os dados continuam salvos na nuvem.")) return;
    await nuvem.sair();
  };
  return (
    <Cartao className="space-y-2">
      <IndicadorSync detalhado />
      <p className="text-sm text-slate-600">
        Conta: <strong>{nuvem.email}</strong>
      </p>
      <p className="text-xs text-slate-500">
        Use esta mesma conta no celular e no computador. O que for registrado em um aparece no outro em segundos.
      </p>
      <div className="flex gap-2">
        <button type="button" onClick={() => nuvem.recarregar()} className={`${botaoSec} flex flex-1 items-center justify-center gap-2`}>
          <RefreshCw className="size-4" /> Atualizar
        </button>
        <button type="button" onClick={sair} className={`${botaoSec} flex flex-1 items-center justify-center gap-2`}>
          <LogOut className="size-4" /> Sair
        </button>
      </div>
    </Cartao>
  );
}

function Backup({ avisar }: { avisar: Avisar }) {
  const { estado, substituir, executar, nuvem } = useDados();
  const arquivo = useRef<HTMLInputElement>(null);

  const nomeArquivo = () => `enxoval-backup-${hojeISO()}.json`;

  // só atualiza a data do último backup, sem mexer no resto (que pode ter mudado em outro aparelho)
  const marcarBackup = () => executar((e) => ({ ...e, ultimoBackup: new Date().toISOString() }));

  const exportar = () => {
    baixarBackup({ ...estado, ultimoBackup: new Date().toISOString() });
    marcarBackup();
    avisar("Backup exportado. Guarde o arquivo em local seguro.");
  };

  const podeCompartilhar = (() => {
    try {
      const f = new File(["{}"], "t.json", { type: "application/json" });
      return typeof navigator.canShare === "function" && navigator.canShare({ files: [f] });
    } catch {
      return false;
    }
  })();

  const compartilhar = async () => {
    const f = new File([gerarBackup({ ...estado, ultimoBackup: new Date().toISOString() })], nomeArquivo(), {
      type: "application/json",
    });
    try {
      await navigator.share({ files: [f], title: "Backup do enxoval" });
      marcarBackup();
      avisar("Backup compartilhado.");
    } catch (e) {
      if ((e as Error).name !== "AbortError") avisar("Não foi possível compartilhar. Use “Exportar”.", "erro");
    }
  };

  const importar = async (f: File) => {
    try {
      const novo = lerBackup(await f.text());
      const movs = novo.movimentos.length;
      const ultimo = [...novo.movimentos].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))[0];
      const msg =
        `Importar “${f.name}”?\n\n` +
        `• ${novo.itens.length} itens\n• ${movs} movimentações\n` +
        (ultimo ? `• Último lançamento: ${formatarDataHora(ultimo.criadoEm)}\n` : "") +
        (nuvem.ativa
          ? `\nOs dados atuais serão substituídos NOS DOIS APARELHOS.`
          : `\nOs dados atuais DESTE aparelho serão substituídos.`);
      if (!confirm(msg)) return;
      const r = await substituir(novo);
      avisar(r.ok ? "Backup importado com sucesso." : r.erro, r.ok ? "ok" : "erro");
    } catch (e) {
      avisar((e as Error).message, "erro");
    } finally {
      if (arquivo.current) arquivo.current.value = "";
    }
  };

  const restaurar = async () => {
    if (!confirm("Apagar TODOS os registros e voltar ao acervo inicial?")) return;
    if (!confirm("Tem certeza? Recomendo exportar um backup antes. Esta ação não pode ser desfeita.")) return;
    const r = await substituir(estadoInicial());
    avisar(r.ok ? "Dados reiniciados." : r.erro, r.ok ? "ok" : "erro");
  };

  return (
    <Cartao className="space-y-2">
      <p className="text-sm text-slate-600">
        {nuvem.ativa ? (
          <>Os dados já ficam guardados na nuvem. O backup em arquivo é uma garantia extra: exporte de vez em quando.</>
        ) : (
          <>
            Os dados ficam salvos <strong>somente neste navegador</strong>. Exporte com frequência e use o arquivo para
            passar os registros entre o celular e o computador.
          </>
        )}
      </p>
      <p className="text-sm font-semibold text-slate-700">
        Último backup: {estado.ultimoBackup ? formatarDataHora(estado.ultimoBackup) : "nunca"}
      </p>
      <button type="button" onClick={exportar} className={`${botaoPrim} flex w-full items-center justify-center gap-2`}>
        <Download className="size-5" /> Exportar Backup (JSON)
      </button>
      {podeCompartilhar && (
        <button type="button" onClick={compartilhar} className={`${botaoSec} flex w-full items-center justify-center gap-2`}>
          <Share2 className="size-5" /> Compartilhar backup (WhatsApp, e-mail…)
        </button>
      )}
      <button type="button" onClick={() => arquivo.current?.click()} className={`${botaoSec} flex w-full items-center justify-center gap-2`}>
        <Upload className="size-5" /> Importar Backup
      </button>
      <input
        ref={arquivo}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && importar(e.target.files[0])}
      />
      <button
        type="button"
        onClick={restaurar}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-red-600 active:bg-red-50"
      >
        <RotateCcw className="size-4" /> Reiniciar dados
      </button>
    </Cartao>
  );
}
