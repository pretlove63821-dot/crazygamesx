import App from "@/components/App";
import { cachedData } from "@/lib/store";

export const revalidate = 1800;

export default async function Page() {
  const data = await cachedData();
  if (data) return <App data={data} />;
  return (
    <main className="wrap grid min-h-screen content-center gap-4">
      <h1 className="sunset text-5xl">PlayTally is collecting its first numbers</h1>
      <p className="text-soft">This takes about a minute. Reload the page shortly.</p>
    </main>
  );
}
