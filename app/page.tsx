"use client";

import { useEffect, useState, useRef } from "react";
import { Bookmark as BookmarkIcon, Search, Download, Upload } from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { toast } from "sonner";
import { type Bookmark } from "@/lib/types";
import { BookmarkCard } from "@/components/bookmark-card";
import { AddBookmarkCard } from "@/components/add-bookmark-card";
import { AddBookmarkDialog } from "@/components/add-bookmark-dialog";
import { EditBookmarkDialog } from "@/components/edit-bookmark-dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function Home() {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [search, setSearch] = useState("");
  const [mounted, setMounted] = useState(false);
  const [editingBookmark, setEditingBookmark] = useState<Bookmark | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Load from localStorage
  useEffect(() => {
    const initBookmarks = async () => {
      const saved = localStorage.getItem("bookmarks");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setBookmarks(parsed);
            setMounted(true);
            return;
          }
        } catch (e) {
          console.error("Failed to load bookmarks", e);
        }
      }

      // If no saved bookmarks or failed to parse, load defaults
      try {
        const response = await fetch("/default-bookmarks.json");
        if (response.ok) {
          const defaults = await response.json();
          setBookmarks(defaults);
          // Save defaults to localStorage right away to prevent refetching
          localStorage.setItem("bookmarks", JSON.stringify(defaults));
        }
      } catch (e) {
        console.error("Failed to fetch default bookmarks", e);
      }
      setMounted(true);
    };

    initBookmarks();
  }, []);

  // Save to localStorage
  useEffect(() => {
    if (mounted) {
      localStorage.setItem("bookmarks", JSON.stringify(bookmarks));
    }
  }, [bookmarks, mounted]);

  const addBookmark = (bookmark: Bookmark) => {
    setBookmarks((prev) => [bookmark, ...prev]);
    toast.success("북마크가 추가되었습니다.");
  };

  const deleteBookmark = (id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
    toast.info("북마크가 삭제되었습니다.");
  };

  const updateBookmark = (updated: Bookmark) => {
    setBookmarks((prev) =>
      prev.map((b) => (b.id === updated.id ? updated : b))
    );
    toast.success("북마크가 수정되었습니다.");
  };

  const handleEdit = (bookmark: Bookmark) => {
    setEditingBookmark(bookmark);
    setIsEditDialogOpen(true);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setBookmarks((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);

        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const exportBookmarks = () => {
    try {
      const dataStr = JSON.stringify(bookmarks, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = `bookmarks_backup_${new Date().toISOString().split('T')[0]}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
      
      toast.success("백업 파일이 생성되었습니다.");
    } catch (e) {
      toast.error("백업 생성 중 오류가 발생했습니다.");
    }
  };

  const importBookmarks = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const imported = JSON.parse(content);
        
        if (Array.isArray(imported)) {
          // 간단한 검증 (필수 필드 확인)
          const isValid = imported.every(b => b.title && b.url);
          if (isValid) {
            setBookmarks(imported);
            toast.success("북마크가 성공적으로 복구되었습니다.");
          } else {
            toast.error("올바른 백업 파일 형식이 아닙니다.");
          }
        }
      } catch (err) {
        toast.error("파일 읽기 중 오류가 발생했습니다.");
      }
    };
    reader.readAsText(file);
    // 동일 파일 다시 선택 가능하게 초기화
    event.target.value = "";
  };

  const filteredBookmarks = bookmarks.filter(
    (b) =>
      b.title.toLowerCase().includes(search.toLowerCase()) ||
      b.url.toLowerCase().includes(search.toLowerCase())
  );

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50">
      <header className="sticky top-0 z-30 border-b bg-white/80 backdrop-blur-md dark:bg-zinc-900/80">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 max-w-6xl">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <BookmarkIcon className="h-5 w-5" />
            </div>
            <h1 className="text-xl font-bold tracking-tight hidden sm:block">북마크 매니저</h1>
          </div>
          
          <div className="flex items-center gap-2 flex-1 justify-end">
            <div className="relative w-full max-w-[200px] sm:max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="북마크 검색..."
                className="pl-10 h-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            
            <div className="flex items-center gap-1 border-l pl-2 ml-2">
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-9 w-9" 
                onClick={exportBookmarks}
                title="백업 (JSON 내보내기)"
              >
                <Download className="h-4 w-4" />
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-9 w-9" 
                onClick={() => fileInputRef.current?.click()}
                title="복구 (JSON 가져오기)"
              >
                <Upload className="h-4 w-4" />
              </Button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={importBookmarks}
                accept=".json"
                className="hidden"
              />
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <section className="space-y-6">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              <AddBookmarkCard onClick={() => setIsAddDialogOpen(true)} />
              
              <SortableContext
                items={filteredBookmarks.map((b) => b.id!)}
                strategy={rectSortingStrategy}
              >
                {filteredBookmarks.map((bookmark) => (
                  <BookmarkCard
                    key={bookmark.id}
                    bookmark={bookmark}
                    onDelete={deleteBookmark}
                    onEdit={handleEdit}
                  />
                ))}
              </SortableContext>
            </div>
          </DndContext>

          {bookmarks.length === 0 && !search && (
            <div className="flex h-[200px] flex-col items-center justify-center rounded-xl border-2 border-dashed bg-zinc-100/50 text-center dark:bg-zinc-900/50">
              <h2 className="text-lg font-medium">북마크가 없습니다.</h2>
              <p className="text-muted-foreground text-sm">
                + 버튼을 눌러 첫 번째 북마크를 추가해보세요!
              </p>
            </div>
          )}
        </section>
      </main>

      <AddBookmarkDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onAdd={addBookmark}
      />

      <EditBookmarkDialog
        bookmark={editingBookmark}
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        onSave={updateBookmark}
      />
    </div>
  );
}
