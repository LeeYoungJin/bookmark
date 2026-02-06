"use client";

import { ExternalLink, Trash2, Edit2, GripVertical } from "lucide-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Bookmark } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

interface BookmarkCardProps {
  bookmark: Bookmark;
  onDelete: (id: string) => void;
  onEdit: (bookmark: Bookmark) => void;
}

export function BookmarkCard({ bookmark, onDelete, onEdit }: BookmarkCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: bookmark.id! });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : "auto",
    opacity: isDragging ? 0.5 : 1,
  };

  const domain = new URL(bookmark.url).hostname;
  const faviconUrl = bookmark.logoUrl || `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;

  return (
    <Card 
      ref={setNodeRef}
      style={style}
      className="group relative overflow-hidden transition-all hover:shadow-md hover:bg-muted/30 h-[120px]"
    >
      <div 
        {...attributes} 
        {...listeners}
        className="absolute left-1 top-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity p-1 text-muted-foreground hover:text-foreground z-20"
      >
        <GripVertical className="h-4 w-4" />
      </div>
      <CardHeader className="flex flex-col items-center gap-2 space-y-0 pl-7 pr-4 pt-4 pb-2 transition-opacity group-hover:opacity-20">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={faviconUrl}
            alt={bookmark.title}
            className="h-6 w-6 object-contain"
            onError={(e) => {
              (e.target as HTMLImageElement).src = `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
            }}
          />
        </div>
        <div className="w-full overflow-hidden text-center">
          <CardTitle className="truncate text-sm font-semibold">{bookmark.title}</CardTitle>
          <p className="truncate text-[10px] text-muted-foreground">{domain}</p>
        </div>
      </CardHeader>
      <CardFooter className="absolute inset-x-0 bottom-0 flex justify-between items-center gap-1 bg-background/90 p-1.5 opacity-0 transition-all transform translate-y-2 group-hover:translate-y-0 group-hover:opacity-100 backdrop-blur-md z-10 border-t">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 text-destructive hover:bg-destructive/20 hover:text-destructive border border-transparent hover:border-destructive/30"
            onClick={() => bookmark.id && onDelete(bookmark.id)}
            title="삭제"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 text-primary hover:bg-primary/20 hover:text-primary border border-transparent hover:border-primary/30"
            onClick={() => onEdit(bookmark)}
            title="수정"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </Button>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-blue-600 hover:bg-blue-600/20 hover:text-blue-700 border border-transparent hover:border-blue-600/30 text-[11px] font-medium"
          asChild
        >
          <a href={bookmark.url} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="mr-1 h-3 w-3" />
            이동
          </a>
        </Button>
      </CardFooter>
    </Card>
  );
}
