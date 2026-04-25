import { useState } from "react";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";

type BodyDiagramProps = {
  activeMuscleId?: string;
  muscleStats?: Record<string, { prCount: number; name: string }>;
  interactive?: boolean;
  className?: string;
};

// Simplified but stylized SVG paths for front view and back view
const FRONT_MUSCLES = [
  { id: "shoulders", d: "M 65 60 C 50 65 40 80 35 100 L 45 100 C 50 85 60 70 70 70 Z M 135 60 C 150 65 160 80 165 100 L 155 100 C 150 85 140 70 130 70 Z", name: "Shoulders" },
  { id: "chest", d: "M 70 70 C 85 70 100 70 100 70 C 100 70 115 70 130 70 C 130 90 110 100 100 100 C 90 100 70 90 70 70 Z", name: "Chest" },
  { id: "biceps", d: "M 35 105 C 30 115 25 130 25 140 L 35 140 C 35 130 40 115 45 105 Z M 165 105 C 170 115 175 130 175 140 L 165 140 C 165 130 160 115 155 105 Z", name: "Biceps" },
  { id: "forearms", d: "M 25 145 C 20 160 15 180 15 190 L 25 190 C 25 180 30 160 35 145 Z M 175 145 C 180 160 185 180 185 190 L 175 190 C 175 180 170 160 165 145 Z", name: "Forearms" },
  { id: "abs", d: "M 80 105 C 90 105 110 105 120 105 C 120 120 115 145 100 145 C 85 145 80 120 80 105 Z", name: "Abs" },
  { id: "obliques", d: "M 75 105 C 70 120 75 140 80 145 C 80 145 75 120 75 105 Z M 125 105 C 130 120 125 140 120 145 C 120 145 125 120 125 105 Z", name: "Obliques" },
  { id: "quads", d: "M 75 160 C 65 180 60 210 65 240 L 95 240 C 95 210 90 180 85 160 Z M 125 160 C 135 180 140 210 135 240 L 105 240 C 105 210 110 180 115 160 Z", name: "Quads" },
  { id: "calves", d: "M 65 250 C 60 270 55 290 60 310 L 80 310 C 80 290 85 270 80 250 Z M 135 250 C 140 270 145 290 140 310 L 120 310 C 120 290 115 270 120 250 Z", name: "Calves" }
];

const BACK_MUSCLES = [
  { id: "traps", d: "M 85 55 C 100 55 115 55 115 55 C 110 70 90 70 85 55 Z", name: "Traps" },
  { id: "lats", d: "M 70 70 C 85 85 115 85 130 70 C 125 110 110 130 100 130 C 90 130 75 110 70 70 Z", name: "Lats" },
  { id: "lower_back", d: "M 85 130 C 95 130 105 130 115 130 L 110 150 L 90 150 Z", name: "Lower Back" },
  { id: "triceps", d: "M 40 105 C 35 115 35 130 40 140 L 50 140 C 45 130 45 115 50 105 Z M 160 105 C 165 115 165 130 160 140 L 150 140 C 155 130 155 115 150 105 Z", name: "Triceps" },
  { id: "glutes", d: "M 75 150 C 70 170 85 180 100 180 C 115 180 130 170 125 150 Z", name: "Glutes" },
  { id: "hamstrings", d: "M 75 185 C 70 200 70 220 75 240 L 95 240 C 95 220 90 200 90 185 Z M 125 185 C 130 200 130 220 125 240 L 105 240 C 105 220 110 200 110 185 Z", name: "Hamstrings" }
];

