import { CalendarDays, CheckCircle2, Link2Off, MapPin, XCircle } from "lucide-react";
import { redirect } from "next/navigation";
import { WordOfTheDay } from "@/components/futgestor/word-of-the-day";
import { PublicGameConfirmationForm } from "@/components/futgestor/public-game-confirmation-form";
import { formatDate } from "@/lib/formatters";
import {
  getPublicGameInvite,
  getPublicGameInviteResponses,
  getPublicGameRoster,
  getPublicGameSpecialMode,
  getPublicBaviRoundScores,
} from "@/lib/queries/games";
import type { GuestPosition } from "@/types/games";

export const dynamic = "force-dynamic";

function routeBaviParticipantsOnly(mode: "normal" | "bavi") {
  if (mode === "bavi") redirect("/login?next=%2Fmeu-grupo");
}

const positionLabels: Record<GuestPosition, string> = {
  goalkeeper: "Goleiro",
  fixed: "Fixo",
  winger: "Ala / Ponta",
  pivot: "Pivô",
  full_back: "Lateral",
  center_back: "Zagueiro",
  defensive_mid: "Volante",
  midfielder: "Meio-campo",
  striker: "Atacante",
  other: "Outra",
};

export default async function PublicGameInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const [game, responses, roster, specialMode, roundScores] = await Promise.all([
    getPublicGameInvite(token),
    getPublicGameInviteResponses(token),
    getPublicGameRoster(token),
    getPublicGameSpecialMode(token),
    getPublicBaviRoundScores(token),
  ]);

  routeBaviParticipantsOnly(specialMode);

  if (!game) {
    return (
      <main className="grid min-h-screen place-items-center px-5 py-10">
        <section className="card glow-card w-full max-w-md p-7 text-center sm:p-9">
          <Link2Off className="mx-auto size-14 text-[var(--muted)]" />
          <h1 className="mt-5 text-2xl font-black">Este convite não está disponível.</h1>
          <p className="mt-3 text-sm text-[var(--muted)]">
            Peça ao responsável pelo jogo um novo link.
          </p>
        </section>
      </main>
    );
  }

  const confirmed = roster;
  const declined = responses.filter((item) => item.attendance_status === "declined");
  const teamOne = roster.filter((item) => item.team_number === 1);
  const teamTwo = roster.filter((item) => item.team_number === 2);
  const hasDraw = teamOne.length > 0 || teamTwo.length > 0;

  return (
    <main className="min-h-screen px-5 py-10">
      <WordOfTheDay />
      <div className="mx-auto grid w-full max-w-4xl gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,.9fr)]">
        <section className="card glow-card p-7 sm:p-9">
          <div className="text-center">
            <p className="text-[10px] font-bold uppercase tracking-[.22em] text-[var(--brand)]">
              {specialMode === 'bavi' ? 'EDIÇÃO ESPECIAL · BAVI' : 'Convite para o jogo'}
            </p>
            <h1 className="mt-3 text-3xl font-black tracking-tight">{game.title}</h1>
            <p className="mt-2 text-sm text-[var(--muted)]">{game.organization_name}</p>

            <div className="mt-5 space-y-2 rounded-2xl border border-[var(--border)] bg-white/[.025] p-4 text-left text-sm">
              <p className="flex items-center gap-2">
                <CalendarDays size={16} className="text-[var(--brand)]" />
                {formatDate(game.game_date)}
                {game.start_time ? ` · ${String(game.start_time).slice(0, 5)}` : ""}
              </p>
              {game.location ? (
                <p className="flex items-center gap-2">
                  <MapPin size={16} className="text-[var(--brand)]" />
                  {game.location}
                </p>
              ) : null}
              <p className="text-xs text-[var(--muted)]">
                {confirmed.length} confirmado(s) · {declined.length} não vai/vão
              </p>
            </div>
          </div>

          <div className="mt-7">
            <PublicGameConfirmationForm token={token} gameFormat={game.game_format} specialMode={specialMode} />
          </div>
        </section>

        {hasDraw ? (
          <section className="lg:col-span-2">
            <div className="mb-3">
              <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[var(--brand)]">
                {specialMode === "bavi" ? "ESCALAÇÃO DO BAVI" : "Sorteio realizado"}
              </p>
              <h2 className="mt-2 text-xl font-black">{specialMode === "bavi" ? "Bahia × Vitória" : "Times sorteados"}</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {specialMode === "bavi" ? "Equipes definidas pela torcida, com ajustes da organização quando necessários." : "Confira abaixo em qual time cada jogador ficou."}
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {[{ number: 1, players: teamOne }, { number: 2, players: teamTwo }].map((team) => (
                <div key={team.number} className="card p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-black">{specialMode === "bavi" ? (team.number === 1 ? "🔵🔴⚪ Bahia" : "🔴⚫ Vitória") : `Time ${team.number}`}</h3>
                    <span className="text-xs text-[var(--muted)]">
                      {team.players.length} jogador(es)
                    </span>
                  </div>
                  <div className="mt-4 space-y-2">
                    {team.players.map((player, index) => (
                      <div
                        key={`${team.number}-${player.player_name}-${index}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-white/[.025] px-3 py-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">{player.player_name}</p>
                          <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                            {player.source === "guest" ? "Convidado" : "Participante"}
                          </p>
                        </div>
                        {player.position ? (
                          <span className="shrink-0 text-xs font-bold text-[var(--brand)]">
                            {positionLabels[player.position]}
                          </span>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {specialMode === "bavi" && roundScores.length>0 ? (
          <section className="card p-5 sm:p-6 lg:col-span-2">
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[var(--brand)]">PLACAR DO CLÁSSICO</p>
            <h2 className="mt-2 text-xl font-black">Bahia × Vitória</h2>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {roundScores.map(round=>(
                <div key={round.round_number} className="rounded-xl border border-[var(--border)] p-4 text-center">
                  <p className="text-xs text-[var(--muted)]">{round.round_number}º jogo</p>
                  <p className="mt-2 text-2xl font-black">{round.bahia_goals} × {round.vitoria_goals}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 font-bold">Total: Bahia {roundScores.reduce((sum,row)=>sum+row.bahia_goals,0)} × {roundScores.reduce((sum,row)=>sum+row.vitoria_goals,0)} Vitória</p>
          </section>
        ) : null}

        <section className="card p-5 sm:p-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[var(--brand)]">
              Lista do jogo
            </p>
            <h2 className="mt-2 text-xl font-black">Quem respondeu</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Veja quem já confirmou presença e quem informou que não vai.
            </p>
          </div>

          <div className="mt-5">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={17} className="text-[var(--success)]" />
              <h3 className="font-bold">Confirmados ({confirmed.length})</h3>
            </div>

            <div className="mt-3 space-y-2">
              {confirmed.length ? (
                confirmed.map((player, index) => (
                  <div
                    key={`${player.source}-${player.player_name}-${index}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-white/[.025] px-3 py-3"
                  >
                    <div className="min-w-0">
                      <span className="block truncate text-sm font-bold">{player.player_name}</span>
                      <span className="mt-0.5 block text-[11px] text-[var(--muted)]">{player.source === "guest" ? "Convidado" : "Participante"}</span>
                    </div>
                    <span className="shrink-0 text-right text-xs text-[var(--muted)]">
                      {player.position ? positionLabels[player.position] : ""}
                    </span>
                  </div>
                ))
              ) : (
                <p className="rounded-xl bg-white/[.03] p-4 text-sm text-[var(--muted)]">
                  Ninguém confirmou presença ainda.
                </p>
              )}
            </div>
          </div>

          {declined.length ? (
            <div className="mt-6 border-t border-[var(--border)] pt-5">
              <div className="flex items-center gap-2">
                <XCircle size={17} className="text-[var(--danger)]" />
                <h3 className="font-bold">Não vão ({declined.length})</h3>
              </div>
              <div className="mt-3 space-y-2">
                {declined.map((player, index) => (
                  <div
                    key={`${player.name}-${player.created_at}-declined-${index}`}
                    className="rounded-xl border border-[var(--border)] bg-white/[.025] px-3 py-3 text-sm font-bold"
                  >
                    {player.name}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
