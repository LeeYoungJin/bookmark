"use client";

import { Plus } from "lucide-react";
import { Card } from "@/components/ui/card";

interface AddBookmarkCardProps {
  onClick: () => void;
}

export function AddBookmarkCard({ onClick }: AddBookmarkCardProps) {
  return (
    <Card
      onClick={onClick}
      className="group flex h-[120px] cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed border-muted transition-all hover:border-primary/50 hover:bg-muted/50"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted transition-colors group-hover:bg-primary/10 group-hover:text-primary">
        <Plus className="h-6 w-6" />
      </div>
      <span className="text-xs font-medium text-muted-foreground transition-colors group-hover:text-primary">
        북마크 추가
      </span>
    </Card>
  );
}