export function BodyDiagram({ activeMuscleId, muscleStats = {}, interactive = true, className }: BodyDiagramProps) {
  const [, setLocation] = useLocation();
  const [view, setView] = useState<"front" | "back">("front");
  const [hoveredMuscle, setHoveredMuscle] = useState<string | null>(null);

  const muscles = view === "front" ? FRONT_MUSCLES : BACK_MUSCLES;

  const handleMuscleClick = (id: string) => {
    if (!interactive) return;
    setLocation(`/muscle/${id}`);
  };

  const getMuscleIntensity = (count: number) => {
    if (count === 0) return 0.1;
    if (count < 3) return 0.4;
    if (count < 10) return 0.7;
    return 1;
  };

  return (
    <div className={cn("relative flex flex-col items-center", className)}>
      {interactive && (
        <div className="absolute top-0 right-0 z-10 flex gap-2 bg-background/80 p-1 rounded-lg backdrop-blur border border-border">
          <button 
            className={cn("px-3 py-1 text-xs font-medium rounded-md transition-colors", view === "front" ? "bg-primary text-primary-foreground" : "hover:bg-muted text-muted-foreground")}
            onClick={() => setView("front")}
          >
            Front
          </button>
          <button 
            className={cn("px-3 py-1 text-xs font-medium rounded-md transition-colors", view === "back" ? "bg-primary text-primary-foreground" : "hover:bg-muted text-muted-foreground")}
            onClick={() => setView("back")}
          >
            Back
          </button>
        </div>
      )}

      <TooltipProvider>
        <svg viewBox="0 0 200 350" className="w-full max-w-[400px] h-auto drop-shadow-xl" style={{ filter: 'drop-shadow(0 0 20px rgba(255, 60, 0, 0.05))' }}>
          <defs>
            {/* Base body silhouette */}
            <path id="body-base" d="M 60 40 C 80 30 120 30 140 40 C 160 50 170 80 180 130 C 185 160 190 200 180 200 C 170 200 160 170 150 140 C 145 160 140 240 140 310 C 140 330 120 330 120 310 C 115 260 110 200 100 200 C 90 200 85 260 80 310 C 80 330 60 330 60 310 C 60 240 55 160 50 140 C 40 170 30 200 20 200 C 10 200 15 160 20 130 C 30 80 40 50 60 40 Z" />
            
            <filter id="muscle-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Body Base Silhouette */}
          <use href="#body-base" fill="hsl(var(--card))" stroke="hsl(var(--border))" strokeWidth="1" />

          {/* Muscles */}
          {muscles.map((muscle) => {
            const stats = muscleStats[muscle.id];
            const prCount = stats?.prCount || 0;
            const intensity = getMuscleIntensity(prCount);
            
            const isHovered = hoveredMuscle === muscle.id;
            const isActive = activeMuscleId === muscle.id;
            
            const fillOpacity = isActive || isHovered ? 0.9 : intensity * 0.5 + 0.1;
            const fillStyle = prCount > 0 || isActive || isHovered 
              ? `hsl(var(--primary) / ${fillOpacity})` 
              : `hsl(var(--muted-foreground) / 0.1)`;

            return (
              <Tooltip key={muscle.id} delayDuration={0}>
                <TooltipTrigger asChild>
                  <path
                    id={muscle.id}
                    d={muscle.d}
                    className={cn(
                      "transition-all duration-300 stroke-background/50",
                      interactive && "cursor-pointer hover:stroke-primary",
                      (isHovered || isActive) && "filter-[url(#muscle-glow)] stroke-primary stroke-[1.5px] z-10 relative"
                    )}
                    fill={fillStyle}
                    strokeWidth={isActive || isHovered ? "1.5" : "0.5"}
                    onMouseEnter={() => setHoveredMuscle(muscle.id)}
                    onMouseLeave={() => setHoveredMuscle(null)}
                    onClick={() => handleMuscleClick(muscle.id)}
                    style={{ transformOrigin: "center" }}
                  />
                </TooltipTrigger>
                {interactive && (
                  <TooltipContent className="border-primary/20 bg-card text-card-foreground">
                    <p className="font-bold text-primary">{muscle.name}</p>
                    <p className="text-xs text-muted-foreground">{prCount} PR{prCount !== 1 ? 's' : ''}</p>
                  </TooltipContent>
                )}
              </Tooltip>
            );
          })}
        </svg>
      </TooltipProvider>
    </div>
  );
}
