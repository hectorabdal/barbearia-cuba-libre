import { gerarBackup, hojeISO, type Estado } from "./dados";

/** Baixa o backup como arquivo .json */
export function baixarBackup(estado: Estado) {
  const blob = new Blob([gerarBackup(estado)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `enxoval-backup-${hojeISO()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
