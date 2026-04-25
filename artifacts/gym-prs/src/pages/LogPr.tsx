import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { 
  useListExercises, 
  getListExercisesQueryKey,
  useCreatePr,
  getListMuscleStatsQueryKey,
  getGetSummaryQueryKey,
  getListRecentPrsQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQueryClient } from "@tanstack/react-query";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { Flame, Dumbbell } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";

export default function LogPr() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: exercises, isLoading } = useListExercises(undefined, {
    query: { queryKey: getListExercisesQueryKey() }
  });

  const createPr = useCreatePr();

  const form = useForm({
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

  const exercisesByMuscle = useMemo(() => {
    if (!exercises) return {};
    return exercises.reduce((acc, ex) => {
      if (!acc[ex.muscleName]) acc[ex.muscleName] = [];
      acc[ex.muscleName].push(ex);
      return acc;
    }, {} as Record<string, typeof exercises>);
  }, [exercises]);

  const onSubmit = (values: any) => {
    createPr.mutate({ data: values }, {
      onSuccess: (data) => {
        toast({ 
          title: "PR Logged! 🎉", 
          description: "Your record has been saved.",
          className: "bg-primary text-primary-foreground border-none"
        });
        
        queryClient.invalidateQueries({ queryKey: getListMuscleStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListRecentPrsQueryKey() });
        
        // Navigate to muscle page to show off the PR
        setLocation(`/muscle/${data.muscleId}`);
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to log PR", variant: "destructive" });
      }
    });
  };

  if (isLoading) {
    return (
      <div className="max-w-xl mx-auto space-y-6">
        <Skeleton className="h-10 w-48"/>
        <Skeleton className="h-[500px] w-full"/>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground flex items-center gap-2">
          <Flame className="h-8 w-8 text-primary" />
          Log PR
        </h1>
        <p className="text-muted-foreground mt-1">Record your heaviest lifts to track your progress.</p>
      </div>

      <Card className="bg-card/60 backdrop-blur border-border/50 shadow-sm">
        <CardHeader>
          <CardTitle>New Personal Record</CardTitle>
          <CardDescription>Enter the details of your lift below.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField control={form.control} name="exerciseId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Exercise</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="h-12">
                        <SelectValue placeholder="Select exercise" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {Object.entries(exercisesByMuscle).map(([muscleName, exs]) => (
                        <SelectGroup key={muscleName}>
                          <SelectLabel className="text-primary">{muscleName}</SelectLabel>
                          {exs.map(ex => (
                            <SelectItem key={ex.id} value={ex.id}>{ex.name}</SelectItem>
                          ))}
                        </SelectGroup>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                  {!exercises?.length && (
                    <p className="text-xs text-muted-foreground mt-2">
                      No exercises found. Add some on the <a href="/exercises" className="text-primary hover:underline" onClick={(e) => { e.preventDefault(); setLocation('/exercises'); }}>Exercises page</a> first.
                    </p>
                  )}
                </FormItem>
              )} />
              
              <div className="grid grid-cols-2 gap-6">
                <FormField control={form.control} name="weight" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Weight</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.5" className="h-12 text-lg font-display" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="unit" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unit</FormLabel>
                    <FormControl>
                      <ToggleGroup type="single" value={field.value} onValueChange={(v) => v && field.onChange(v)} className="justify-start h-12">
                        <ToggleGroupItem value="kg" className="flex-1 h-full data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">kg</ToggleGroupItem>
                        <ToggleGroupItem value="lb" className="flex-1 h-full data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">lb</ToggleGroupItem>
                      </ToggleGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              
              <FormField control={form.control} name="reps" render={({ field }) => (
                <FormItem>
                  <FormLabel>Reps</FormLabel>
                  <FormControl>
                    <Input type="number" className="h-12 text-lg font-display" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="notes" render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Felt easy, RPE 8..." className="resize-none" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              
              <Button type="submit" className="w-full h-12 text-lg font-medium" disabled={createPr.isPending || !exercises?.length}>
                {createPr.isPending ? "Logging..." : "Log Personal Record"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
