import type { Person } from "@prisma/client";
import type { AvatarInfo } from "@/lib/caricaturas";
import { aniversarioAno, parseISO } from "@/lib/format";
import Avatar from "./Avatar";
import { CakeIcon } from "./icons";

// Banner do aniversariante do dia (dia do roteiro e home do modo viagem).
// `lugar`: "no EPCOT", "em Orlando".
export default function BannerAniversario({
  pessoa,
  a,
  data,
  lugar,
}: {
  pessoa: Person;
  a: AvatarInfo;
  data: string;
  lugar: string;
}) {
  const ano = aniversarioAno(pessoa.aniversario!);
  const idade = ano ? parseISO(data).getUTCFullYear() - ano : null;
  return (
    <div className="flex items-center gap-3.5 rounded-card border border-gold/50 bg-[linear-gradient(135deg,rgba(246,196,83,0.2),rgba(246,196,83,0.06))] px-4 py-[15px]">
      <div className="relative shrink-0">
        <Avatar a={a} size={46} style={{ boxShadow: "0 0 0 2px #f6c453" }} />
        <span className="absolute -bottom-1 -right-1 flex h-[20px] w-[20px] items-center justify-center rounded-full bg-gold text-night-deep">
          <CakeIcon width={12} height={12} strokeWidth={2.2} />
        </span>
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="font-display text-[16px] font-semibold text-gold-light">
          Hoje é aniversário {pessoa.nome === "Joana" ? "da" : "de"} {pessoa.nome}
        </span>
        <span className="text-[12.5px] text-ink-soft">
          {idade ? `${idade} anos, comemorados ${lugar}.` : `comemorado ${lugar}.`}
        </span>
      </div>
    </div>
  );
}
