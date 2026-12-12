"use client";

import { useActionState, useState } from "react";
import { respondOwnGameAttendance, type GameActionState } from "@/lib/mutations/games";
import type { GameAttendancePlayer, GameFormat, GuestPosition } from "@/types/games";

const futsalPositions: Array<[GuestPosition, string]> = [
  ["goalkeeper", "Goleiro"],
  ["fixed", "Fixo"],
  ["winger", "Ala"],
  ["pivot", "Pivô"],
  ["other", "Outra"],
];

const footballPositions: Array<[GuestPosition, string]> = [
  ["goalkeeper", "Goleiro"],
  ["full_back", "Lateral"],
  ["center_back", "Zagueiro"],
  ["defensive_mid", "Volante"],
  ["midfielder", "Meio-campo"],
  ["winger", "Ponta"],
  ["striker", "Atacante"],
  ["other", "Outra"],
];

const initialState: GameActionState = { ok: false };

const positionLabels = Object.fromEntries(
  [...futsalPositions, ...footballPositions]
) as Record<GuestPosition, string>;

export function OwnGameAttendanceCard({
  gameId,
  gameFormat,
  specialMode = "normal",
  player,
}: {
  gameId: string;
  gameFormat: GameFormat;
  specialMode?: "normal" | "bavi";
  player: GameAttendancePlayer;
}) {
  const [choosing, setChoosing] = useState(false);
  const [state, action, pending] = useActionState(respondOwnGameAttendance, initialState);
  const defaultPosition = player.position ?? player.default_position ?? "";
  const positions = gameFormat === "field" ? footballPositions : futsalPositions;

  return (
    <div className="card mt-4 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-[var(--brand)]">
            Sua confirmação
          </p>
          <p className="mt-1 font-bold">{player.player_name}</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Status atual: {player.status === "confirmed" ? "Confirmado" : player.status === "declined" ? "Não vai" : "Pendente"}
            {player.position ? ` · ${positionLabels[player.position]}` : ""}
          </p>
        </div>

        {!choosing ? (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setChoosing(true)}
              className={`rounded-xl px-4 py-2.5 text-sm font-bold ${
                player.status === "confirmed"
                  ? "bg-[var(--success)] text-[#02150d]"
                  : "border border-[var(--success)]/30 bg-[var(--success)]/10 text-[var(--success)]"
              }`}
            >
              Vou jogar
            </button>

            <form action={action}>
              <input type="hidden" name="game_id" value={gameId} />
              <input type="hidden" name="status" value="declined" />
              <button
                disabled={pending}
                className={`rounded-xl px-4 py-2.5 text-sm font-bold disabled:opacity-50 ${
                  player.status === "declined"
                    ? "bg-[var(--danger)] text-white"
                    : "border border-[var(--danger)]/30 bg-[var(--danger)]/10 text-[var(--danger)]"
                }`}
              >
                Não vou
              </button>
            </form>
          </div>
        ) : null}
      </div>

      {state.message ? (
        <p className={`mt-3 text-sm ${state.ok ? "text-[var(--success)]" : "text-[var(--danger)]"}`}>
          {state.message}
        </p>
      ) : null}

      {choosing ? (
        <form action={action} className="mt-4 rounded-2xl border border-[var(--border)] bg-white/[.025] p-4">
          <input type="hidden" name="game_id" value={gameId} />
          <input type="hidden" name="status" value="confirmed" />

          <label>
            <span className="text-xs font-bold text-[var(--muted)]">Sua posição neste jogo</span>
            <select
              name="position"
              className="input mt-2"
              defaultValue={defaultPosition}
              required
            >
              <option value="" disabled>Selecione sua posição</option>
              {positions.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>

          {specialMode === "bavi" ? (
            <fieldset className="mt-4 rounded-xl border border-[var(--border)] p-3">
              <legend className="px-1 text-sm font-bold">Qual time você representa?</legend>
              {([["bahia","🔵🔴⚪ Bahia"],["vitoria","🔴⚫ Vitória"],["indiferente","⚽ Sem preferência"]] as const).map(([value,label])=>(
                <label key={value} className="mt-2 flex items-center gap-2 text-sm">
                  <input type="radio" name="fan_team" value={value} required defaultChecked={player.team_number === (value === "bahia" ? 1 : value === "vitoria" ? 2 : -1)} />
                  {label}
                </label>
              ))}
            </fieldset>
          ) : null}
          <p className="mt-2 text-xs leading-5 text-[var(--muted)]">
            A posição escolhida ficará salva no seu perfil e será sugerida nos próximos jogos.
          </p>

          <div className="mt-4 flex gap-2">
            <button disabled={pending} className="rounded-xl bg-[var(--success)] px-4 py-2.5 text-sm font-bold text-[#02150d] disabled:opacity-50">
              {pending ? "Salvando..." : "Confirmar presença"}
            </button>
            <button
              type="button"
              onClick={() => setChoosing(false)}
              className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-bold"
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
