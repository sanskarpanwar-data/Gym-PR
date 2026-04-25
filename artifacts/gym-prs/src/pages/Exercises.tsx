import { useState, useMemo } from "react";
import { 
  useListExercises, 
  getListExercisesQueryKey,
  useListMuscles,
  getListMusclesQueryKey,
  useCreateExercise,
  useDeleteExercise
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Dumbbell, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQueryClient } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";

export default function Exercises() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: exercises, isLoading: isExercisesLoading } = useListExercises(undefined, {
    query: { queryKey: getListExercisesQueryKey() }
  });
  
  const { data: muscles, isLoading: isMusclesLoading } = useListMuscles({
    query: { queryKey: getListMusclesQueryKey() }
  });

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const createExercise = useCreateExercise();
  const deleteExercise = useDeleteExercise();

  const form = useForm({
    resolver: zodResolver(z.object({ 
      name: z.string().min(1, "Name is required"),
      muscleId: z.string().min(1, "Muscle is required")
    })),
    defaultValues: { name: "", muscleId: "" }
  });

  const onSubmit = (values: { name: string, muscleId: string }) => {
    createExercise.mutate({ data: values }, {
      onSuccess: () => {
        toast({ title: "Exercise added" });
        setIsAddDialogOpen(false);
        form.reset();
        queryClient.invalidateQueries({ queryKey: getListExercisesQueryKey() });
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to add exercise", variant: "destructive" });
      }
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm("Are you sure you want to delete this exercise and all its PRs?")) return;
    deleteExercise.mutate({ exerciseId: id }, {
      onSuccess: () => {
        toast({ title: "Exercise deleted" });
        queryClient.invalidateQueries({ queryKey: getListExercisesQueryKey() });
      }
    });
  };

  const exercisesByMuscle = useMemo(() => {
    if (!exercises) return {};
    return exercises.reduce((acc, ex) => {
      if (!acc[ex.muscleName]) acc[ex.muscleName] = { muscleId: ex.muscleId, exercises: [] };
      acc[ex.muscleName].exercises.push(ex);
      return acc;
    }, {} as Record<string, { muscleId: string, exercises: typeof exercises }>);
  }, [exercises]);

  if (isExercisesLoading || isMusclesLoading) {
    return <div className="space-y-4"><Skeleton className="h-10 w-48"/><Skeleton className="h-[400px]"/></div>;
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground flex items-center gap-2">
            <Dumbbell className="h-8 w-8 text-primary" />
            Exercises
          </h1>
          <p className="text-muted-foreground mt-1">Manage your exercise library.</p>
        </div>

        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> New Exercise
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Exercise</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Exercise Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Incline Dumbbell Press" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="muscleId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Muscle Group</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select muscle" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {muscles?.map((m) => (
                          <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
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
      </div>

      {!exercises?.length ? (
        <Card className="bg-card/40 border-border/40 py-12">
          <CardContent className="flex flex-col items-center justify-center text-center">
            <Dumbbell className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <h3 className="text-xl font-medium">No exercises yet</h3>
            <p className="text-muted-foreground mt-2 max-w-sm">Create your first exercise to start tracking PRs.</p>
            <Button variant="outline" className="mt-4" onClick={() => setIsAddDialogOpen(true)}>Add Exercise</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
          {Object.entries(exercisesByMuscle).map(([muscleName, { muscleId, exercises }]) => (
            <Card key={muscleName} className="bg-card/60 backdrop-blur border-border/50 shadow-sm overflow-hidden flex flex-col">
              <CardHeader className="bg-muted/30 pb-3 border-b border-border/40">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-lg text-primary">{muscleName}</CardTitle>
                  <Link href={`/muscle/${muscleId}`}>
                    <Button variant="ghost" size="sm" className="h-8 text-xs">View Muscle</Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="p-0 flex-1">
                <div className="divide-y divide-border/30">
                  {exercises.map((ex) => (
                    <div key={ex.id} className="p-4 flex items-center justify-between hover:bg-card/80 transition-colors">
                      <div>
                        <div className="font-medium text-foreground">{ex.name}</div>
                        <div className="text-sm text-muted-foreground mt-1">
                          {ex.prCount} PRs tracked
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {ex.bestWeight && (
                          <div className="text-right mr-2">
                            <div className="text-xs text-muted-foreground uppercase tracking-wider">Best</div>
                            <div className="font-display font-bold text-primary">{ex.bestWeight}</div>
                          </div>
                        )}
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(ex.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
