"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Download,
  Upload,
  Plus,
  X,
  FolderOpen,
  Globe,
  Share2,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  type AppItem,
  type Group,
  type RootCategory,
  type BookmarkItem,
  type SocialItem,
} from "@/lib/types";
import { BookmarkCard } from "@/components/bookmark-card";
import { AddBookmarkDialog } from "@/components/add-bookmark-dialog";
import { EditBookmarkDialog } from "@/components/edit-bookmark-dialog";
import { AddGroupDialog } from "@/components/add-group-dialog";
import { cn } from "@/lib/utils";

export default function Home() {
  const [rootCategory, setRootCategory] = useState<RootCategory>("bookmark");
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [socials, setSocials] = useState<SocialItem[]>([]);
  const [groups, setGroups] = useState<Group[]>([
    { id: "b-default", name: "기본", rootCategory: "bookmark" },
    { id: "s-default", name: "기본", rootCategory: "sns" },
  ]);
  const [activeGroupId, setActiveGroupId] = useState<string>("b-default");
  const [search, setSearch] = useState("");
  const [mounted, setMounted] = useState(false);

  const [editingItem, setEditingItem] = useState<AppItem | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isAddGroupOpen, setIsAddGroupOpen] = useState(false);
  const [targetRootForGroup, setTargetRootForGroup] = useState<RootCategory>("bookmark");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const parseBookmarkDefaults = (data: unknown): BookmarkItem[] => {
    if (!Array.isArray(data)) return [];
    return data
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const record = item as Partial<BookmarkItem>;
        return { ...record, category: "bookmark" } as BookmarkItem;
      })
      .filter((item): item is BookmarkItem => item !== null);
  };

  const parseSocialDefaults = (data: unknown): SocialItem[] => {
    if (!Array.isArray(data)) return [];
    return data
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const record = item as Partial<SocialItem>;
        return { ...record, category: "sns" } as SocialItem;
      })
      .filter((item): item is SocialItem => item !== null);
  };

  useEffect(() => {
    const initData = async () => {
      const savedB = localStorage.getItem("db_bookmarks");
      const savedS = localStorage.getItem("db_socials");
      const savedG = localStorage.getItem("db_groups");

      if (savedG) {
        try {
          setGroups(JSON.parse(savedG));
        } catch (error) {
          console.error(error);
        }
      }

      if (savedB) {
        try {
          setBookmarks(JSON.parse(savedB));
        } catch (error) {
          console.error(error);
        }
      } else {
        const res = await fetch("/default-bookmark.json");
        if (res.ok) {
          const data: unknown = await res.json();
          const mapped = parseBookmarkDefaults(data);
          setBookmarks(mapped);
          localStorage.setItem("db_bookmarks", JSON.stringify(mapped));
        }
      }

      if (savedS) {
        try {
          setSocials(JSON.parse(savedS));
        } catch (error) {
          console.error(error);
        }
      } else {
        const res = await fetch("/default-social.json");
        if (res.ok) {
          const data: unknown = await res.json();
          const mapped = parseSocialDefaults(data);
          setSocials(mapped);
          localStorage.setItem("db_socials", JSON.stringify(mapped));
        }
      }

      setMounted(true);
    };

    initData();
  }, []);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem("db_bookmarks", JSON.stringify(bookmarks));
    localStorage.setItem("db_socials", JSON.stringify(socials));
    localStorage.setItem("db_groups", JSON.stringify(groups));
  }, [bookmarks, socials, groups, mounted]);

  const addItem = (item: AppItem) => {
    if (item.category === "bookmark") {
      setBookmarks((prev) => [item as BookmarkItem, ...prev]);
    } else {
      setSocials((prev) => [item as SocialItem, ...prev]);
    }
    toast.success("저장되었습니다");
  };

  const deleteItem = (id: string) => {
    setBookmarks((prev) => prev.filter((item) => item.id !== id));
    setSocials((prev) => prev.filter((item) => item.id !== id));
    toast.info("삭제되었습니다");
  };

  const updateItem = (updated: AppItem) => {
    if (updated.category === "bookmark") {
      setBookmarks((prev) => prev.map((item) => (item.id === updated.id ? (updated as BookmarkItem) : item)));
    } else {
      setSocials((prev) => prev.map((item) => (item.id === updated.id ? (updated as SocialItem) : item)));
    }
    toast.success("수정되었습니다");
  };

  const handleAddGroup = (name: string, root: RootCategory) => {
    const newGroup: Group = {
      id: `${root === "bookmark" ? "b" : "s"}-${crypto.randomUUID()}`,
      name,
      rootCategory: root,
    };
    setGroups((prev) => [...prev, newGroup]);
    setRootCategory(root);
    setActiveGroupId(newGroup.id);
    toast.success(`${name} 그룹이 생성되었습니다`);
  };

  const deleteGroup = (id: string) => {
    if (id === "b-default" || id === "s-default") {
      toast.error("기본 그룹은 삭제할 수 없습니다");
      return;
    }
    if (!confirm("해당 그룹의 항목은 기본 그룹으로 이동됩니다. 계속할까요?")) return;

    const group = groups.find((current) => current.id === id);
    if (!group) return;

    const defaultId = group.rootCategory === "bookmark" ? "b-default" : "s-default";
    if (group.rootCategory === "bookmark") {
      setBookmarks((prev) => prev.map((item) => (item.groupId === id ? { ...item, groupId: defaultId } : item)));
    } else {
      setSocials((prev) => prev.map((item) => (item.groupId === id ? { ...item, groupId: defaultId } : item)));
    }
    setGroups((prev) => prev.filter((current) => current.id !== id));
    setActiveGroupId(defaultId);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    if (rootCategory === "bookmark") {
      setBookmarks((items) => {
        const oldIdx = items.findIndex((item) => item.id === active.id);
        const newIdx = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIdx, newIdx);
      });
      return;
    }

    setSocials((items) => {
      const oldIdx = items.findIndex((item) => item.id === active.id);
      const newIdx = items.findIndex((item) => item.id === over.id);
      return arrayMove(items, oldIdx, newIdx);
    });
  };

  const exportData = () => {
    try {
      const data = { bookmarks, socials, groups, version: "5.0" };
      const link = document.createElement("a");
      link.setAttribute("href", `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(data, null, 2))}`);
      link.setAttribute("download", `pocket_pro_${new Date().toISOString().split("T")[0]}.json`);
      link.click();
      toast.success("백업 파일을 생성했습니다");
    } catch {
      toast.error("백업 생성에 실패했습니다");
    }
  };

  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (loadedEvent) => {
      try {
        const data = JSON.parse(loadedEvent.target?.result as string);
        if (data.bookmarks) setBookmarks(data.bookmarks);
        if (data.socials) setSocials(data.socials);
        if (data.groups) setGroups(data.groups);
        toast.success("복원되었습니다");
      } catch {
        toast.error("파일 형식이 올바르지 않습니다");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  const rootGroups = useMemo(
    () => ({
      bookmark: groups.filter((group) => group.rootCategory === "bookmark"),
      sns: groups.filter((group) => group.rootCategory === "sns"),
    }),
    [groups],
  );

  const effectiveActiveGroupId = useMemo(() => {
    const currentRootGroups = rootGroups[rootCategory];
    if (currentRootGroups.some((group) => group.id === activeGroupId)) {
      return activeGroupId;
    }
    return currentRootGroups[0]?.id || (rootCategory === "bookmark" ? "b-default" : "s-default");
  }, [rootCategory, rootGroups, activeGroupId]);

  const currentRootGroups = rootGroups[rootCategory];

  const filteredItems = useMemo(() => {
    const items = rootCategory === "bookmark" ? bookmarks : socials;
    return items.filter((item) => {
      const matchesSearch =
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        (item.memo || "").toLowerCase().includes(search.toLowerCase());
      const matchesGroup = item.groupId === effectiveActiveGroupId;
      return matchesSearch && matchesGroup;
    });
  }, [rootCategory, bookmarks, socials, effectiveActiveGroupId, search]);

  if (!mounted) return null;

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <main className="flex min-h-0 flex-1 flex-col">
        <header className="border-b border-border/70 bg-background/80 px-4 py-4 backdrop-blur md:px-8 md:py-5">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/12 text-primary">
                  {rootCategory === "bookmark" ? <Globe className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                </div>
                <h1 className="text-lg font-semibold tracking-tight">포켓 매니저</h1>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-xl border-border/80 text-xs font-medium"
                  onClick={exportData}
                >
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                  JSON 백업
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 rounded-xl text-xs font-medium"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="mr-1.5 h-3.5 w-3.5" />
                  데이터 복원
                </Button>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={importData}
                  accept=".json"
                  className="hidden"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Tabs
                value={rootCategory}
                onValueChange={(value) => setRootCategory(value as RootCategory)}
              >
                <TabsList className="h-10 rounded-xl bg-muted/80 p-1">
                  <TabsTrigger value="bookmark" className="h-8 rounded-lg px-4 text-sm">
                    북마크
                  </TabsTrigger>
                  <TabsTrigger value="sns" className="h-8 rounded-lg px-4 text-sm">
                    소셜 링크
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              <div className="relative w-full max-w-xs md:max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder={`${rootCategory === "bookmark" ? "북마크" : "소셜"}에서 검색...`}
                  className="h-10 rounded-full border-border/70 bg-background pl-10 text-sm"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/70 p-3">
              <Tabs value={effectiveActiveGroupId} onValueChange={setActiveGroupId}>
                <TabsList className="h-auto flex-wrap gap-1 rounded-xl bg-muted/70 p-1">
                  {currentRootGroups.map((group) => (
                    <TabsTrigger
                      key={group.id}
                      value={group.id}
                      className="h-8 rounded-lg px-3 text-sm"
                    >
                      {group.name}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-lg px-3 text-xs"
                  onClick={() => {
                    setTargetRootForGroup(rootCategory);
                    setIsAddGroupOpen(true);
                  }}
                >
                  <Plus className="mr-1.5 h-3.5 w-3.5" />
                  그룹 추가
                </Button>
                {effectiveActiveGroupId !== "b-default" &&
                  effectiveActiveGroupId !== "s-default" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 rounded-lg px-3 text-xs text-destructive hover:bg-destructive/10"
                      onClick={() => deleteGroup(effectiveActiveGroupId)}
                    >
                      <X className="mr-1 h-3.5 w-3.5" />
                      그룹 삭제
                    </Button>
                  )}
              </div>
            </div>
          </div>
        </header>

        <div className="custom-scrollbar flex-1 overflow-y-auto px-4 py-6 md:px-8 md:py-8">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 md:gap-8">
            <div className="flex items-center justify-between gap-3">
              <Badge variant="secondary" className="rounded-lg px-3 py-1 text-xs font-medium">
                총 {filteredItems.length}개
              </Badge>
            </div>

            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <div
                className={cn(
                  "grid gap-4 md:gap-5 transition-all duration-500",
                  rootCategory === "bookmark"
                    ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                    : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3",
                )}
              >
                <Card
                  role="button"
                  tabIndex={0}
                  onClick={() => setIsAddDialogOpen(true)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setIsAddDialogOpen(true);
                    }
                  }}
                  className="group flex min-h-[168px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/80 bg-card/70 p-6 text-center shadow-sm transition hover:border-primary/50 hover:bg-primary/5 hover:shadow-md"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-primary transition group-hover:scale-105">
                    <Plus className="h-4 w-4" />
                  </div>
                  <p className="text-sm font-medium text-foreground">
                    이 그룹에 새 항목 추가
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {rootCategory === "bookmark" ? "북마크 링크를 저장해 보세요" : "소셜 링크를 큐레이션해 보세요"}
                  </p>
                </Card>

                <SortableContext items={filteredItems.map((item) => item.id!)} strategy={rectSortingStrategy}>
                  {filteredItems.map((item) => (
                    <BookmarkCard
                      key={item.id}
                      item={item}
                      onDelete={deleteItem}
                      onEdit={(selected) => {
                        setEditingItem(selected);
                        setIsEditDialogOpen(true);
                      }}
                    />
                  ))}
                </SortableContext>
              </div>
            </DndContext>

            {filteredItems.length === 0 && !search && (
              <div className="flex h-56 flex-col items-center justify-center rounded-3xl border border-dashed border-border/80 bg-card/40">
                <FolderOpen className="mb-3 h-9 w-9 text-muted-foreground/40" />
                <p className="text-sm font-medium text-muted-foreground">항목이 없습니다</p>
              </div>
            )}
          </div>
        </div>
      </main>

      <AddBookmarkDialog
        key={`add-${rootCategory}`}
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onAdd={addItem}
        groups={rootGroups[rootCategory]}
        defaultGroupId={effectiveActiveGroupId}
        rootCategory={rootCategory}
      />
      <EditBookmarkDialog
        key={`edit-${editingItem?.id || "none"}`}
        item={editingItem}
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        onSave={updateItem}
        groups={groups}
      />
      <AddGroupDialog
        open={isAddGroupOpen}
        onOpenChange={setIsAddGroupOpen}
        onAdd={handleAddGroup}
        rootCategory={targetRootForGroup}
      />
    </div>
  );
}
