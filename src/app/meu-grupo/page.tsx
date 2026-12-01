import { PlayerAccountView } from "@/components/futgestor/player-account-view";
import { WordOfTheDay } from "@/components/futgestor/word-of-the-day";
import { getMyPlayerAccount } from "@/lib/queries/player-account";

export const dynamic = "force-dynamic";

export default async function MyGroupPage() {
  const data = await getMyPlayerAccount();
  return <><WordOfTheDay /><PlayerAccountView data={data} /></>;
}
