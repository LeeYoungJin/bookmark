"use client";

import { useEffect, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Sparkles, Globe, Share2 } from "lucide-react";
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
import { bookmarkSchema, socialSchema, type BookmarkItem, type SocialItem, type AppItem, type Group, type RootCategory } from "@/lib/types";
import { detectSource, fetchMetadata, normalizeUrl } from "@/lib/metadata";
import { toast } from "sonner";

interface AddBookmarkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (item: AppItem) => void;
  groups: Group[];
  defaultGroupId: string;
  rootCategory: RootCategory;
}

type BookmarkFormValues = Omit<BookmarkItem, "id" | "createdAt">;
type SocialFormValues = Omit<SocialItem, "id" | "createdAt">;
type AddFormValues = BookmarkFormValues | SocialFormValues;

export function AddBookmarkDialog({ 
  open, 
  onOpenChange, 
  onAdd, 
  groups,
  defaultGroupId,
  rootCategory
}: AddBookmarkDialogProps) {
  const [isFetching, setIsFetching] = useState(false);

  const resolver = zodResolver(
    rootCategory === "bookmark" ? bookmarkSchema : socialSchema,
  ) as Resolver<AddFormValues>;

  const form = useForm<AddFormValues>({
    resolver,
    defaultValues: rootCategory === 'bookmark' ? {
      category: "bookmark",
      groupId: defaultGroupId,
      title: "",
      url: "",
      logoUrl: "",
      memo: "",
    } : {
      category: "sns",
      groupId: defaultGroupId,
      title: "",
      url: "",
      description: "",
      imageUrl: "",
      source: "etc",
      status: "unread",
      tags: [],
      rating: 0,
      memo: "",
    },
  });

  useEffect(() => {
    if (open) {
      form.reset(rootCategory === 'bookmark' ? {
        category: "bookmark",
        groupId: defaultGroupId,
        title: "",
        url: "",
        logoUrl: "",
        memo: "",
      } : {
        category: "sns",
        groupId: defaultGroupId,
        title: "",
        url: "",
        description: "",
        imageUrl: "",
        source: "etc",
        status: "unread",
        tags: [],
        rating: 0,
        memo: "",
      });
    }
  }, [open, defaultGroupId, rootCategory, form]);

  const handleAutoFetch = async (sourceUrl?: string) => {
    const rawUrl = sourceUrl ?? form.getValues("url");
    const url = normalizeUrl(rawUrl);
    if (!url || !url.startsWith("http")) return;
    if (url !== rawUrl) {
      form.setValue("url", url, { shouldDirty: true, shouldValidate: true });
    }

    setIsFetching(true);
    try {
      // 1. Detect source automatically
      const source = detectSource(url);
      form.setValue("source", source);

      // 2. Fetch rich metadata (OpenGraph)
      const meta = await fetchMetadata(url);
      
      if (meta.title) form.setValue("title", meta.title);
      if (meta.description) form.setValue("description", meta.description);
      if (meta.imageUrl) form.setValue("imageUrl", meta.imageUrl);
      
      // 3. Set a default memo based on description if empty
      if (meta.description && !form.getValues("memo")) {
        form.setValue("memo", `[Summary]: ${meta.description.substring(0, 100)}...`);
      }

      if (meta.title || meta.imageUrl) {
        toast.success("콘텐츠 정보를 불러왔습니다");
      } else {
        toast.info("링크는 확인했지만 사이트 제한으로 메타데이터를 가져오지 못했습니다");
      }
    } catch (error) {
      console.warn("Auto-fetch fallback:", error);
      toast.info("자동 메타데이터 추출이 제한되어 직접 입력이 필요합니다");
    } finally {
      setIsFetching(false);
    }
  };

  const handleUrlBlur = async () => {
    const rawUrl = form.getValues("url");
    const normalizedUrl = normalizeUrl(rawUrl);

    if (normalizedUrl && normalizedUrl !== rawUrl) {
      form.setValue("url", normalizedUrl, { shouldDirty: true, shouldValidate: true });
    }

    if (rootCategory === "sns") {
      await handleAutoFetch(normalizedUrl || rawUrl);
    }
  };

  const onSubmit = (values: AddFormValues) => {
    onAdd({
      ...values,
      id: crypto.randomUUID(),
      createdAt: Date.now(),
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border border-border/70 bg-card/95 shadow-2xl sm:max-w-[640px]">
        <DialogHeader>
          <div className="flex items-center gap-3">
             <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/12 text-primary shadow-inner">
                 {rootCategory === 'bookmark' ? <Globe className="h-5 w-5" /> : <Share2 className="h-5 w-5" />}
              </div>
             <DialogTitle className="text-2xl font-semibold tracking-tight">
               {rootCategory === 'bookmark' ? '북마크 추가' : '소셜 큐레이션 추가'}
             </DialogTitle>
           </div>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-4">
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center justify-between text-sm font-medium text-foreground/90">
                      콘텐츠 URL
                      {rootCategory === 'sns' && (
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => {
                            void handleAutoFetch();
                          }}
                          disabled={isFetching}
                          className="h-7 rounded-full px-2.5 text-[11px] font-medium text-primary hover:bg-primary/10"
                        >
                          {isFetching ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Sparkles className="h-3 w-3 mr-1 text-amber-500" />}
                          자동 추출
                        </Button>
                      )}
                    </FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="링크를 붙여넣어 주세요" 
                        className="h-12 rounded-xl border-border/70 bg-background text-sm shadow-inner shadow-black/5 focus-visible:ring-primary" 
                        {...field} 
                        onBlur={handleUrlBlur}
                      />
                    </FormControl>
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
                    <FormControl><Input placeholder="제목을 입력해 주세요" className="h-11 rounded-xl border-border/70 bg-background text-sm" {...field} /></FormControl>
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
                      <FormControl><Input placeholder="직접 사용할 파비콘 링크" className="h-11 rounded-xl border-border/70 bg-background text-sm" {...field} /></FormControl>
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
                        <FormLabel className="text-sm font-medium text-foreground/90">소셜 설명</FormLabel>
                        <FormControl><Textarea placeholder="메타 설명을 입력해 주세요" className="h-24 resize-none rounded-xl border-border/70 bg-background text-sm" {...field} /></FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="imageUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-foreground/90">커버 이미지 URL</FormLabel>
                        <FormControl><Input placeholder="미리보기 이미지 링크" className="h-11 rounded-xl border-border/70 bg-background text-sm" {...field} /></FormControl>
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
                    <FormControl><Textarea placeholder="저장 이유나 메모를 입력해 주세요" className="h-28 resize-none rounded-2xl border border-primary/20 bg-primary/5 text-sm focus-visible:ring-primary" {...field} /></FormControl>
                  </FormItem>
                )}
              />

              {rootCategory === 'sns' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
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
                  <FormField control={form.control} name="groupId" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-medium text-muted-foreground">그룹</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger className="h-10 rounded-xl border-border/70 bg-background text-sm"><SelectValue /></SelectTrigger></FormControl><SelectContent>{groups.map((group) => (<SelectItem key={group.id} value={group.id}>{group.name}</SelectItem>))}</SelectContent></Select>
                    </FormItem>
                  )} />
                </div>
              )}

              {rootCategory === 'bookmark' && (
                <FormField control={form.control} name="groupId" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-foreground/90">그룹</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger className="h-12 rounded-xl border-border/70 bg-background text-sm"><SelectValue /></SelectTrigger></FormControl><SelectContent>{groups.map((group) => (<SelectItem key={group.id} value={group.id}>{group.name}</SelectItem>))}</SelectContent></Select>
                  </FormItem>
                )} />
              )}
            </div>

            <div className="flex justify-end gap-3 border-t border-border/70 pt-6">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} className="rounded-full px-4 font-medium">취소</Button>
              <Button type="submit" className="rounded-full px-8 text-sm font-semibold shadow-lg shadow-primary/20">저장</Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
