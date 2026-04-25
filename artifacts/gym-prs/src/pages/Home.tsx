import { useListMuscleStats, getListMuscleStatsQueryKey, useGetSummary, getGetSummaryQueryKey, useListRecentPrs, getListRecentPrsQueryKey } from "@workspace/api-client-react";
import { BodyDiagram } from "@/components/body/BodyDiagram";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { ArrowRight, Trophy, Flame, Dumbbell, History } from "lucide-react";
import { format } from "date-fns";

export default function Home() {
  const { data: stats, isLoading: isStatsLoading } = useListMuscleStats({ query: { queryKey: getListMuscleStatsQueryKey() } });
  const { data: summary, isLoading: isSummaryLoading } = useGetSummary({ query: { queryKey: getGetSummaryQueryKey() } });
  const { data: recentPrs, isLoading: isRecentPrsLoading } = useListRecentPrs({ limit: 5 }, { query: { queryKey: getListRecentPrsQueryKey({ limit: 5 }) } });

  const muscleStatsMap = stats?.reduce((acc, stat) => {
    acc[stat.muscleId] = { prCount: stat.prCount, name: stat.muscleName };
    return acc;
  }, {} as Record<string, { prCount: number; name: string }>) || {};

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left side: Body Diagram Hero */}
      <div className="col-span-1 lg:col-span-7 flex flex-col items-center justify-center min-h-[60vh] bg-card/30 rounded-3xl border border-border/40 p-8 shadow-inner relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(var(--primary)/0.15)_0%,transparent_70%)] pointer-events-none" />
        
        <div className="text-center mb-8 relative z-10">
          <h1 className="text-4xl md:text-5xl font-display font-bold tracking-tight mb-3">
            Your Physical <span className="text-primary">Dossier</span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-md mx-auto">
            Select a muscle group to view your personal records and history.
          </p>
        </div>

        <div className="relative z-10 w-full max-w-lg">
          <BodyDiagram muscleStats={muscleStatsMap} />
        </div>
      </div>

      {/* Right side: Dashboard Panel */}
      <div className="col-span-1 lg:col-span-5 flex flex-col gap-6">
        {/* Summary Stats */}
        <div className="grid grid-cols-2 gap-4">
          <Card className="bg-card/60 backdrop-blur border-border/50 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Trophy className="h-4 w-4 text-primary" /> Total PRs
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-display font-bold">{summary?.totalPrs || 0}</div>
            </CardContent>
          </Card>
          <Card className="bg-card/60 backdrop-blur border-border/50 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Flame className="h-4 w-4 text-primary" /> Muscles Hit
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-display font-bold">{summary?.musclesTrained || 0}</div>
            </CardContent>
          </Card>
        </div>

        {/* Heaviest PR Highlight */}
        {summary?.heaviestPr && (
          <Card className="bg-gradient-to-br from-primary/20 to-card border-primary/30 shadow-md relative overflow-hidden group">
            <div className="absolute -right-10 -top-10 w-32 h-32 bg-primary/20 rounded-full blur-2xl group-hover:bg-primary/30 transition-colors" />
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-primary">Heaviest PR Ever</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between items-end">
                <div>
                  <div className="text-4xl font-display font-bold text-foreground">
                    {summary.heaviestPr.weight} <span className="text-xl text-muted-foreground font-sans">{summary.heaviestPr.unit}</span>
                  </div>
                  <div className="text-muted-foreground font-medium mt-1">
                    {summary.heaviestPr.exerciseName}
                  </div>
                </div>
                <div className="text-right text-sm text-muted-foreground">
                  {summary.heaviestPr.reps} reps<br/>
                  {format(new Date(summary.heaviestPr.performedAt), "MMM d, yyyy")}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent PRs Feed */}
        <Card className="flex-1 flex flex-col bg-card/60 backdrop-blur border-border/50">
          <CardHeader className="pb-4 border-b border-border/40">
            <div className="flex justify-between items-center">
              <CardTitle className="text-lg flex items-center gap-2">
                <History className="h-5 w-5" /> Recent Records
              </CardTitle>
              <Link href="/history" className="text-sm text-primary hover:text-primary/80 font-medium flex items-center gap-1 transition-colors">
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="pt-4 flex-1">
            {!recentPrs?.length ? (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-8 text-center">
                <Dumbbell className="h-8 w-8 mb-2 opacity-20" />
                <p>No PRs logged yet.</p>
                <Link href="/log" className="text-primary mt-2 hover:underline">
                  Log your first PR
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {recentPrs.map((pr, i) => (
                  <div key={pr.id} className="flex items-center justify-between group animate-in fade-in slide-in-from-bottom-2" style={{ animationDelay: `${i * 100}ms`, animationFillMode: 'both' }}>
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                        <Flame className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="font-medium text-foreground">{pr.exerciseName}</div>
                        <div className="text-xs text-muted-foreground">
                          {format(new Date(pr.performedAt), "MMM d, yyyy")} • {pr.muscleName}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-foreground font-display">
                        {pr.weight} {pr.unit}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {pr.reps} rep{pr.reps !== 1 ? 's' : ''}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
