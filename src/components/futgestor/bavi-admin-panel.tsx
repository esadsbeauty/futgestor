import type { GameRosterPlayer } from "@/types/games";
import { updateBaviTeamAssignment, saveBaviRoundScore } from "@/lib/mutations/bavi";
import { createAdminClient } from "@/lib/supabase/admin";

export async function BaviAdminPanel({gameId,roster}:{gameId:string;roster:GameRosterPlayer[]}) {
  const { data: roundRows } = await createAdminClient().from("game_round_scores")
    .select("round_number,bahia_goals,vitoria_goals")
    .eq("game_id",gameId).order("round_number");
  const rounds = roundRows ?? [];
  const confirmed=roster.filter(player=>player.attendance_status==="confirmed");
  const bahia=confirmed.filter(player=>player.team_number===1);
  const vitoria=confirmed.filter(player=>player.team_number===2);
  const undefinedTeam=confirmed.filter(player=>!player.team_number);
  return (
    <section className="card mt-8 p-5 sm:p-7">
      <p className="text-[10px] font-black uppercase tracking-[.2em] text-[var(--brand)]">EDIÇÃO ESPECIAL BAVI</p>
      <h2 className="mt-2 text-2xl font-black">Bahia × Vitória — Escalação</h2>
      <p className="mt-2 text-sm text-[var(--muted)]">Os participantes escolhem a torcida ao confirmar. Você pode ajustar as equipes, sem alterar os gols ou pagamentos.</p>
      <div className="mt-5 grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3 text-center"><p className="text-xs font-bold">🔵 Bahia</p><p className="mt-1 text-3xl font-black">{bahia.length}</p></div>
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-center"><p className="text-xs font-bold">🔴 Vitória</p><p className="mt-1 text-3xl font-black">{vitoria.length}</p></div>
        <div className="rounded-xl border border-[var(--border)] p-3 text-center"><p className="text-xs font-bold">⚽ A definir</p><p className="mt-1 text-3xl font-black">{undefinedTeam.length}</p></div>
      </div>
      <div className="mt-6 rounded-2xl border border-[var(--border)] p-4">
        <h3 className="text-lg font-black">Placar do BAVI</h3>
        <p className="mt-1 text-xs text-[var(--muted)]">Registre os resultados por partida. Os gols individuais continuam no ranking normalmente.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[1,2,3].map(round=>{
            const current=rounds.find(item=>item.round_number===round);
            return (
              <form key={round} action={saveBaviRoundScore} className="rounded-xl border border-[var(--border)] p-3">
                <input type="hidden" name="game_id" value={gameId}/>
                <input type="hidden" name="round_number" value={round}/>
                <p className="text-sm font-black">{round}º jogo {round===3?"(desempate)":""}</p>
                <div className="mt-3 flex items-end gap-2">
                  <label className="min-w-0 flex-1 text-xs">Bahia
                    <input className="input mt-1" type="number" name="bahia_goals" min="0" max={round===3?5:10} defaultValue={current?.bahia_goals??0} required/>
                  </label>
                  <span className="pb-3 font-black">×</span>
                  <label className="min-w-0 flex-1 text-xs">Vitória
                    <input className="input mt-1" type="number" name="vitoria_goals" min="0" max={round===3?5:10} defaultValue={current?.vitoria_goals??0} required/>
                  </label>
                </div>
                <button className="mt-3 w-full rounded-lg bg-[var(--brand)] px-3 py-2 text-xs font-bold text-[#01111d]">Salvar placar</button>
              </form>
            );
          })}
        </div>
        {rounds.length>0 ? <p className="mt-4 text-sm font-bold">Total registrado: Bahia {rounds.reduce((t,r)=>t+r.bahia_goals,0)} × {rounds.reduce((t,r)=>t+r.vitoria_goals,0)} Vitória</p> : null}
      </div>
      {Math.abs(bahia.length-vitoria.length)>1 ? <p className="mt-3 text-sm text-[var(--warning)]">Atenção: há diferença de {Math.abs(bahia.length-vitoria.length)} jogadores entre as equipes.</p>:null}
      <div className="mt-5 space-y-2">
        {confirmed.map(player=>(
          <form key={player.id} action={updateBaviTeamAssignment} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] p-3">
            <input type="hidden" name="game_id" value={gameId}/>
            <input type="hidden" name="roster_id" value={player.id}/>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">{player.name}</p>
              <p className="text-xs text-[var(--muted)]">{player.source==="guest"?"Convidado":"Participante"}</p>
            </div>
            <select className="input w-auto min-w-28 text-sm" name="team_number" defaultValue={String(player.team_number??"")}>
              <option value="">A definir</option>
              <option value="1">Bahia</option>
              <option value="2">Vitória</option>
            </select>
            <button className="rounded-lg bg-[var(--brand)] px-3 py-2 text-sm font-bold text-[#01111d]">Salvar</button>
          </form>
        ))}
      </div>
      {!confirmed.length?<p className="mt-4 text-sm text-[var(--muted)]">Nenhum jogador confirmou ainda.</p>:null}
    </section>
  );
}
