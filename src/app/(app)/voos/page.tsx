import { CardExpansivel } from "@/components/Detalhe";
import { getSession } from "@/lib/auth";
import { getVoosPorGrupo, GRUPO_DO_NUCLEO, GRUPO_VOO_LABEL } from "@/lib/queries";
import { DetalheVoo, ResumoVoo, tituloVoo } from "./CardVoo";

export const metadata = { title: "Voos · Orlando 2027" };

const GRUPO_COR: Record<string, string> = {
  familia: "#f6c453",
  gabi: "#ff8a7a",
  vm: "#5fd0c5",
};

export default async function VoosPage() {
  const [todos, session] = await Promise.all([getVoosPorGrupo(), getSession()]);
  // o voo de quem está logado vem primeiro
  const meuGrupo = session ? GRUPO_DO_NUCLEO[session.user.nucleo] : undefined;
  const grupos = [...todos].sort((a, b) => Number(b.grupo === meuGrupo) - Number(a.grupo === meuGrupo));

  return (
    <div className="flex flex-col gap-[22px] pt-[26px]">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-[30px] font-semibold leading-[1.1]">Voos</h1>
        <span className="text-[13px] font-semibold text-ink-muted">
          {grupos.length > 0
            ? "localizador na mão é embarque sem stress"
            : "os voos aparecem aqui após o sync da planilha"}
        </span>
      </div>

      {grupos.map(({ grupo, voos }) => (
        <section key={grupo} className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span
              className="h-[3px] w-4 rounded-sm"
              style={{ background: GRUPO_COR[grupo] ?? "#b7a9e8" }}
            />
            <span
              className={`text-[11px] font-extrabold uppercase tracking-[2.5px] ${
                grupo === meuGrupo ? "text-gold-light" : "text-ink-faint"
              }`}
            >
              {grupo === meuGrupo ? `Seus voos · ${GRUPO_VOO_LABEL[grupo] ?? grupo}` : (GRUPO_VOO_LABEL[grupo] ?? grupo)}
            </span>
          </div>

          {voos.map((v) => (
            <CardExpansivel
              key={v.id}
              titulo={tituloVoo(v)}
              rotulo={GRUPO_VOO_LABEL[grupo] ?? grupo}
              className="flex flex-col gap-3 rounded-card border border-stroke bg-surface p-4"
              detalhe={<DetalheVoo v={v} />}
            >
              <ResumoVoo v={v} />
            </CardExpansivel>
          ))}
        </section>
      ))}
    </div>
  );
}
