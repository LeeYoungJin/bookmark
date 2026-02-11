"use client";

import { ExternalLink, Trash2, Edit2, GripVertical, Star, Clock, BookOpen, CheckCircle2, Share2, Youtube, Twitter, Instagram, Facebook, MessageSquare, Globe } from "lucide-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { type AppItem, type BookmarkItem, type SocialItem } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface BookmarkCardProps {
  item: AppItem;
  onDelete: (id: string) => void;
  onEdit: (item: AppItem) => void;
}

export function BookmarkCard({ item, onDelete, onEdit }: BookmarkCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id! });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : "auto",
    opacity: isDragging ? 0.5 : 1,
  };

  const domain = new URL(item.url).hostname;
  const isSNS = item.category === "sns";
  
  // Favicon Logic
  const getFavicon = () => {
    if (item.category === "bookmark" && item.logoUrl) return item.logoUrl;
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
  };
  const faviconUrl = getFavicon();

  // SNS Specific Logic
  const SourceIcon = isSNS ? {
    twitter: Twitter,
    youtube: Youtube,
    instagram: Instagram,
    threads: MessageSquare,
    facebook: Facebook,
    etc: Share2,
  }[(item as SocialItem).source || "etc"] : Globe;

  const StatusIcon = isSNS ? {
    unread: Clock,
    reading: BookOpen,
    finished: CheckCircle2,
    done: CheckCircle2,
  }[(item as SocialItem).status || "unread"] : null;

  const statusLabel = isSNS ? {
    unread: "대기",
    reading: "읽는 중",
    finished: "완료",
    done: "완료",
  }[(item as SocialItem).status || "unread"] : null;

  const getProxiedImageUrl = (url: string) => {
    if (!url) return "";
    return `https://images.weserv.nl/?url=${encodeURIComponent(url)}&default=ssl:raw.githubusercontent.com/weserv/images/master/test/small.png`;
  };

  // --- SNS Curation Card (Large/340px) ---
  if (isSNS) {
    const snsItem = item as SocialItem;
    const displayImageUrl = snsItem.imageUrl ? getProxiedImageUrl(snsItem.imageUrl) : "";

    return (
      <Card 
        ref={setNodeRef}
        style={style}
        className="group relative flex h-[360px] flex-col overflow-hidden border border-border/80 bg-card/95 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl"
      >
        <div {...attributes} {...listeners} className="absolute left-2 top-2 z-40 cursor-grab rounded-md bg-background/85 p-1 text-muted-foreground opacity-0 shadow-sm backdrop-blur-sm transition-opacity group-hover:opacity-100 hover:text-foreground active:cursor-grabbing">
          <GripVertical className="h-4 w-4" />
        </div>

        <div className="relative z-10 h-40 w-full shrink-0 overflow-hidden bg-muted">
          {displayImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={displayImageUrl} alt="커버" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" crossOrigin="anonymous" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/15 via-muted to-accent/40">
              <SourceIcon className="h-11 w-11 text-primary/40" />
            </div>
          )}
          <Badge className="absolute right-2 top-2 z-30 flex items-center gap-1 border border-border/80 bg-background/90 px-2 py-0.5 text-[10px] font-medium text-foreground backdrop-blur-sm">
            {StatusIcon && <StatusIcon className="h-3 w-3 text-primary" />}
            {statusLabel}
          </Badge>
          <div className="absolute left-9 top-2 z-30 rounded-lg border border-border/80 bg-background/90 p-1.5 shadow-sm backdrop-blur-sm">
            <SourceIcon className="h-3.5 w-3.5 text-primary" />
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-2.5 overflow-hidden p-4">
          <div className="flex items-center gap-1.5 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={faviconUrl} alt={snsItem.title} className="h-3 w-3 object-contain shrink-0" onError={(e) => { (e.target as HTMLImageElement).src = `https://www.google.com/s2/favicons?domain=${domain}&sz=128`; }} />
            <p className="truncate text-xs font-medium capitalize text-muted-foreground">{snsItem.source}</p>
          </div>
          <CardTitle className="min-h-[2.8em] line-clamp-2 text-base font-semibold leading-snug transition-colors group-hover:text-primary">{snsItem.title}</CardTitle>
          <div className="mt-1 min-h-0 flex-1 overflow-hidden">
            {(snsItem.memo || snsItem.description) ? (
              <p className="line-clamp-3 rounded-r-lg border-l-2 border-primary/30 bg-primary/5 py-1.5 pl-2.5 text-sm text-muted-foreground">
                {snsItem.memo || snsItem.description}
              </p>
            ) : (
                <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-border/70"><p className="text-xs text-muted-foreground/60">메모가 없습니다</p></div>
            )}
          </div>
          <div className="mt-auto flex items-center justify-between pt-2">
            <div className="flex max-w-[72%] flex-wrap gap-1">
              {snsItem.tags?.slice(0, 2).map(tag => (
                <span key={tag} className="rounded bg-primary/8 px-2 py-0.5 text-[11px] font-medium text-primary/85">#{tag}</span>
              ))}
            </div>
            {snsItem.rating > 0 && (
              <div className="flex items-center gap-1 rounded bg-amber-500/10 px-2 py-0.5 text-amber-500"><Star className="h-3 w-3 fill-current" /><span className="text-xs font-semibold">{snsItem.rating}</span></div>
            )}
          </div>
        </div>

        <CardFooter className="shrink-0 border-t border-border/70 bg-muted/25 p-2.5">
          <div className="flex gap-0.5">
            <Button variant="ghost" size="sm" className="h-8 w-8 rounded-lg p-0 text-destructive hover:bg-destructive/10" onClick={() => snsItem.id && onDelete(snsItem.id)} title="삭제"><Trash2 className="h-3.5 w-3.5" /></Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 rounded-lg p-0" onClick={() => onEdit(snsItem)} title="수정"><Edit2 className="h-3.5 w-3.5" /></Button>
          </div>
          <Button variant="default" size="sm" className="h-8 rounded-full px-4 text-xs font-semibold shadow-sm" asChild>
            <a href={snsItem.url} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-1.5 h-3 w-3" />방문</a>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  // --- Bookmark Card (Compact/140px) ---
  const bookmarkItem = item as BookmarkItem;
  return (
    <Card 
      ref={setNodeRef}
      style={style}
      className="group relative flex h-[158px] flex-col overflow-hidden border border-border/80 bg-card/95 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div {...attributes} {...listeners} className="absolute left-2 top-2 z-20 cursor-grab rounded-md bg-background/80 p-1 text-muted-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100 hover:text-foreground active:cursor-grabbing">
        <GripVertical className="h-4 w-4" />
      </div>

      <CardHeader className="flex flex-col items-center gap-2 space-y-0 p-4 pb-3 transition-opacity group-hover:opacity-20">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-background shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={faviconUrl} alt={bookmarkItem.title} className="max-h-10 max-w-[80%] opacity-100 transition-all object-contain drop-shadow-md" onError={(e) => { (e.target as HTMLImageElement).src = `https://www.google.com/s2/favicons?domain=${domain}&sz=128`; }} />
        </div>
        <div className="w-full overflow-hidden text-center">
          <CardTitle className="truncate text-sm font-semibold tracking-tight text-foreground/90">{bookmarkItem.title}</CardTitle>
          <p className="flex items-center justify-center gap-1 truncate text-xs text-muted-foreground">
            <Globe className="h-2 w-2" />
            {domain}
          </p>
        </div>
      </CardHeader>

      {bookmarkItem.memo && (
        <div className="absolute right-2 top-2 px-1 opacity-0 transition-opacity group-hover:opacity-100">
           <Badge variant="outline" className="border-primary/20 bg-primary/5 px-2 py-0 text-[10px] font-medium">메모</Badge>
        </div>
      )}

      <CardFooter className="absolute inset-x-0 bottom-0 z-10 flex translate-y-2 items-center justify-between gap-1 border-t border-border/70 bg-background/95 p-2 opacity-0 backdrop-blur-md transition-all group-hover:translate-y-0 group-hover:opacity-100">
        <div className="flex items-center gap-0.5">
          <Button variant="ghost" size="sm" className="h-8 w-8 rounded-lg p-0 text-destructive hover:bg-destructive/10" onClick={() => bookmarkItem.id && onDelete(bookmarkItem.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
          <Button variant="ghost" size="sm" className="h-8 w-8 rounded-lg p-0" onClick={() => onEdit(bookmarkItem)}><Edit2 className="h-3.5 w-3.5" /></Button>
        </div>
        <Button variant="secondary" size="sm" className="h-8 rounded-full border-none px-3 text-xs font-medium text-primary hover:bg-primary/10" asChild>
          <a href={bookmarkItem.url} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-1 h-3 w-3" />열기</a>
        </Button>
      </CardFooter>
    </Card>
  );
}
