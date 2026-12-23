import { motion } from "motion/react";
import { Scissors } from "lucide-react";

import type { PageFormat, ShapeMode, SheetSettings, SpacingMode } from "@/lib/sheet";
import { cn } from "@/lib/utils";

type Option<T> = { value: T; label: string };

function Segment<T extends string | number>({
  label,
  value,
  options,
  onChange,
  groupId,
}: {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (v: T) => void;
  groupId: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="hidden text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground lg:inline">
        {label}
      </span>
      <div className="flex items-center gap-0.5 rounded-full bg-muted p-0.5">
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={String(opt.value)}
              onClick={() => onChange(opt.value)}
              aria-pressed={active}
              className={cn(
                "relative rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {active && (
                <motion.span
                  layoutId={`seg-${groupId}`}
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-full bg-primary"
                />
              )}
              <span className="relative z-10 whitespace-nowrap">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ControlBar({
  settings,
  onChange,
}: {
  settings: SheetSettings;
  onChange: (patch: Partial<SheetSettings>) => void;
}) {
  return (
    <div className="glass-pill flex flex-wrap items-center justify-center gap-x-5 gap-y-3 rounded-[26px] px-4 py-3">
      <Segment<PageFormat>
        groupId="format"
        label="Hoja"
        value={settings.format}
        onChange={(v) => onChange({ format: v })}
        options={[
          { value: "a4", label: "A4" },
          { value: "letter", label: "Letter" },
        ]}
      />
      <Segment<number>
        groupId="cols"
        label="Columnas"
        value={settings.columns}
        onChange={(v) => onChange({ columns: v })}
        options={[2, 3, 4, 6].map((n) => ({ value: n, label: String(n) }))}
      />
      <Segment<ShapeMode>
        groupId="shape"
        label="Forma"
        value={settings.shape}
        onChange={(v) => onChange({ shape: v })}
        options={[
          { value: "original", label: "Original" },
          { value: "polaroid", label: "Polaroid" },
          { value: "square", label: "Cuadrada" },
          { value: "rounded", label: "Redondeada" },
        ]}
      />
      <Segment<SpacingMode>
        groupId="spacing"
        label="Espaciado"
        value={settings.spacing}
        onChange={(v) => onChange({ spacing: v })}
        options={[
          { value: "tight", label: "Compacto" },
          { value: "comfortable", label: "Cómodo" },
          { value: "spacious", label: "Amplio" },
        ]}
      />
      <button
        onClick={() => onChange({ cutLines: !settings.cutLines })}
        aria-pressed={settings.cutLines}
        className={cn(
          "flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
          settings.cutLines
            ? "bg-accent text-accent-foreground"
            : "bg-muted text-muted-foreground hover:text-foreground",
        )}
      >
        <Scissors className="size-3.5" />
        Líneas de corte
      </button>
    </div>
  );
}

