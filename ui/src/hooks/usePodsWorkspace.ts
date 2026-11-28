import { useEffect, useMemo, useRef, useState } from "react"
import type { KeyboardEvent } from "react"

import { INITIAL_PODS } from "@/data/initialPods"
import type {
  Category,
  EditorMode,
  NavTab,
  Palette,
  Pod,
  SortBy,
  TimeFilter,
  ViewMode,
} from "@/lib/types"

export function usePodsWorkspace() {
  const [palette, setPalette] = useState<Palette>(() => {
    try {
      const saved = localStorage.getItem("ds.palette")
      return saved === "nd" || saved === "nl" ? saved : "nl"
    } catch {
      return "nl"
    }
  })

  useEffect(() => {
    document.documentElement.setAttribute("data-palette", palette)
    document.documentElement.setAttribute("data-density", "compact")
    try {
      localStorage.setItem("ds.palette", palette)
    } catch {
      // Ignore storage restrictions
    }
  }, [palette])

  const [pods, setPods] = useState<Pod[]>(INITIAL_PODS)
  const [activeTab, setActiveTab] = useState<NavTab>("overview")
  const [selectedProjectDrilldown, setSelectedProjectDrilldown] = useState<
    string | null
  >(null)
  const [activePodId, setActivePodId] = useState<string | null>(null)
  const [returnContext, setReturnContext] = useState<{
    tab: NavTab
    project: string | null
  }>({ tab: "overview", project: null })

  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<"all" | Category>(
    "all"
  )
  const [selectedProject, setSelectedProject] = useState("all")
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("all")
  const [sortBy, setSortBy] = useState<SortBy>("updated-desc")
  const [viewMode, setViewMode] = useState<ViewMode>("grid")
  const [multiSelectActive, setMultiSelectActive] = useState(false)
  const [selectedPodIds, setSelectedPodIds] = useState<string[]>([])
  const [openMenuPodId, setOpenMenuPodId] = useState<string | null>(null)

  const [editTitle, setEditTitle] = useState("")
  const [editContent, setEditContent] = useState("")
  const [editCategory, setEditCategory] = useState<Category>("idea")
  const [editProject, setEditProject] = useState("pods")
  const [editTags, setEditTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState("")
  const [editorMode, setEditorMode] = useState<EditorMode>("write")

  const [newPodOpen, setNewPodOpen] = useState(false)
  const [newTitle, setNewTitle] = useState("")
  const [newCategory, setNewCategory] = useState<Category>("idea")
  const [newProject, setNewProject] = useState("pods")
  const [newContent, setNewContent] = useState("")
  const [newTagsText, setNewTagsText] = useState("")

  const [toast, setToast] = useState<string | null>(null)
  const toastTimer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
    },
    []
  )

  const notify = (message: string) => {
    setToast(message)
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2600)
  }

  const activePod = useMemo(
    () => pods.find((pod) => pod.id === activePodId) ?? null,
    [pods, activePodId]
  )

  const loadEditorFromPod = (pod: Pod) => {
    setEditTitle(pod.title)
    setEditContent(pod.content)
    setEditCategory(pod.category)
    setEditProject(pod.project)
    setEditTags([...pod.tags])
    setTagInput("")
    setEditorMode("write")
  }

  const openPod = (pod: Pod) => {
    setReturnContext({ tab: activeTab, project: selectedProjectDrilldown })
    loadEditorFromPod(pod)
    setActivePodId(pod.id)
    setOpenMenuPodId(null)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const backFromPod = () => {
    setActivePodId(null)
    setActiveTab(returnContext.tab)
    setSelectedProjectDrilldown(returnContext.project)
    setTagInput("")
  }

  const hasUnsavedChanges = useMemo(() => {
    if (!activePod) return false
    const tagsChanged =
      editTags.length !== activePod.tags.length ||
      editTags.some((tag, index) => tag !== activePod.tags[index])

    return (
      editTitle !== activePod.title ||
      editContent !== activePod.content ||
      editCategory !== activePod.category ||
      editProject !== activePod.project ||
      tagsChanged
    )
  }, [activePod, editTitle, editContent, editCategory, editProject, editTags])

  const addEditTag = () => {
    const clean = tagInput.trim().replace(/^#+/, "").toLowerCase()
    if (!clean) return
    setEditTags((prev) =>
      prev.includes(clean) ? prev : [...prev, clean]
    )
    setTagInput("")
  }

  const handleEditTagKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter") {
      event.preventDefault()
      addEditTag()
    }
  }

  const removeEditTag = (tagToRemove: string) => {
    setEditTags((prev) => prev.filter((tag) => tag !== tagToRemove))
  }

  const savePod = () => {
    if (!activePod) return
    if (!editTitle.trim()) {
      notify("Title is required")
      return
    }

    setPods((prev) =>
      prev.map((pod) =>
        pod.id === activePod.id
          ? {
              ...pod,
              title: editTitle.trim(),
              content: editContent,
              category: editCategory,
              project: editProject,
              tags: editTags,
              updatedAt: new Date().toISOString(),
              updatedLabel: "Just now",
              lastAction: "Edited",
            }
          : pod
      )
    )
    notify("Pod saved")
  }

  const discardPod = () => {
    if (!activePod) return
    loadEditorFromPod(activePod)
    notify("Changes discarded")
  }

  const deletePod = (podId: string) => {
    setPods((prev) => prev.filter((pod) => pod.id !== podId))
    setSelectedPodIds((prev) => prev.filter((id) => id !== podId))
    if (activePodId === podId) backFromPod()
    notify("Pod deleted")
  }

  const togglePin = (podId: string) => {
    setPods((prev) =>
      prev.map((pod) =>
        pod.id === podId ? { ...pod, pinned: !pod.pinned } : pod
      )
    )
    notify("Pin updated")
  }

  const visiblePods = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    const scopedProject =
      selectedProjectDrilldown ||
      (selectedProject !== "all" ? selectedProject : null)
    const now = new Date("2026-11-28T22:00:00Z")

    return pods
      .filter((pod) => {
        if (scopedProject && pod.project !== scopedProject) return false
        if (selectedCategory !== "all" && pod.category !== selectedCategory)
          return false

        if (timeFilter === "7d" || timeFilter === "30d") {
          const days =
            (now.getTime() - new Date(pod.updatedAt).getTime()) /
            (1000 * 60 * 60 * 24)
          if (days > (timeFilter === "7d" ? 7 : 30)) return false
        }

        if (!query) return true
        return (
          pod.title.toLowerCase().includes(query) ||
          pod.content.toLowerCase().includes(query) ||
          pod.project.toLowerCase().includes(query) ||
          pod.category.toLowerCase().includes(query) ||
          pod.tags.some((tag) => tag.toLowerCase().includes(query))
        )
      })
      .sort((a, b) => {
        if (sortBy === "updated-desc")
          return (
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
          )
        if (sortBy === "created-desc")
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
        if (sortBy === "title-asc") return a.title.localeCompare(b.title)
        return 0
      })
  }, [
    pods,
    searchQuery,
    selectedCategory,
    selectedProject,
    selectedProjectDrilldown,
    timeFilter,
    sortBy,
  ])

  const allVisibleSelected =
    visiblePods.length > 0 &&
    visiblePods.every((pod) => selectedPodIds.includes(pod.id))

  const toggleSelectId = (id: string) => {
    setSelectedPodIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const toggleSelectAllVisible = () => {
    const visibleIds = visiblePods.map((pod) => pod.id)
    setSelectedPodIds((prev) =>
      allVisibleSelected
        ? prev.filter((id) => !visibleIds.includes(id))
        : Array.from(new Set([...prev, ...visibleIds]))
    )
  }

  const bulkDelete = () => {
    setPods((prev) =>
      prev.filter((pod) => !selectedPodIds.includes(pod.id))
    )
    notify(`Deleted ${selectedPodIds.length} pods`)
    setSelectedPodIds([])
  }

  const bulkAssignProject = (targetProject: string) => {
    if (!targetProject) return
    setPods((prev) =>
      prev.map((pod) =>
        selectedPodIds.includes(pod.id)
          ? { ...pod, project: targetProject, updatedLabel: "Just now" }
          : pod
      )
    )
    notify(`Moved ${selectedPodIds.length} pods to ${targetProject}`)
    setSelectedPodIds([])
  }

  const createPod = () => {
    if (!newTitle.trim()) return
    const parsedTags = newTagsText
      .split(",")
      .map((tag) => tag.trim().replace(/^#+/, "").toLowerCase())
      .filter(Boolean)

    const created: Pod = {
      id: `pod-${Date.now()}`,
      title: newTitle.trim(),
      category: newCategory,
      project: selectedProjectDrilldown || newProject,
      content: newContent.trim(),
      createdAt: "2026-11-28",
      updatedAt: new Date().toISOString(),
      updatedLabel: "Just now",
      lastAction: "Created",
      pinned: false,
      tags: parsedTags.length ? parsedTags : [newCategory],
    }

    setPods((prev) => [created, ...prev])
    setNewPodOpen(false)
    setNewTitle("")
    setNewContent("")
    setNewTagsText("")
    notify("Pod created")
  }

  const openNewPodDialog = () => {
    if (selectedProjectDrilldown) setNewProject(selectedProjectDrilldown)
    setNewPodOpen(true)
  }

  const drillIntoProject = (projectName: string) => {
    setActivePodId(null)
    setSelectedProjectDrilldown(projectName)
    setSelectedProject(projectName)
    setActiveTab("all-pods")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const goToOverview = () => {
    setActivePodId(null)
    setSelectedProjectDrilldown(null)
    setSelectedProject("all")
    setActiveTab("overview")
  }

  const navigate = (tab: NavTab) => {
    setActivePodId(null)
    setSelectedProjectDrilldown(null)
    if (tab === "all-pods") setSelectedProject("all")
    setActiveTab(tab)
  }

  const exitProjectDrilldown = () => {
    setSelectedProjectDrilldown(null)
    setSelectedProject("all")
    setActiveTab("projects")
  }

  const exitMultiSelect = () => {
    setSelectedPodIds([])
    setMultiSelectActive(false)
  }

  const toggleMultiSelect = () => {
    if (multiSelectActive) {
      setSelectedPodIds([])
      setMultiSelectActive(false)
      return
    }
    setMultiSelectActive(true)
  }

  const resetFilters = () => {
    setSearchQuery("")
    setSelectedCategory("all")
    if (!selectedProjectDrilldown) setSelectedProject("all")
    setTimeFilter("all")
  }

  const quickIdeasCount = pods.filter((pod) => pod.category === "idea").length
  const recentNotesCount = pods.filter(
    (pod) => pod.category === "learning" || pod.category === "reference"
  ).length
  const isPodCollectionView =
    !activePod &&
    (activeTab === "all-pods" || Boolean(selectedProjectDrilldown))

  return {
    palette,
    togglePalette: () =>
      setPalette((current) => (current === "nl" ? "nd" : "nl")),
    pods,
    activeTab,
    selectedProjectDrilldown,
    activePod,
    hasUnsavedChanges,
    visiblePods,
    allVisibleSelected,
    quickIdeasCount,
    recentNotesCount,
    isPodCollectionView,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    selectedProject,
    setSelectedProject,
    timeFilter,
    setTimeFilter,
    sortBy,
    setSortBy,
    viewMode,
    setViewMode,
    multiSelectActive,
    toggleMultiSelect,
    selectedPodIds,
    openMenuPodId,
    setOpenMenuPodId,
    editTitle,
    setEditTitle,
    editContent,
    setEditContent,
    editCategory,
    setEditCategory,
    editProject,
    setEditProject,
    editTags,
    tagInput,
    setTagInput,
    editorMode,
    setEditorMode,
    addEditTag,
    handleEditTagKeyDown,
    removeEditTag,
    savePod,
    discardPod,
    deletePod,
    togglePin,
    newPodOpen,
    setNewPodOpen,
    newTitle,
    setNewTitle,
    newCategory,
    setNewCategory,
    newProject,
    setNewProject,
    newContent,
    setNewContent,
    newTagsText,
    setNewTagsText,
    toast,
    openPod,
    backFromPod,
    toggleSelectId,
    toggleSelectAllVisible,
    bulkDelete,
    bulkAssignProject,
    createPod,
    openNewPodDialog,
    drillIntoProject,
    goToOverview,
    navigate,
    exitProjectDrilldown,
    exitMultiSelect,
    resetFilters,
  }
}

export type PodsWorkspace = ReturnType<typeof usePodsWorkspace>
