"use client";

import { useEffect, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Wand2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { bookmarkSchema, socialSchema, type AppItem, type BookmarkItem, type Group, type SocialItem } from "@/lib/types";
import { detectSource, fetchMetadata, normalizeUrl } from "@/lib/metadata";

interface EditBookmarkDialogProps {
  item: AppItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (item: AppItem) => void;
  groups: Group[];
}

type BookmarkFormValues = Omit<BookmarkItem, "id" | "createdAt">;
type SocialFormValues = Omit<SocialItem, "id" | "createdAt">;
type EditFormValues = BookmarkFormValues | SocialFormValues;

export function EditBookmarkDialog({
  item,
  open,
  onOpenChange,
  onSave,
  groups,
} : EditBookmarkDialogProps) {
  const [isFetching, setIsFetching] = useState(false);
  const rootCategory = item?.category || 'bookmark';

  const resolver = zodResolver(
    rootCategory === "bookmark" ? bookmarkSchema : socialSchema,
  ) as Resolver<EditFormValues>;

  const form = useForm<EditFormValues>({
    resolver,
  });

  useEffect(() => {
    if (item) {
      if (item.category === "bookmark") {
        form.reset({
          category: "bookmark",
          groupId: item.groupId,
          title: item.title,
          url: item.url,
          logoUrl: item.logoUrl || "",
          memo: item.memo || "",
        });
      } else {
        form.reset({
          category: "sns",
          groupId: item.groupId,
          title: item.title,
          url: item.url,
          description: item.description || "",
          imageUrl: item.imageUrl || "",
          source: item.source,
          status: item.status,
          tags: item.tags || [],
          rating: item.rating ?? 0,
          memo: item.memo || "",
        });
      }
    }
  }, [item, form]);

  const handleUrlBlur = async () => {
    const rawUrl = form.getValues("url");
    const normalizedUrl = normalizeUrl(rawUrl);
    if (normalizedUrl && normalizedUrl !== rawUrl) {
      form.setValue("url", normalizedUrl, { shouldDirty: true, shouldValidate: true });
    }

    if (rootCategory !== "sns") return;

    const url = normalizedUrl || rawUrl;
    if (!url || !url.startsWith("http")) return;

    setIsFetching(true);
    try {
      const source = detectSource(url);
      form.setValue("source", source);

      const meta = await fetchMetadata(url);
      if (meta.title) form.setValue("title", meta.title);
      if (meta.description) form.setValue("description", meta.description);
      if (meta.imageUrl) form.setValue("imageUrl", meta.imageUrl);
    } finally {
      setIsFetching(false);
    }
  };

  const onSubmit = (values: EditFormValues) => {
    if (item) {
      onSave({ ...item, ...values });
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border border-border/70 bg-card/95 shadow-2xl sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-semibold tracking-tight">항목 수정</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-4">
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-foreground/90">URL</FormLabel>
                    <div className="relative">
                      <FormControl>
                        <Input placeholder="https://..." className="h-12 rounded-xl border-border/70 bg-background pr-10 text-sm" {...field} onBlur={handleUrlBlur} />
                      </FormControl>
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        {isFetching ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : <Wand2 className="h-4 w-4 text-muted-foreground" />}
                      </div>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-foreground/90">제목</FormLabel>
                    <FormControl><Input className="h-11 rounded-xl border-border/70 bg-background text-sm" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {rootCategory === 'bookmark' ? (
                <FormField
                  control={form.control}
                  name="logoUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-foreground/90">아이콘 URL (선택)</FormLabel>
                      <FormControl><Input className="h-11 rounded-xl border-border/70 bg-background text-sm" {...field} /></FormControl>
                    </FormItem>
                  )}
                />
              ) : (
                <>
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-foreground/90">설명</FormLabel>
                        <FormControl><Textarea className="h-24 resize-none rounded-xl border-border/70 bg-background text-sm" {...field} /></FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="imageUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-foreground/90">커버 이미지 URL</FormLabel>
                        <FormControl><Input className="h-11 rounded-xl border-border/70 bg-background text-sm" {...field} /></FormControl>
                      </FormItem>
                    )}
                  />
                </>
              )}

              <FormField
                control={form.control}
                name="memo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-foreground/90">메모</FormLabel>
                    <FormControl><Textarea className="h-24 resize-none rounded-2xl border border-primary/20 bg-primary/5 text-sm" {...field} /></FormControl>
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {rootCategory === 'sns' && (
                  <>
                    <FormField control={form.control} name="source" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-muted-foreground">출처</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger className="h-10 rounded-xl border-border/70 bg-background text-sm"><SelectValue /></SelectTrigger></FormControl><SelectContent>{["twitter", "youtube", "instagram", "threads", "facebook", "etc"].map(s => (<SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>))}</SelectContent></Select>
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="status" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-muted-foreground">상태</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger className="h-10 rounded-xl border-border/70 bg-background text-sm"><SelectValue /></SelectTrigger></FormControl><SelectContent><SelectItem value="unread">대기</SelectItem><SelectItem value="reading">읽는 중</SelectItem><SelectItem value="finished">완료</SelectItem><SelectItem value="done">완료</SelectItem></SelectContent></Select>
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="rating" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-muted-foreground">평점</FormLabel>
                        <FormControl><Input type="number" min="0" max="5" className="h-10 rounded-xl border-border/70 bg-background text-sm" {...field} onChange={e => field.onChange(parseInt(e.target.value) || 0)} /></FormControl>
                      </FormItem>
                    )} />
                  </>
                )}
                <FormField control={form.control} name="groupId" render={({ field }) => (
                  <FormItem>
                      <FormLabel className={rootCategory === 'sns' ? "text-xs font-medium text-muted-foreground" : "text-sm font-medium text-foreground/90"}>그룹</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger className={rootCategory === 'sns' ? "h-10 rounded-xl border-border/70 bg-background text-sm" : "h-11 rounded-xl border-border/70 bg-background text-sm"}><SelectValue /></SelectTrigger></FormControl><SelectContent>{groups.filter(g => g.rootCategory === rootCategory).map((group) => (<SelectItem key={group.id} value={group.id}>{group.name}</SelectItem>))}</SelectContent></Select>
                  </FormItem>
                )} />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-border/70 pt-6">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} className="rounded-full px-4 font-medium">취소</Button>
              <Button type="submit" className="rounded-full px-8 text-sm font-semibold shadow-lg shadow-primary/20">수정 저장</Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
