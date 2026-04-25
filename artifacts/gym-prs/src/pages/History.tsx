import { useState } from "react";
import { 
  useListPrs, 
  getListPrsQueryKey,
  useDeletePr,
  useListMuscles,
  getListMusclesQueryKey,
  useListExercises,
  getListExercisesQueryKey,
  getListMuscleStatsQueryKey,
  getGetSummaryQueryKey,
  getListRecentPrsQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { Trash2, History as HistoryIcon, Filter } from "lucide-react";
import { Link } from "wouter";

export default function History() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [muscleFilter, setMuscleFilter] = useState<string>("all");
  const [exerciseFilter, setExerciseFilter] = useState<string>("all");

  const { data: muscles } = useListMuscles({ query: { queryKey: getListMusclesQueryKey() } });
  
  const { data: exercises } = useListExercises(
    muscleFilter !== "all" ? { muscleId: muscleFilter } : undefined,
    { query: { queryKey: getListExercisesQueryKey(muscleFilter !== "all" ? { muscleId: muscleFilter } : undefined) } }
  );

  const { data: prs, isLoading } = useListPrs(
    { 
      ...(muscleFilter !== "all" ? { muscleId: muscleFilter } : {}),
      ...(exerciseFilter !== "all" ? { exerciseId: exerciseFilter } : {}),
    },
    { 
      query: { 
        queryKey: getListPrsQueryKey({ 
          ...(muscleFilter !== "all" ? { muscleId: muscleFilter } : {}),
          ...(exerciseFilter !== "all" ? { exerciseId: exerciseFilter } : {}),
        }) 
      } 
    }
  );

  const deletePr = useDeletePr();

  const handleDelete = (id: string) => {
    if (!confirm("Are you sure you want to delete this PR?")) return;
    deletePr.mutate({ prId: id }, {
      onSuccess: () => {
        toast({ title: "PR deleted" });
        queryClient.invalidateQueries({ queryKey: getListPrsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListMuscleStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListRecentPrsQueryKey() });
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to delete PR", variant: "destructive" });
      }
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground flex items-center gap-2">
            <HistoryIcon className="h-8 w-8 text-primary" />
            PR History
          </h1>
          <p className="text-muted-foreground mt-1">A complete timeline of your strongest moments.</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="w-full sm:w-48">
            <Select value={muscleFilter} onValueChange={(val) => { setMuscleFilter(val); setExerciseFilter("all"); }}>
              <SelectTrigger>
                <div className="flex items-center gap-2"><Filter className="w-3 h-3"/> <SelectValue placeholder="All Muscles" /></div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Muscles</SelectItem>
                {muscles?.map(m => (
                  <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="w-full sm:w-48">
            <Select value={exerciseFilter} onValueChange={setExerciseFilter} disabled={!exercises?.length}>
              <SelectTrigger>
                <div className="flex items-center gap-2"><Filter className="w-3 h-3"/> <SelectValue placeholder="All Exercises" /></div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Exercises</SelectItem>
                {exercises?.map(ex => (
                  <SelectItem key={ex.id} value={ex.id}>{ex.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <Card className="bg-card/60 backdrop-blur border-border/50 shadow-sm">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : !prs?.length ? (
            <div className="text-center py-16 text-muted-foreground">
              <HistoryIcon className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-foreground">No records found</h3>
              <p className="mt-2 max-w-sm mx-auto">There are no PRs matching your current filters, or you haven't logged any yet.</p>
              {muscleFilter === "all" && exerciseFilter === "all" && (
                <Link href="/log">
                  <Button variant="outline" className="mt-4">Log your first PR</Button>
                </Link>
              )}
            </div>
          ) : (
            <div className="divide-y divide-border/30">
              {prs.map((pr) => (
                <div key={pr.id} className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-card/80 transition-colors animate-in fade-in">
                  <div className="flex flex-col">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-2xl font-bold text-foreground">{pr.weight}</span>
                      <span className="text-muted-foreground font-medium">{pr.unit}</span>
                      <span className="text-muted-foreground mx-1">×</span>
                      <span className="font-bold text-foreground">{pr.reps}</span>
                      <span className="text-muted-foreground">reps</span>
                    </div>
                    <div className="text-sm font-medium mt-1 flex items-center gap-2">
                      <Link href={`/muscle/${pr.muscleId}`} className="text-primary hover:underline">
                        {pr.muscleName}
                      </Link>
                      <span className="text-muted-foreground">•</span>
                      <span>{pr.exerciseName}</span>
                    </div>
                    {pr.notes && (
                      <p className="text-sm text-muted-foreground italic mt-2 border-l-2 border-primary/30 pl-2 py-0.5">
                        "{pr.notes}"
                      </p>
                    )}
                  </div>
                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-4 sm:gap-2 shrink-0">
                    <div className="text-sm text-muted-foreground bg-background/50 px-3 py-1 rounded-full border border-border/30">
                      {format(new Date(pr.performedAt), "MMM d, yyyy")}
                    </div>
                    <Button variant="ghost" size="sm" className="h-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(pr.id)}>
                      <Trash2 className="h-4 w-4 mr-2 sm:mr-0" />
                      <span className="sm:hidden">Delete</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
