"use server";

import { revalidatePath } from "next/cache";
import { getCurrentOrganizationForUser } from "@/lib/queries/participants";
import { createClient } from "@/lib/supabase/server";

export async function updateBaviTeamAssignment(formData: FormData): Promise<void> {
  const gameId = String(formData.get("game_id") ?? "");
  const rosterId = String(formData.get("roster_id") ?? "");
  const number = String(formData.get("team_number") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(gameId) || !/^[0-9a-f-]{36}$/i.test(rosterId) || !["", "1", "2"].includes(number)) return;

  const organization = await getCurrentOrganizationForUser();
  const supabase = await createClient();
  const { data: game } = await supabase.from("games")
    .select("id,special_mode,status")
    .eq("id", gameId).eq("organization_id", organization.id).maybeSingle();

  if (!game || game.special_mode !== "bavi" || game.status !== "scheduled") return;

  const { data: roster } = await supabase.from("game_players")
    .select("source,player_id,guest_confirmation_id,attendance_status")
    .eq("id", rosterId).eq("game_id", gameId).eq("organization_id", organization.id)
    .maybeSingle();
  if (!roster || roster.attendance_status !== "confirmed") return;

  const team = number ? Number(number) : null;
  if (roster.source === "guest" && roster.guest_confirmation_id) {
    const { error } = await supabase.from("game_guest_confirmations")
      .update({ team_number: team, updated_at: new Date().toISOString() })
      .eq("id", roster.guest_confirmation_id).eq("organization_id", organization.id).eq("game_id", gameId);
    if (error) throw new Error("Não foi possível atualizar o time.");
  } else if (roster.source === "participant" && roster.player_id) {
    const { error } = await supabase.from("game_attendances")
      .update({ team_number: team, updated_at: new Date().toISOString() })
      .eq("player_id", roster.player_id).eq("organization_id", organization.id).eq("game_id", gameId);
    if (error) throw new Error("Não foi possível atualizar o time.");
  }

  revalidatePath(`/jogos/${gameId}`);
  revalidatePath("/meu-grupo");
}
