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

type Muscle = { id: string; d: string; name: string };

const FRONT_MUSCLES: Muscle[] = [
  {
    id: "traps",
    name: "Trapezius",
    d: "M 95 70 C 105 66 115 66 125 70 L 130 84 C 120 78 100 78 90 84 Z",
  },
  {
    id: "shoulders",
    name: "Deltoids",
    d:
      "M 78 88 C 65 92 56 104 54 122 C 60 124 70 122 76 116 C 82 108 84 96 82 88 Z " +
      "M 142 88 C 155 92 164 104 166 122 C 160 124 150 122 144 116 C 138 108 136 96 138 88 Z",
  },
  {
    id: "chest",
    name: "Pectorals",
    d:
      "M 84 88 C 96 86 106 86 108 90 L 108 124 C 96 130 80 124 74 112 C 72 102 76 92 84 88 Z " +
      "M 136 88 C 124 86 114 86 112 90 L 112 124 C 124 130 140 124 146 112 C 148 102 144 92 136 88 Z",
  },
  {
    id: "biceps",
    name: "Biceps",
    d:
      "M 50 128 C 44 134 40 150 42 168 C 50 170 60 168 62 160 C 64 148 62 134 58 126 Z " +
      "M 170 128 C 176 134 180 150 178 168 C 170 170 160 168 158 160 C 156 148 158 134 162 126 Z",
  },
  {
    id: "forearms",
    name: "Forearms",
    d:
      "M 38 174 C 34 188 32 210 36 228 C 44 230 52 224 54 216 C 56 200 52 184 48 174 Z " +
      "M 182 174 C 186 188 188 210 184 228 C 176 230 168 224 166 216 C 164 200 168 184 172 174 Z",
  },
  {
    id: "abs",
    name: "Abdominals",
    d:
      // 6-pack: 3 stacked rectangles per side
      "M 96 130 L 108 130 L 108 144 L 96 144 Z " +
      "M 112 130 L 124 130 L 124 144 L 112 144 Z " +
      "M 96 148 L 108 148 L 108 162 L 96 162 Z " +
      "M 112 148 L 124 148 L 124 162 L 112 162 Z " +
      "M 96 166 L 108 166 L 108 180 L 96 180 Z " +
      "M 112 166 L 124 166 L 124 180 L 112 180 Z " +
      // lower abs (V shape pointing down)
      "M 96 184 L 124 184 L 116 200 L 104 200 Z",
  },
  {
    id: "obliques",
    name: "Obliques",
    d:
      "M 78 132 C 76 146 76 168 82 188 C 88 184 90 168 90 152 C 90 144 86 134 78 132 Z " +
      "M 142 132 C 144 146 144 168 138 188 C 132 184 130 168 130 152 C 130 144 134 134 142 132 Z",
  },
  {
    id: "quads",
    name: "Quadriceps",
    d:
      // Left leg: rectus femoris (center) + vastus lateralis (outer) + vastus medialis (inner low)
      "M 86 210 C 80 230 78 270 82 308 C 90 308 96 304 98 294 C 100 274 96 240 92 212 Z " +
      "M 100 212 C 102 240 102 270 100 304 L 96 304 C 96 270 96 240 100 212 Z " +
      // Right leg
      "M 134 210 C 140 230 142 270 138 308 C 130 308 124 304 122 294 C 120 274 124 240 128 212 Z " +
      "M 120 212 C 118 240 118 270 120 304 L 124 304 C 124 270 124 240 120 212 Z",
  },
  {
    id: "calves",
    name: "Calves (front)",
    d:
      // Tibialis anterior — long thin muscles down the shin (visible front)
      "M 88 326 C 84 350 82 380 86 410 C 92 410 96 404 98 392 C 98 370 94 344 92 326 Z " +
      "M 132 326 C 136 350 138 380 134 410 C 128 410 124 404 122 392 C 122 370 126 344 128 326 Z",
  },
];

