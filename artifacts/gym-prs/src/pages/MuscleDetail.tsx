import { useRoute } from "wouter";
import { 
  useGetMuscleDetail, 
  getGetMuscleDetailQueryKey,
  useCreateExercise,
  useCreatePr,
  getListMuscleStatsQueryKey,
  getListRecentPrsQueryKey,
  getGetSummaryQueryKey,
  getListExercisesQueryKey
} from "@workspace/api-client-react";
import { BodyDiagram } from "@/components/body/BodyDiagram";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Flame, Dumbbell, Trophy, Plus, ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import { Link } from "wouter";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQueryClient } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";

export default function MuscleDetail() {
  const [, params] = useRoute("/muscle/:muscleId");
  const muscleId = params?.muscleId || "";
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useGetMuscleDetail(muscleId, {
    query: {
      enabled: !!muscleId,
      queryKey: getGetMuscleDetailQueryKey(muscleId)
    }
  });

  const [isExerciseDialogOpen, setIsExerciseDialogOpen] = useState(false);
  const [isPrDialogOpen, setIsPrDialogOpen] = useState(false);
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>("");

  const createExercise = useCreateExercise();
  const createPr = useCreatePr();

  const exerciseForm = useForm({
    resolver: zodResolver(z.object({ name: z.string().min(1, "Name is required") })),
    defaultValues: { name: "" }
  });

  const prForm = useForm({
    resolver: zodResolver(z.object({
      exerciseId: z.string().min(1, "Exercise is required"),
      weight: z.coerce.number().min(0, "Weight must be positive"),
      reps: z.coerce.number().min(1, "Reps must be at least 1"),
      unit: z.enum(["kg", "lb"]),
      notes: z.string().optional()
    })),
    defaultValues: {
      exerciseId: "",
      weight: 0,
      reps: 1,
      unit: "kg" as const,
      notes: ""
    }
  });

  const onExerciseSubmit = (values: { name: string }) => {
    createExercise.mutate({ data: { name: values.name, muscleId } }, {
      onSuccess: () => {
        toast({ title: "Exercise added", description: "You can now log PRs for it." });
        setIsExerciseDialogOpen(false);
        exerciseForm.reset();
        queryClient.invalidateQueries({ queryKey: getGetMuscleDetailQueryKey(muscleId) });
        queryClient.invalidateQueries({ queryKey: getListExercisesQueryKey() });
      },
      onError: (err) => {
        toast({ title: "Error", description: "Failed to add exercise", variant: "destructive" });
      }
    });
  };

  const onPrSubmit = (values: any) => {
    createPr.mutate({ data: { ...values, exerciseId: values.exerciseId } }, {
      onSuccess: () => {
        toast({ 
          title: "PR Logged! 🎉", 
          description: "Your record has been saved.",
          className: "bg-primary text-primary-foreground border-none"
        });
        setIsPrDialogOpen(false);
        prForm.reset();
        queryClient.invalidateQueries({ queryKey: getGetMuscleDetailQueryKey(muscleId) });
        queryClient.invalidateQueries({ queryKey: getListMuscleStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListRecentPrsQueryKey() });
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to log PR", variant: "destructive" });
      }
    });
  };

  const openPrDialogWithExercise = (exId: string) => {
    prForm.setValue("exerciseId", exId);
    setIsPrDialogOpen(true);
  };

  if (isLoading || !data) {
    return (
      <div className="space-y-8 animate-in fade-in">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Skeleton className="h-[400px]" />
          <Skeleton className="col-span-2 h-[400px]" />
        </div>
      </div>
    );
  }

  const { muscle, stat, exercises, recentPrs } = data;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/">
          <Button variant="ghost" size="icon" className="shrink-0">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">{muscle.name}</h1>
          <p className="text-muted-foreground capitalize">{muscle.group} body • {muscle.side} side</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Side: Body context */}
        <Card className="col-span-1 bg-card/60 backdrop-blur border-border/50 shadow-sm flex flex-col items-center justify-center p-6 min-h-[400px]">
          <BodyDiagram activeMuscleId={muscleId} interactive={false} className="w-full max-w-[250px]" />
        </Card>

        {/* Right Side: Data */}
        <div className="col-span-1 lg:col-span-2 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <Card className="bg-card/40 border-border/40">
              <CardContent className="pt-6">
                <div className="text-2xl font-display font-bold">{stat.prCount}</div>
                <div className="text-sm text-muted-foreground flex items-center gap-1"><Trophy className="w-3 h-3"/> Total PRs</div>
              </CardContent>
            </Card>
            <Card className="bg-card/40 border-border/40">
              <CardContent className="pt-6">
                <div className="text-2xl font-display font-bold">{stat.exerciseCount}</div>
                <div className="text-sm text-muted-foreground flex items-center gap-1"><Dumbbell className="w-3 h-3"/> Exercises</div>
              </CardContent>
            </Card>
            <Card className="bg-primary/10 border-primary/20 sm:col-span-1 col-span-2">
              <CardContent className="pt-6">
                <div className="text-2xl font-display font-bold text-primary">
                  {stat.bestWeight ? stat.bestWeight : "--"}
                </div>
                <div className="text-sm text-primary/80 flex items-center gap-1"><Flame className="w-3 h-3"/> Best Lift</div>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-card/60 backdrop-blur border-border/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg">Exercises</CardTitle>
              <Dialog open={isExerciseDialogOpen} onOpenChange={setIsExerciseDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" variant="outline" className="h-8 gap-1">
                    <Plus className="h-3 w-3" /> Add
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Add New Exercise</DialogTitle>
                  </DialogHeader>
                  <Form {...exerciseForm}>
                    <form onSubmit={exerciseForm.handleSubmit(onExerciseSubmit)} className="space-y-4 pt-4">
                      <FormField control={exerciseForm.control} name="name" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Exercise Name</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Bench Press" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <Button type="submit" className="w-full" disabled={createExercise.isPending}>
                        {createExercise.isPending ? "Saving..." : "Save Exercise"}
                      </Button>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {!exercises.length ? (
                <div className="text-center py-6 text-muted-foreground text-sm">
                  No exercises tracked for this muscle yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {exercises.map((ex) => (
                    <div key={ex.id} className="flex items-center justify-between p-3 rounded-lg border border-border/30 bg-background/50 hover:bg-card/80 transition-colors">
                      <div>
                        <div className="font-medium">{ex.name}</div>
                        <div className="text-xs text-muted-foreground">{ex.prCount} PRs • Best: {ex.bestWeight || '--'}</div>
                      </div>
                      <Button size="sm" variant="ghost" className="h-8 text-primary hover:text-primary hover:bg-primary/10" onClick={() => openPrDialogWithExercise(ex.id)}>
                        <Plus className="h-4 w-4 mr-1" /> Log PR
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-card/60 backdrop-blur border-border/50 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Recent History</CardTitle>
            </CardHeader>
            <CardContent>
              {!recentPrs.length ? (
                <div className="text-center py-6 text-muted-foreground text-sm">
                  No PR history yet. Log a PR to see it here.
                </div>
              ) : (
                <div className="space-y-4">
                  {recentPrs.map((pr) => (
                    <div key={pr.id} className="flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="font-medium">{pr.exerciseName}</span>
                        <span className="text-xs text-muted-foreground">{format(new Date(pr.performedAt), "MMM d, yyyy")}</span>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-foreground font-display">{pr.weight} {pr.unit}</div>
                        <div className="text-xs text-muted-foreground">{pr.reps} reps</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={isPrDialogOpen} onOpenChange={setIsPrDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Log a PR</DialogTitle>
          </DialogHeader>
          <Form {...prForm}>
            <form onSubmit={prForm.handleSubmit(onPrSubmit)} className="space-y-4 pt-2">
              <FormField control={prForm.control} name="exerciseId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Exercise</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select exercise" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {exercises.map((ex) => (
                        <SelectItem key={ex.id} value={ex.id}>{ex.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField control={prForm.control} name="weight" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Weight</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.5" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={prForm.control} name="unit" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unit</FormLabel>
                    <FormControl>
                      <ToggleGroup type="single" value={field.value} onValueChange={(v) => v && field.onChange(v)} className="justify-start">
                        <ToggleGroupItem value="kg" className="w-12 h-10 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">kg</ToggleGroupItem>
                        <ToggleGroupItem value="lb" className="w-12 h-10 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">lb</ToggleGroupItem>
                      </ToggleGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              
              <FormField control={prForm.control} name="reps" render={({ field }) => (
                <FormItem>
                  <FormLabel>Reps</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              
              <Button type="submit" className="w-full" disabled={createPr.isPending}>
                {createPr.isPending ? "Logging..." : "Log PR"}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
