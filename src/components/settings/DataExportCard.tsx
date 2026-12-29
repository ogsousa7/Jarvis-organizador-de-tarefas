import { Database, Download, FileJson, FileSpreadsheet } from "lucide-react";

export function DataExportCard() {
  return (
    <section
      aria-label="Backup e Exportação de Dados"
      className="px-4 sm:px-6 pb-6"
    >
      <div className="rounded-md bg-surface-container-low border border-outline-variant p-5 flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-sm bg-primary/10 border border-primary/30 flex items-center justify-center shrink-0 mt-0.5">
              <Database className="h-4 w-4 text-primary" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="font-title text-[15px] font-semibold text-on-surface">
                Backup e Exportação de Dados
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed max-w-2xl">
                Seus dados são sempre seus. Exporte um backup completo em JSON
                para guardar ou integrar ao ecossistema JARVIS, ou baixe os
                cartões em CSV para explorar no Excel e em notebooks Python com
                Pandas.
              </p>
            </div>
          </div>

          <span className="font-mono text-[11px] text-primary bg-primary/10 border border-primary/30 px-2.5 py-0.5 rounded-sm">
            UTF-8 • Tempo real
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* JSON Snapshot Option */}
          <article className="rounded-sm bg-surface-container-lowest border border-outline-variant p-4 flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileJson
                    className="h-4 w-4 text-primary shrink-0"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-semibold text-on-surface">
                    Snapshot completo (JSON)
                  </h3>
                </div>
                <span className="font-mono text-[11px] text-outline">
                  .json
                </span>
              </div>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Inclui categorias, objetivos, cartões, tags, checklists,
                análises da IA e todo o histórico de sessões Pomodoro com resumo
                de telemetria.
              </p>
            </div>

            <a
              href="/api/export?format=json"
              download
              className="inline-flex items-center justify-center gap-2 rounded-sm bg-primary-container text-on-primary-container px-4 py-2 text-xs font-medium hover:bg-primary hover:text-on-primary transition-colors duration-100 w-full sm:w-fit"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Exportar JSON</span>
            </a>
          </article>

          {/* CSV Spreadsheet Option */}
          <article className="rounded-sm bg-surface-container-lowest border border-outline-variant p-4 flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet
                    className="h-4 w-4 text-success shrink-0"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-semibold text-on-surface">
                    Planilha de cartões (CSV)
                  </h3>
                </div>
                <span className="font-mono text-[11px] text-outline">
                  .csv
                </span>
              </div>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Tabela compatível com Excel no Windows (UTF-8 com BOM) e pronta
                para análise em Pandas/Python, com proteção contra injeção de
                fórmulas.
              </p>
            </div>

            <a
              href="/api/export?format=csv"
              download
              className="inline-flex items-center justify-center gap-2 rounded-sm bg-surface-container-high text-on-surface border border-outline-variant px-4 py-2 text-xs font-medium hover:border-success/50 hover:text-success transition-colors duration-100 w-full sm:w-fit"
            >
              <Download className="h-3.5 w-3.5 text-success" aria-hidden="true" />
              <span>Exportar CSV</span>
            </a>
          </article>
        </div>
      </div>
    </section>
  );
}