const BACK_MUSCLES: Muscle[] = [
  {
    id: "traps",
    name: "Trapezius",
    d:
      // Big diamond from base of skull spreading to shoulders, tapering down to mid-back
      "M 110 68 C 100 70 92 78 86 88 L 78 96 C 88 100 100 102 110 102 C 120 102 132 100 142 96 L 134 88 C 128 78 120 70 110 68 Z " +
      "M 86 96 C 92 110 100 124 110 130 C 120 124 128 110 134 96 L 110 102 Z",
  },
  {
    id: "shoulders",
    name: "Deltoids (rear)",
    d:
      "M 78 96 C 64 100 56 112 54 130 C 62 132 72 130 78 124 C 84 116 84 104 80 96 Z " +
      "M 142 96 C 156 100 164 112 166 130 C 158 132 148 130 142 124 C 136 116 136 104 140 96 Z",
  },
  {
    id: "lats",
    name: "Latissimus Dorsi",
    d:
      // Big V from armpits down to lower back
      "M 78 110 C 76 130 76 156 82 178 C 88 188 100 192 110 188 L 110 134 C 100 124 88 116 78 110 Z " +
      "M 142 110 C 144 130 144 156 138 178 C 132 188 120 192 110 188 L 110 134 C 120 124 132 116 142 110 Z",
  },
  {
    id: "lower_back",
    name: "Lower Back",
    d:
      // Erector spinae — two columns lower back
      "M 102 188 L 108 188 L 108 220 L 102 220 Z " +
      "M 112 188 L 118 188 L 118 220 L 112 220 Z",
  },
  {
    id: "triceps",
    name: "Triceps",
    d:
      "M 50 128 C 44 138 40 156 44 174 C 52 174 60 168 62 160 C 64 148 62 134 58 126 Z " +
      "M 170 128 C 176 138 180 156 176 174 C 168 174 160 168 158 160 C 156 148 158 134 162 126 Z",
  },
  {
    id: "forearms",
    name: "Forearms",
    d:
      "M 38 178 C 34 192 32 214 36 232 C 44 234 52 228 54 220 C 56 204 52 188 48 178 Z " +
      "M 182 178 C 186 192 188 214 184 232 C 176 234 168 228 166 220 C 164 204 168 188 172 178 Z",
  },
  {
    id: "glutes",
    name: "Glutes",
    d:
      "M 80 222 C 76 240 84 258 100 260 C 108 260 110 252 110 240 L 110 224 C 100 222 90 222 80 222 Z " +
      "M 140 222 C 144 240 136 258 120 260 C 112 260 110 252 110 240 L 110 224 C 120 222 130 222 140 222 Z",
  },
  {
    id: "hamstrings",
    name: "Hamstrings",
    d:
      // Back of thigh — dual heads per leg
      "M 84 268 C 80 290 78 314 84 330 C 92 330 98 322 98 312 C 98 296 94 280 90 268 Z " +
      "M 100 268 C 100 290 100 314 100 330 L 96 330 C 96 314 96 290 100 268 Z " +
      "M 136 268 C 140 290 142 314 136 330 C 128 330 122 322 122 312 C 122 296 126 280 130 268 Z " +
      "M 120 268 C 120 290 120 314 120 330 L 124 330 C 124 314 124 290 120 268 Z",
  },
  {
    id: "calves",
    name: "Calves",
    d:
      // Gastrocnemius — heart-shaped two-headed muscle on each calf
      "M 84 344 C 78 360 76 380 80 396 C 88 398 96 392 98 382 C 100 372 96 356 92 344 Z " +
      "M 100 344 C 100 360 100 380 96 396 L 92 396 C 92 380 92 360 96 344 Z " +
      "M 136 344 C 142 360 144 380 140 396 C 132 398 124 392 122 382 C 120 372 124 356 128 344 Z " +
      "M 120 344 C 120 360 120 380 124 396 L 128 396 C 128 380 128 360 124 344 Z",
  },
];

const BODY_FRONT_PATH =
  // Head + neck + torso + arms + legs as one closed silhouette
  "M 110 30 C 96 30 86 42 86 56 C 86 64 90 70 94 74 L 94 82 C 86 84 80 88 76 90 " +
  "C 64 92 54 100 50 116 C 46 132 44 154 44 170 C 44 184 40 200 36 218 C 34 232 32 248 32 256 " +
  "C 32 262 36 264 40 262 C 46 256 50 244 54 226 C 54 250 58 280 62 304 L 70 304 C 76 296 78 280 78 260 " +
  "C 78 240 80 218 80 198 C 84 220 86 250 86 280 C 86 310 86 360 86 410 C 86 430 102 430 102 410 " +
  "C 102 360 102 320 104 290 C 106 318 108 360 108 410 C 108 432 116 432 116 412 C 118 360 118 320 118 290 " +
  "C 120 320 120 360 120 410 C 120 430 134 430 134 410 C 134 360 136 312 138 280 C 140 250 140 220 142 198 " +
  "C 144 218 144 240 144 260 C 144 280 146 296 152 304 L 160 304 C 164 280 168 250 168 226 " +
  "C 172 244 178 256 184 262 C 188 264 192 262 190 256 C 190 248 188 232 186 218 C 182 200 178 184 178 170 " +
  "C 178 154 176 132 172 116 C 168 100 158 92 146 90 C 142 88 136 84 128 82 L 128 74 " +
  "C 132 70 136 64 136 56 C 136 42 124 30 110 30 Z";

const BODY_BACK_PATH = BODY_FRONT_PATH;

