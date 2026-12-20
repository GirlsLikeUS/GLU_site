// Homepage entry (Server Component). Fetches the product list on the server
// (cached — see lib/products-server.ts) so the collection is in the initial
// HTML: fast LCP and crawlable by search / AI engines. The interactive UI lives
// in the client component, which refreshes the list from Supabase on mount.
import { getInitialProducts } from "@/lib/products-server";
import HomeClient from "./home-client";

export default async function Page() {
  const initialProducts = await getInitialProducts();
  return <HomeClient initialProducts={initialProducts} />;
}
