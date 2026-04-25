export interface MuscleSeed {
  id: string;
  name: string;
  group: "upper" | "lower" | "core";
  side: "front" | "back" | "both";
}

export const MUSCLE_SEED: MuscleSeed[] = [
  { id: "chest", name: "Chest", group: "upper", side: "front" },
  { id: "shoulders", name: "Shoulders", group: "upper", side: "both" },
  { id: "biceps", name: "Biceps", group: "upper", side: "front" },
  { id: "forearms", name: "Forearms", group: "upper", side: "both" },
  { id: "abs", name: "Abs", group: "core", side: "front" },
  { id: "obliques", name: "Obliques", group: "core", side: "front" },
  { id: "quads", name: "Quads", group: "lower", side: "front" },
  { id: "calves", name: "Calves", group: "lower", side: "both" },
  { id: "traps", name: "Traps", group: "upper", side: "back" },
  { id: "lats", name: "Lats", group: "upper", side: "back" },
  { id: "triceps", name: "Triceps", group: "upper", side: "back" },
  { id: "glutes", name: "Glutes", group: "lower", side: "back" },
  { id: "hamstrings", name: "Hamstrings", group: "lower", side: "back" },
  { id: "lower_back", name: "Lower Back", group: "core", side: "back" },
];
