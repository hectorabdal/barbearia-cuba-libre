// Estrutura de dados, regras de negócio e persistência (localStorage).
// Tudo aqui é puro (sem React) para facilitar a manutenção.

export const VERSAO_DADOS = 1;
const CHAVE_STORAGE = "enxoval-eventos:dados";

export type Item = {
  id: string;
  nome: string;
  grupo: string; // "Lycras", "Capas", "Toalhas"... só para organizar a tela
  total: number; // quantidade total do acervo
  ativo: boolean; // itens ocultos não aparecem nas telas de operação
  criadoEm: string; // ISO
};

export type ItemRemessa = { itemId: string; enviado: number; recebido: number };

export type Remessa = {
  id: string;
  dataEnvio: string; // AAAA-MM-DD (data em que foi deixada na governança)
  observacao: string;
  itens: ItemRemessa[];
  criadoEm: string;
};

export type TipoMovimento = "envio" | "recebimento" | "ajuste" | "cadastro";

export type LinhaMovimento = {
  itemId: string;
  quantidade: number; // envio/recebimento: peças; ajuste: diferença (+/-)
  remessaId?: string; // recebimento: de qual remessa a peça foi baixada
  totalAnterior?: number; // ajuste/cadastro
  totalNovo?: number; // ajuste/cadastro
};

export type Movimento = {
  id: string;
  tipo: TipoMovimento;
  data: string; // AAAA-MM-DD
  criadoEm: string; // ISO (momento do registro)
  observacao: string;
  linhas: LinhaMovimento[];
  remessaId?: string; // envio: remessa criada
};

export type Estado = {
  versao: number;
  itens: Item[];
  remessas: Remessa[];
  movimentos: Movimento[];
  ultimoBackup?: string; // ISO
};

export type Saldo = { total: number; lavanderia: number; disponivel: number };

// ---------------------------------------------------------------- utilitários

