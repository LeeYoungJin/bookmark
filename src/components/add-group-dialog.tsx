"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FolderPlus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { type RootCategory } from "@/lib/types";

interface AddGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (name: string, root: RootCategory) => void;
  rootCategory: RootCategory;
}

export function AddGroupDialog({ 
  open, 
  onOpenChange, 
  onAdd, 
  rootCategory 
}: AddGroupDialogProps) {
  const groupNameSchema = z.object({
    name: z.string().min(1, "그룹 이름을 입력해주세요."),
  });

  const form = useForm({
    resolver: zodResolver(groupNameSchema),
    defaultValues: {
      name: "",
    },
  });

  const onSubmit = (values: { name: string }) => {
    onAdd(values.name, rootCategory);
    form.reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px] rounded-3xl">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
              <FolderPlus className="h-5 w-5" />
            </div>
            <DialogTitle className="text-xl font-black tracking-tight">그룹 만들기</DialogTitle>
          </div>
          <p className="pl-1 text-xs font-bold text-muted-foreground tracking-wide">
            {rootCategory === "bookmark" ? "북마크" : "소셜 링크"} 메뉴에 추가됩니다
          </p>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-4">
            <FormField
              control={form.control}
              name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-black tracking-[0.12em] text-muted-foreground">그룹 이름</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="예: 업무, 영감, 뉴스" 
                        className="h-12 bg-muted/30 border-none rounded-xl font-bold focus-visible:ring-primary" 
                        {...field} 
                      />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} className="flex-1 rounded-full font-bold">취소</Button>
              <Button type="submit" className="flex-1 rounded-full font-black tracking-wide shadow-lg shadow-primary/20">생성</Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
