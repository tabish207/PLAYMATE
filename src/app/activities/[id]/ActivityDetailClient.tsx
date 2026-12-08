import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

interface ActivityPageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  if (!supabaseUrl || !supabaseAnonKey) {
    return [];
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey);
  const { data, error } = await supabase.from("activities").select("id");

  if (error || !data) {
    return [];
  }

  return data.map((row) => ({
    id: String(row.id),
  }));
}

export default async function ActivityDetailPage({ params }: ActivityPageProps) {
  const { id } = await params;

  if (!id) {
    notFound();
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey);
  const { data: activity, error } = await supabase
    .from("activities")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !activity) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-white p-6">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold">{activity.title ?? `Activity #${id}`}</h1>
        <p className="mt-3 text-neutral-300">{activity.description ?? ""}</p>
      </div>
    </main>
  );
}