export function BodyDiagram({ activeMuscleId, muscleStats = {}, interactive = true, className }: BodyDiagramProps) {
  const [, setLocation] = useLocation();
  const [view, setView] = useState<"front" | "back">("front");
  const [hoveredMuscle, setHoveredMuscle] = useState<string | null>(null);

  const muscles = view === "front" ? FRONT_MUSCLES : BACK_MUSCLES;
  const bodyPath = view === "front" ? BODY_FRONT_PATH : BODY_BACK_PATH;

  const handleMuscleClick = (id: string) => {
    if (!interactive) return;
    setLocation(`/muscle/${id}`);
  };

  const getMuscleIntensity = (count: number) => {
    if (count === 0) return 0;
    if (count < 3) return 0.45;
    if (count < 10) return 0.75;
    return 1;
  };

  return (
    <div className={cn("relative flex flex-col items-center", className)}>
      {interactive && (
        <div className="absolute top-0 right-0 z-10 flex gap-1 bg-background/80 p-1 rounded-lg backdrop-blur border border-border">
          <button
            type="button"
            className={cn(
              "px-3 py-1 text-xs font-medium rounded-md transition-colors",
              view === "front" ? "bg-primary text-primary-foreground" : "hover:bg-muted text-muted-foreground",
            )}
            onClick={() => setView("front")}
          >
            Front
          </button>
          <button
            type="button"
            className={cn(
              "px-3 py-1 text-xs font-medium rounded-md transition-colors",
              view === "back" ? "bg-primary text-primary-foreground" : "hover:bg-muted text-muted-foreground",
            )}
            onClick={() => setView("back")}
          >
            Back
          </button>
        </div>
      )}

      <TooltipProvider>
        <svg
          viewBox="0 0 220 460"
          className="w-full max-w-[420px] h-auto"
          style={{ filter: "drop-shadow(0 0 24px rgba(255, 90, 30, 0.08))" }}
        >
          <defs>
            <radialGradient id="body-fill" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="hsl(var(--card))" stopOpacity="1" />
              <stop offset="100%" stopColor="hsl(var(--background))" stopOpacity="1" />
            </radialGradient>

            <radialGradient id="muscle-base" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="hsl(15 65% 28%)" />
              <stop offset="100%" stopColor="hsl(12 55% 18%)" />
            </radialGradient>

            <linearGradient id="muscle-active" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="1" />
              <stop offset="100%" stopColor="hsl(15 90% 45%)" stopOpacity="1" />
            </linearGradient>

            <filter id="muscle-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter id="inner-shadow">
              <feGaussianBlur in="SourceAlpha" stdDeviation="1.5" />
              <feOffset dx="0" dy="1" result="offsetblur" />
              <feFlood floodColor="#000" floodOpacity="0.4" />
              <feComposite in2="offsetblur" operator="in" />
              <feComposite in2="SourceGraphic" operator="over" />
            </filter>
          </defs>

          {/* Body silhouette */}
          <path
            d={bodyPath}
            fill="url(#body-fill)"
            stroke="hsl(var(--border))"
            strokeWidth="1"
            strokeLinejoin="round"
          />

          {/* Muscles */}
          {muscles.map((muscle) => {
            const stats = muscleStats[muscle.id];
            const prCount = stats?.prCount ?? 0;
            const intensity = getMuscleIntensity(prCount);
            const isHovered = hoveredMuscle === muscle.id;
            const isActive = activeMuscleId === muscle.id;
            const isHighlighted = isHovered || isActive;

            // Base muscles (resting tone) always visible in muted red; tracked muscles glow primary
            const baseFill = "url(#muscle-base)";
            const trackedFill = `hsl(var(--primary) / ${0.35 + intensity * 0.55})`;

            const fill = isHighlighted
              ? "url(#muscle-active)"
              : prCount > 0
                ? trackedFill
                : baseFill;

            return (
              <Tooltip key={muscle.id} delayDuration={0}>
                <TooltipTrigger asChild>
                  <path
                    d={muscle.d}
                    className={cn(
                      "transition-all duration-200",
                      interactive && "cursor-pointer",
                    )}
                    fill={fill}
                    stroke={isHighlighted ? "hsl(var(--primary))" : "hsl(0 0% 0% / 0.35)"}
                    strokeWidth={isHighlighted ? 1.2 : 0.5}
                    fillRule="evenodd"
                    filter={isHighlighted ? "url(#muscle-glow)" : "url(#inner-shadow)"}
                    onMouseEnter={() => setHoveredMuscle(muscle.id)}
                    onMouseLeave={() => setHoveredMuscle(null)}
                    onClick={() => handleMuscleClick(muscle.id)}
                  />
                </TooltipTrigger>
                {interactive && (
                  <TooltipContent className="border-primary/30 bg-card text-card-foreground">
                    <p className="font-bold text-primary">{muscle.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {prCount} PR{prCount !== 1 ? "s" : ""}
                    </p>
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