export function novoId(): string {
  // crypto.randomUUID só existe em contexto seguro (https/localhost)
  if (typeof crypto !== "undefined" && "randomUUID" in crypto && window.isSecureContext) {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

const agoraISO = () => new Date().toISOString();

// ---------------------------------------------------------------- estado inicial

const ITENS_INICIAIS: [string, string, string, number][] = [
  ["lycra-redonda", "Lycra Redonda", "Lycras", 21],
  ["lycra-retangular", "Lycra Retangular", "Lycras", 10],
  ["lycra-palito", "Lycra Palito", "Lycras", 94],
  ["capa-redonda", "Capa Redonda", "Capas", 25],
  ["capa-retangular", "Capa Retangular", "Capas", 11],
  ["capa-palito", "Capa Palito", "Capas", 87],
  ["toalha-redonda-preta-antiga", "Toalha Redonda Preta Antiga", "Toalhas", 14],
  ["toalha-redonda-preta", "Toalha Redonda Preta", "Toalhas", 12],
  ["toalha-redonda-bege", "Toalha Redonda Bege", "Toalhas", 14],
];

export const GRUPOS_PADRAO = ["Lycras", "Capas", "Toalhas", "Outros"];

export function estadoInicial(): Estado {
  const agora = agoraISO();
  return {
    versao: VERSAO_DADOS,
    itens: ITENS_INICIAIS.map(([id, nome, grupo, total]) => ({
      id,
      nome,
      grupo,
      total,
      ativo: true,
      criadoEm: agora,
    })),
    remessas: [],
    movimentos: [],
  };
}

// ---------------------------------------------------------------- persistência

export function carregar(): Estado {
  try {
    const bruto = localStorage.getItem(CHAVE_STORAGE);
    if (bruto) return validarEstado(JSON.parse(bruto));
  } catch (e) {
    console.error("Falha ao ler dados salvos", e);
  }
  return estadoInicial();
}

export function salvar(estado: Estado) {
  localStorage.setItem(CHAVE_STORAGE, JSON.stringify(estado));
}

export function gerarBackup(estado: Estado): string {
  return JSON.stringify(
    { app: "enxoval-eventos", exportadoEm: agoraISO(), dados: estado },
    null,
    2,
  );
}

/** Aceita o arquivo de backup (com envelope) ou o estado puro. Lança erro se inválido. */
export function lerBackup(texto: string): Estado {
  let json: unknown;
  try {
    json = JSON.parse(texto);
  } catch {
    throw new Error("O arquivo não é um JSON válido.");
  }
  const obj = json as Record<string, unknown>;
  const dados = obj && typeof obj === "object" && "dados" in obj ? obj.dados : obj;
  return validarEstado(dados);
}

function validarEstado(d: unknown): Estado {
  const e = d as Estado;
  if (!e || typeof e !== "object" || !Array.isArray(e.itens) || !Array.isArray(e.remessas) || !Array.isArray(e.movimentos)) {
    throw new Error("Arquivo de backup não reconhecido.");
  }
  for (const i of e.itens) {
    if (typeof i.id !== "string" || typeof i.nome !== "string" || typeof i.total !== "number") {
      throw new Error("Backup com itens inválidos.");
    }
  }
  for (const r of e.remessas) {
    if (typeof r.id !== "string" || typeof r.dataEnvio !== "string" || !Array.isArray(r.itens)) {
      throw new Error("Backup com remessas inválidas.");
    }
  }
  return {
    versao: VERSAO_DADOS,
    itens: e.itens.map((i) => ({
      ...i,
      grupo: i.grupo || "Outros",
      ativo: i.ativo !== false,
      criadoEm: i.criadoEm || agoraISO(),
    })),
    remessas: e.remessas.map((r) => ({ ...r, observacao: r.observacao || "" })),
    movimentos: e.movimentos.map((m) => ({ ...m, observacao: m.observacao || "" })),
    ultimoBackup: e.ultimoBackup,
  };
}

// ---------------------------------------------------------------- cálculos

export const pendente = (l: ItemRemessa) => l.enviado - l.recebido;

export function remessaAberta(r: Remessa) {
  return r.itens.some((l) => pendente(l) > 0);
}

/** Remessas com peças ainda na lavanderia, da mais antiga para a mais nova. */
export function remessasAbertas(estado: Estado): Remessa[] {
  return estado.remessas
    .filter(remessaAberta)
    .sort((a, b) => a.dataEnvio.localeCompare(b.dataEnvio) || a.criadoEm.localeCompare(b.criadoEm));
}

export function calcularSaldos(estado: Estado): Record<string, Saldo> {
  const s: Record<string, Saldo> = {};
  for (const i of estado.itens) s[i.id] = { total: i.total, lavanderia: 0, disponivel: i.total };
  for (const r of estado.remessas) {
    for (const l of r.itens) {
      const saldo = s[l.itemId];
      if (!saldo) continue;
      saldo.lavanderia += pendente(l);
    }
  }
  for (const id in s) s[id].disponivel = s[id].total - s[id].lavanderia;
  return s;
}

// ---------------------------------------------------------------- operações
// Cada operação recebe o estado atual e devolve um NOVO estado, ou lança Error
// com uma mensagem em português para mostrar ao usuário.

type Quantidades = Record<string, number>;

function limpar(q: Quantidades): [string, number][] {
  return Object.entries(q).filter(([, n]) => Number.isFinite(n) && n > 0).map(([id, n]) => [id, Math.floor(n)]);
}

function nomeItem(estado: Estado, id: string) {
  return estado.itens.find((i) => i.id === id)?.nome ?? "Item removido";
}

export function registrarEnvio(estado: Estado, data: string, observacao: string, qtd: Quantidades): Estado {
  const linhas = limpar(qtd);
  if (!linhas.length) throw new Error("Informe ao menos uma peça para enviar.");
  if (!data) throw new Error("Informe a data do envio.");
  const saldos = calcularSaldos(estado);
  for (const [id, n] of linhas) {
    const disp = saldos[id]?.disponivel ?? 0;
    if (n > disp) throw new Error(`${nomeItem(estado, id)}: só há ${disp} disponível(is).`);
  }
  const remessa: Remessa = {
    id: novoId(),
    dataEnvio: data,
    observacao: observacao.trim(),
    itens: linhas.map(([itemId, n]) => ({ itemId, enviado: n, recebido: 0 })),
    criadoEm: agoraISO(),
  };
  const mov: Movimento = {
    id: novoId(),
    tipo: "envio",
    data,
    criadoEm: remessa.criadoEm,
    observacao: remessa.observacao,
    remessaId: remessa.id,
    linhas: linhas.map(([itemId, quantidade]) => ({ itemId, quantidade, remessaId: remessa.id })),
  };
  return { ...estado, remessas: [...estado.remessas, remessa], movimentos: [...estado.movimentos, mov] };
}

/**
 * Registra o que voltou da governança. As peças são baixadas das remessas
 * mais antigas primeiro; o que sobra continua "Na Lavanderia" com a data
 * original de envio.
 */
export function registrarRecebimento(estado: Estado, data: string, observacao: string, qtd: Quantidades): Estado {
  const pedidos = limpar(qtd);
  if (!pedidos.length) throw new Error("Informe ao menos uma peça recebida.");
  if (!data) throw new Error("Informe a data do recebimento.");
  const saldos = calcularSaldos(estado);
  for (const [id, n] of pedidos) {
    const lav = saldos[id]?.lavanderia ?? 0;
    if (n > lav) throw new Error(`${nomeItem(estado, id)}: só há ${lav} na lavanderia.`);
  }
  // cópia profunda das remessas para alterar
  const remessas = estado.remessas.map((r) => ({ ...r, itens: r.itens.map((l) => ({ ...l })) }));
  const ordem = [...remessas].sort(
    (a, b) => a.dataEnvio.localeCompare(b.dataEnvio) || a.criadoEm.localeCompare(b.criadoEm),
  );
  const linhas: LinhaMovimento[] = [];
  for (const [itemId, n] of pedidos) {
    let falta = n;
    for (const r of ordem) {
      if (falta <= 0) break;
      const l = r.itens.find((x) => x.itemId === itemId);
      if (!l || pendente(l) <= 0) continue;
      const baixa = Math.min(falta, pendente(l));
      l.recebido += baixa;
      falta -= baixa;
      linhas.push({ itemId, quantidade: baixa, remessaId: r.id });
    }
  }
  const mov: Movimento = {
    id: novoId(),
    tipo: "recebimento",
    data,
    criadoEm: agoraISO(),
    observacao: observacao.trim(),
    linhas,
  };
  return { ...estado, remessas, movimentos: [...estado.movimentos, mov] };
}

export function ajustarTotal(estado: Estado, itemId: string, novoTotal: number, motivo: string): Estado {
  const item = estado.itens.find((i) => i.id === itemId);
  if (!item) throw new Error("Item não encontrado.");
  if (!Number.isInteger(novoTotal) || novoTotal < 0) throw new Error("Quantidade inválida.");
  if (novoTotal === item.total) throw new Error("A quantidade não mudou.");
  const lav = calcularSaldos(estado)[itemId].lavanderia;
  if (novoTotal < lav) {
    throw new Error(`Há ${lav} peça(s) de ${item.nome} na lavanderia. O total não pode ficar abaixo disso.`);
  }
  const mov: Movimento = {
    id: novoId(),
    tipo: "ajuste",
    data: hojeISO(),
    criadoEm: agoraISO(),
    observacao: motivo.trim(),
    linhas: [{ itemId, quantidade: novoTotal - item.total, totalAnterior: item.total, totalNovo: novoTotal }],
  };
  return {
    ...estado,
    itens: estado.itens.map((i) => (i.id === itemId ? { ...i, total: novoTotal } : i)),
    movimentos: [...estado.movimentos, mov],
  };
}

export function cadastrarItem(estado: Estado, nome: string, grupo: string, total: number): Estado {
  const n = nome.trim();
  if (!n) throw new Error("Informe o nome do item.");
  if (estado.itens.some((i) => i.nome.toLowerCase() === n.toLowerCase())) {
    throw new Error("Já existe um item com esse nome.");
  }
  if (!Number.isInteger(total) || total < 0) throw new Error("Quantidade inválida.");
  const item: Item = { id: novoId(), nome: n, grupo: grupo.trim() || "Outros", total, ativo: true, criadoEm: agoraISO() };
  const mov: Movimento = {
    id: novoId(),
    tipo: "cadastro",
    data: hojeISO(),
    criadoEm: item.criadoEm,
    observacao: "Novo item cadastrado",
    linhas: [{ itemId: item.id, quantidade: total, totalAnterior: 0, totalNovo: total }],
  };
  return { ...estado, itens: [...estado.itens, item], movimentos: [...estado.movimentos, mov] };
}

export function editarItem(estado: Estado, itemId: string, nome: string, grupo: string): Estado {
  const n = nome.trim();
  if (!n) throw new Error("Informe o nome do item.");
  if (estado.itens.some((i) => i.id !== itemId && i.nome.toLowerCase() === n.toLowerCase())) {
    throw new Error("Já existe um item com esse nome.");
  }
  return {
    ...estado,
    itens: estado.itens.map((i) => (i.id === itemId ? { ...i, nome: n, grupo: grupo.trim() || "Outros" } : i)),
  };
}

export function alternarAtivo(estado: Estado, itemId: string): Estado {
  const item = estado.itens.find((i) => i.id === itemId);
  if (!item) throw new Error("Item não encontrado.");
  if (item.ativo && calcularSaldos(estado)[itemId].lavanderia > 0) {
    throw new Error("Não é possível ocultar um item que ainda tem peças na lavanderia.");
  }
  return { ...estado, itens: estado.itens.map((i) => (i.id === itemId ? { ...i, ativo: !i.ativo } : i)) };
}

/** Desfaz um lançamento feito por engano, devolvendo os saldos ao que eram. */
export function desfazerMovimento(estado: Estado, movId: string): Estado {
  const mov = estado.movimentos.find((m) => m.id === movId);
  if (!mov) throw new Error("Movimentação não encontrada.");
  const movimentos = estado.movimentos.filter((m) => m.id !== movId);

  if (mov.tipo === "envio") {
    const r = estado.remessas.find((x) => x.id === mov.remessaId);
    if (r && r.itens.some((l) => l.recebido > 0)) {
      throw new Error("Esta remessa já teve peças recebidas. Desfaça primeiro os recebimentos dela.");
    }
    return { ...estado, movimentos, remessas: estado.remessas.filter((x) => x.id !== mov.remessaId) };
  }

  if (mov.tipo === "recebimento") {
    const remessas = estado.remessas.map((r) => ({ ...r, itens: r.itens.map((l) => ({ ...l })) }));
    for (const linha of mov.linhas) {
      const r = remessas.find((x) => x.id === linha.remessaId);
      const l = r?.itens.find((x) => x.itemId === linha.itemId);
      if (!l) throw new Error("Não foi possível localizar a remessa original deste recebimento.");
      l.recebido = Math.max(0, l.recebido - linha.quantidade);
    }
    const novo = { ...estado, movimentos, remessas };
    const saldos = calcularSaldos(novo);
    for (const linha of mov.linhas) {
      if (saldos[linha.itemId] && saldos[linha.itemId].disponivel < 0) {
        throw new Error(`Desfazer deixaria ${nomeItem(estado, linha.itemId)} com saldo negativo.`);
      }
    }
    return novo;
  }

  if (mov.tipo === "ajuste") {
    const linha = mov.linhas[0];
    const item = estado.itens.find((i) => i.id === linha.itemId);
    if (!item) throw new Error("Item não encontrado.");
    const voltar = item.total - linha.quantidade;
    const lav = calcularSaldos(estado)[item.id].lavanderia;
    if (voltar < lav) throw new Error("Desfazer deixaria o total abaixo do que está na lavanderia.");
    return {
      ...estado,
      movimentos,
      itens: estado.itens.map((i) => (i.id === item.id ? { ...i, total: voltar } : i)),
    };
  }

  throw new Error("Cadastros não podem ser desfeitos. Use “Ocultar” na tela de Acervo.");
}

// ---------------------------------------------------------------- datas

const pad = (n: number) => String(n).padStart(2, "0");

export function hojeISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function paraData(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(a, m - 1, d);
}

export function diasDesde(iso: string): number {
  const hoje = paraData(hojeISO());
  return Math.round((hoje.getTime() - paraData(iso).getTime()) / 86_400_000);
}

export function textoEnviadoHa(iso: string): string {
  const d = diasDesde(iso);
  if (d <= 0) return "Enviado hoje";
  if (d === 1) return "Enviado ontem";
  return `Enviado há ${d} dias`;
}

export function formatarData(iso: string, comSemana = false): string {
  const d = paraData(iso);
  const base = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  if (!comSemana) return base;
  const semana = d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");
  return `${semana}, ${base}`;
}

export function formatarDataHora(isoCompleto: string): string {
  const d = new Date(isoCompleto);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
