import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import Avatar from "@/components/Avatar";
import { AvisoOffline, StatusOffline } from "@/components/Offline";
import { agoraOrlando, somarDias } from "@/lib/format";
import { paginasOffline } from "@/lib/offline";
import { getAvatares, getDecisoesResumo, getDias, getDiasDoPlano, TRIP_INICIO } from "@/lib/queries";
import { ChatIcon, SparkleIcon } from "@/components/icons";
import NavPill from "@/components/NavPill";
import SyncButton from "@/components/SyncButton";
import { logoutAction } from "./actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { user } = session;
  const [avatarDe, decisoes, dias, diasDoPlano] = await Promise.all([
    getAvatares(),
    getDecisoesResumo(session.userId),
    getDias(),
    getDiasDoPlano(),
  ]);
  // o que o service worker salva no aparelho pra abrir sem conexão (public/sw.js)
  const offline = paginasOffline(
    dias,
    diasDoPlano.filter((d) => d.itens > 0).map((d) => d.id),
    agoraOrlando().data,
  );

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col pb-[18px] pt-6">
      <header className="flex items-center justify-between px-[22px]">
        <Link href="/" className="flex items-center gap-2 text-ink">
          <SparkleIcon width={20} height={20} className="text-gold" />
          <span className="font-display text-[17px] font-semibold tracking-[0.5px]">
            Orlando 2027
          </span>
        </Link>
        <div className="flex items-center gap-2.5">
          <Link
            href="/perguntar"
            className="flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/[0.08] px-3 py-[7px] text-[12px] font-bold text-gold-light"
          >
            <ChatIcon width={15} height={15} />
            <span>Pergunte</span>
          </Link>
          <Avatar a={avatarDe(user.name, user.nucleo)} size={34} />
        </div>
      </header>

      <AvisoOffline paginas={offline} />

      <main className="flex-grow px-[22px]">{children}</main>

      <NavPill decisoes={decisoes} />

      <footer className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-[22px] text-[11px] font-bold text-ink-faint">
        <span>
          {user.name} · núcleo {user.nucleo}
        </span>
        <span aria-hidden>·</span>
        <Link href="/turma" className="underline underline-offset-2 hover:text-ink-muted">
          turma
        </Link>
        <span aria-hidden>·</span>
        <form action={logoutAction}>
          <button type="submit" className="underline underline-offset-2 hover:text-ink-muted">
            sair
          </button>
        </form>
        {user.papel === "admin" && (
          <>
            <span aria-hidden>·</span>
            <Link href="/pendencias" className="underline underline-offset-2 hover:text-ink-muted">
              pendências
            </Link>
            <span aria-hidden>·</span>
            {/* prévia do modo viagem: a home como vai estar num dia de parque */}
            <Link href={`/?simular=${somarDias(TRIP_INICIO, 2)}T10:30`} className="underline underline-offset-2 hover:text-ink-muted">
              prévia
            </Link>
            <span aria-hidden>·</span>
            <SyncButton />
          </>
        )}
      </footer>
      <StatusOffline paginas={offline} />
    </div>
  );
}
