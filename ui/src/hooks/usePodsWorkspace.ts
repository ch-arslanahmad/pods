import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { KeyboardEvent } from "react"
import { useLocation, useNavigate } from "react-router-dom"

import {
  api,
  type ConnectionStatus,
  type Page,
  type TunnelActionResult,
  type TunnelStatus,
} from "@/lib/api"
import { buildFtsQuery, dateDaysAgo, podFromApi } from "@/lib/pods"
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

const PAGE_SIZE = 20
const PROJECT_PAGE_SIZE = 12

type PageMeta = Omit<Page<unknown>, "items">

const SORT_PARAMS: Record<SortBy, { sort_by: string; sort_order: string }> = {
  "updated-desc": { sort_by: "updated_at", sort_order: "desc" },
  "created-desc": { sort_by: "created_at", sort_order: "desc" },
  "title-asc": { sort_by: "pod_name", sort_order: "asc" },
}

function tabForPath(pathname: string, inPod: boolean): NavTab {
  if (inPod || pathname.startsWith("/pods")) return "all-pods"
  if (pathname.startsWith("/projects")) return "projects"
  if (pathname.startsWith("/connections") || pathname.startsWith("/tunnel")) return "connections"
  return "overview"
}

export function usePodsWorkspace() {
  const location = useLocation()
  const routerNavigate = useNavigate()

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

  const [pods, setPods] = useState<Pod[]>([])
  const [libraryPods, setLibraryPods] = useState<Pod[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [projects, setProjects] = useState<string[]>([])
  const [projectTotal, setProjectTotal] = useState(0)
  const [projectResults, setProjectResults] = useState<string[]>([])
  const [projectCounts, setProjectCounts] = useState<Record<string, number>>({})
  const [projectPagination, setProjectPagination] = useState<PageMeta | null>(null)
  const [projectLoading, setProjectLoading] = useState(true)
  const [connections, setConnections] = useState<ConnectionStatus[]>([])
  const [tunnel, setTunnel] = useState<TunnelStatus>({ providers: [] })
  const [metaLoading, setMetaLoading] = useState(true)
  const [health, setHealth] = useState<"checking" | "online" | "offline">(
    "checking"
  )
  const [loading, setLoading] = useState(false)
  const [libraryLoading, setLibraryLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [podPagination, setPodPagination] = useState<PageMeta | null>(null)
  const [activePodDetail, setActivePodDetail] = useState<Pod | null>(null)

  const activePodId = useMemo(() => {
    const match = location.pathname.match(/^\/pods\/([^/]+)$/)
    return match ? decodeURIComponent(match[1]) : null
  }, [location.pathname])
  const selectedProjectDrilldown = useMemo(
    () => new URLSearchParams(location.search).get("project"),
    [location.search]
  )
  const activeTab = tabForPath(location.pathname, Boolean(activePodId))

  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")
  const [projectSearch, setProjectSearch] = useState("")
  const [debouncedProjectSearch, setDebouncedProjectSearch] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<"all" | Category>(
    "all"
  )
  const [projectFilter, setProjectFilter] = useState("all")
  const [projectless, setProjectless] = useState(false)
  const [pinnedOnly, setPinnedOnly] = useState(false)
  const selectedProject = selectedProjectDrilldown ?? projectFilter
  const setSelectedProject = (value: string) => {
    setProjectless(false)
    setProjectFilter(value)
    if (selectedProjectDrilldown && value !== selectedProjectDrilldown) {
      routerNavigate("/pods")
    }
  }
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("all")
  const [sortBy, setSortBy] = useState<SortBy>("updated-desc")
  const [viewMode, setViewMode] = useState<ViewMode>("grid")
  const [multiSelectActive, setMultiSelectActive] = useState(false)
  const [selectedPodIds, setSelectedPodIds] = useState<string[]>([])
  const [openMenuPodId, setOpenMenuPodId] = useState<string | null>(null)

  const [editTitle, setEditTitle] = useState("")
  const [editContent, setEditContent] = useState("")
  const [editCategory, setEditCategory] = useState<Category>("idea")
  const [editProject, setEditProject] = useState("")
  const [editTags, setEditTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState("")
  const [editorMode, setEditorMode] = useState<EditorMode>("write")

  const [newPodOpen, setNewPodOpen] = useState(false)
  const [newTitle, setNewTitle] = useState("")
  const [newCategory, setNewCategory] = useState<string>("idea")
  const [newProject, setNewProject] = useState("")
  const [newContent, setNewContent] = useState("")
  const [newTagsText, setNewTagsText] = useState("")

  const [toast, setToast] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<{ ids: string[] } | null>(
    null
  )
  const toastTimer = useRef<number | null>(null)
  const returnToRef = useRef("/pods")
  const loadedPodIdRef = useRef<string | null>(null)
  const deletedPodIdRef = useRef<string | null>(null)

  const notify = useCallback((message: string) => {
    setToast(message)
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2600)
  }, [])

  const showError = useCallback(
    (reason: unknown) => {
      notify(reason instanceof Error ? reason.message : "Unexpected error")
    },
    [notify]
  )

  useEffect(
    () => () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
    },
    []
  )

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(searchQuery), 250)
    return () => window.clearTimeout(timer)
  }, [searchQuery])

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedProjectSearch(projectSearch),
      250
    )
    return () => window.clearTimeout(timer)
  }, [projectSearch])

  const filterKey = [
    debouncedQuery,
    selectedCategory,
    selectedProject,
    projectless,
    pinnedOnly,
    timeFilter,
    sortBy,
  ].join("\u0000")
  const [pageState, setPageState] = useState({ key: filterKey, value: 1 })
  const page = pageState.key === filterKey ? pageState.value : 1
  const setPage = (next: number) => setPageState({ key: filterKey, value: next })

  const [projectPageState, setProjectPageState] = useState({
    key: debouncedProjectSearch,
    value: 1,
  })
  const projectPage =
    projectPageState.key === debouncedProjectSearch ? projectPageState.value : 1
  const setProjectPage = (next: number) =>
    setProjectPageState({ key: debouncedProjectSearch, value: next })

  const refreshLibrary = useCallback(async () => {
    setLibraryLoading(true)
    try {
      const result = await api.listPods({
        size: 1000,
        sort_by: "updated_at",
        sort_order: "desc",
      })
      setLibraryPods(
        result.items.map((pod) => podFromApi(pod))
      )
    } catch (reason) {
      showError(reason)
    } finally {
      setLibraryLoading(false)
    }
  }, [showError])

  const refreshMeta = useCallback(async () => {
    setMetaLoading(true)
    api
      .ping()
      .then(() => setHealth("online"))
      .catch(() => setHealth("offline"))

    try {
      const [categoryList, projectPage, connectionList, tunnelStatus] =
        await Promise.all([
          api.listCategories(),
          api.listProjects({ size: 1000 }),
          api.oauthStatus(),
          api.tunnelStatus(),
        ])
      setCategories(categoryList)
      setProjects(projectPage.items)
      setProjectTotal(projectPage.totalElements)
      setConnections(connectionList)
      setTunnel(tunnelStatus)
    } catch (reason) {
      showError(reason)
    } finally {
      setMetaLoading(false)
    }
  }, [showError])

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- initial async load */
    void refreshLibrary()
    void refreshMeta()
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [refreshLibrary, refreshMeta])

  const refreshPods = useCallback(
    async (nextPage: number) => {
      setLoading(true)
      setError(null)
      try {
        const sort = SORT_PARAMS[sortBy]
        const result = await api.listPods({
          query: buildFtsQuery(debouncedQuery),
          category: selectedCategory === "all" ? undefined : selectedCategory,
          project:
            projectless || selectedProject === "all" || !selectedProject
              ? undefined
              : selectedProject,
          projectless: projectless || undefined,
          pinned: pinnedOnly || undefined,
          created_after:
            timeFilter === "all" ? undefined : dateDaysAgo(timeFilter === "7d" ? 7 : 30),
          sort_by: sort.sort_by,
          sort_order: sort.sort_order,
          page: nextPage,
          size: PAGE_SIZE,
        })
        setPods(result.items.map((pod) => podFromApi(pod)))
        setPodPagination({
          page: result.page,
          size: result.size,
          totalElements: result.totalElements,
          totalPages: result.totalPages,
          first: result.first,
          last: result.last,
        })
      } catch (reason) {
        setPods([])
        setPodPagination(null)
        setError(reason instanceof Error ? reason.message : "Unable to load pods")
        showError(reason)
      } finally {
        setLoading(false)
      }
    },
    [debouncedQuery, selectedCategory, selectedProject, projectless, pinnedOnly, showError, sortBy, timeFilter]
  )

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async query load
    void refreshPods(page)
  }, [page, refreshPods])

  const refreshProjects = useCallback(
    async (nextPage: number) => {
      setProjectLoading(true)
      try {
        const result = await api.listProjects({
          query: debouncedProjectSearch || undefined,
          page: nextPage,
          size: PROJECT_PAGE_SIZE,
        })
        setProjectResults(result.items)
        setProjectCounts(result.counts)
        setProjectPagination({
          page: result.page,
          size: result.size,
          totalElements: result.totalElements,
          totalPages: result.totalPages,
          first: result.first,
          last: result.last,
        })
      } catch (reason) {
        setProjectResults([])
        setProjectPagination(null)
        showError(reason)
      } finally {
        setProjectLoading(false)
      }
    },
    [debouncedProjectSearch, showError]
  )

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async query load
    void refreshProjects(projectPage)
  }, [projectPage, refreshProjects])

  const saveProject = async (name: string, oldName?: string) => {
    try {
      if (oldName !== undefined) await api.renameProject(oldName, name)
      else await api.createProject(name)
      await Promise.all([refreshProjects(projectPage), refreshMeta(), refreshLibrary()])
      notify(oldName === undefined ? "Project created" : "Project renamed")
      return true
    } catch (reason) {
      showError(reason)
      return false
    }
  }

  const activePod = useMemo(() => {
    const candidates =
      activePodDetail && activePodDetail.id === activePodId
        ? [activePodDetail, ...pods, ...libraryPods]
        : [...pods, ...libraryPods]
    return candidates.find((pod) => pod.id === activePodId) ?? null
  }, [activePodDetail, activePodId, libraryPods, pods])

  useEffect(() => {
    if (!activePodId || activePod || deletedPodIdRef.current === activePodId) return
    let cancelled = false
    api
      .getPod(activePodId)
      .then((raw) => {
        if (!cancelled) setActivePodDetail(podFromApi(raw))
      })
      .catch((reason) => {
        if (cancelled) return
        setActivePodDetail(null)
        routerNavigate("/pods", { replace: true })
        showError(reason)
      })
    return () => {
      cancelled = true
    }
  }, [activePod, activePodId, routerNavigate, showError])

  useEffect(() => {
    if (!activePod || loadedPodIdRef.current === activePod.id) return
    loadedPodIdRef.current = activePod.id
    setEditTitle(activePod.title)
    setEditContent(activePod.content)
    setEditCategory(activePod.category)
    setEditProject(activePod.project)
    setEditTags([])
    setTagInput("")
    setEditorMode("write")
  }, [activePod])

  const hasUnsavedChanges = useMemo(() => {
    if (!activePod) return false
    return (
      editTitle !== activePod.title ||
      editContent !== activePod.content ||
      editCategory !== activePod.category ||
      editProject !== activePod.project ||
      editTags.length > 0
    )
  }, [activePod, editCategory, editContent, editProject, editTitle, editTags])

  const addEditTag = () => {
    const clean = tagInput.trim().replace(/^#+/, "").toLowerCase()
    if (!clean) return
    setEditTags((prev) => (prev.includes(clean) ? prev : [...prev, clean]))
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

  const savePod = async () => {
    if (!activePod) return
    const title = editTitle.trim()
    if (!title) {
      notify("Title is required")
      return
    }
    if (title.length > 200) {
      notify("Title must be 200 characters or fewer")
      return
    }
    if (!editContent.trim()) {
      notify("Content is required")
      return
    }

    try {
      const updated = podFromApi(
        await api.updatePod(activePod.id, {
          pod_name: title,
          content: editContent,
          category: editCategory,
          project: editProject || null,
        })
      )
      setPods((prev) => prev.map((pod) => (pod.id === updated.id ? updated : pod)))
      setLibraryPods((prev) =>
        prev.map((pod) => (pod.id === updated.id ? updated : pod))
      )
      if (activePodDetail?.id === updated.id) setActivePodDetail(updated)
      notify("Pod saved")
    } catch (reason) {
      showError(reason)
    }
  }

  const discardPod = () => {
    if (!activePod) return
    loadedPodIdRef.current = null
    setEditTitle(activePod.title)
    setEditContent(activePod.content)
    setEditCategory(activePod.category)
    setEditProject(activePod.project)
    setEditTags([])
    setTagInput("")
    notify("Changes discarded")
  }

  const deletePod = (podId: string) => setPendingDelete({ ids: [podId] })

  const confirmDeletePod = async () => {
    if (!pendingDelete) return
    const ids = pendingDelete.ids
    try {
      await Promise.all(ids.map((id) => api.deletePod(id)))
      const deleted = new Set(ids)
      if (activePodId && deleted.has(activePodId)) {
        deletedPodIdRef.current = activePodId
      }
      setPods((prev) => prev.filter((pod) => !deleted.has(pod.id)))
      setLibraryPods((prev) => prev.filter((pod) => !deleted.has(pod.id)))
      if (activePodId && deleted.has(activePodId)) {
        loadedPodIdRef.current = null
        routerNavigate(returnToRef.current || "/pods", { replace: true })
      }
      notify(`Deleted ${ids.length} ${ids.length === 1 ? "pod" : "pods"}`)
    } catch (reason) {
      showError(reason)
    } finally {
      setPendingDelete(null)
    }
  }

  const cancelDeletePod = () => setPendingDelete(null)

  const togglePin = async (podId: string) => {
    const current = [...pods, ...libraryPods, ...(activePodDetail ? [activePodDetail] : [])]
      .find((pod) => pod.id === podId)
    if (!current) return
    try {
      const updated = podFromApi(await api.updatePod(podId, { pinned: !current.pinned }))
      const update = (pod: Pod) => pod.id === podId ? updated : pod
      setPods((prev) => prev.map(update))
      setLibraryPods((prev) => prev.map(update))
      setActivePodDetail((prev) => (prev ? update(prev) : prev))
      if (pinnedOnly && !updated.pinned) await refreshPods(page)
      notify(updated.pinned ? "Pin added" : "Pin removed")
    } catch (reason) {
      showError(reason)
    }
  }

  const goToPage = (next: number) => {
    const totalPages = podPagination?.totalPages ?? 1
    setPage(Math.min(Math.max(next, 1), totalPages))
  }

  const goToProjectPage = (next: number) => {
    const totalPages = projectPagination?.totalPages ?? 1
    setProjectPage(Math.min(Math.max(next, 1), totalPages))
  }

  const allVisibleSelected =
    pods.length > 0 && pods.every((pod) => selectedPodIds.includes(pod.id))

  const toggleSelectId = (id: string) => {
    setSelectedPodIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const toggleSelectAllVisible = () => {
    const visibleIds = pods.map((pod) => pod.id)
    setSelectedPodIds((prev) =>
      allVisibleSelected
        ? prev.filter((id) => !visibleIds.includes(id))
        : Array.from(new Set([...prev, ...visibleIds]))
    )
  }

  const bulkDelete = () => {
    if (!selectedPodIds.length) return
    setPendingDelete({ ids: [...selectedPodIds] })
  }

  const bulkAssignProject = async (targetProject: string) => {
    if (!targetProject || !selectedPodIds.length) return
    try {
      const updated = await Promise.all(
        selectedPodIds.map((id) =>
          api.updatePod(id, { project: targetProject }).then((pod) =>
            podFromApi(pod)
          )
        )
      )
      const byId = new Map(updated.map((pod) => [pod.id, pod]))
      const apply = (pod: Pod) => byId.get(pod.id) ?? pod
      setPods((prev) => prev.map(apply))
      setLibraryPods((prev) => prev.map(apply))
      setSelectedPodIds([])
      notify(`Moved ${updated.length} pods to ${targetProject}`)
    } catch (reason) {
      showError(reason)
    }
  }

  const createPod = async () => {
    const title = newTitle.trim()
    if (!title) {
      notify("Title is required")
      return
    }
    if (title.length > 200) {
      notify("Title must be 200 characters or fewer")
      return
    }
    if (!newContent.trim()) {
      notify("Content is required")
      return
    }

    try {
      await api.createPod({
        pod_name: title,
        content: newContent.trim(),
        category: newCategory,
        project: selectedProjectDrilldown || newProject || null,
      })
      setNewPodOpen(false)
      setNewTitle("")
      setNewContent("")
      setNewTagsText("")
      notify("Pod created")
      setPage(1)
      refreshMeta()
      await Promise.all([refreshPods(1), refreshLibrary()])
    } catch (reason) {
      showError(reason)
    }
  }

  const openNewPodDialog = () => {
    setNewProject(selectedProjectDrilldown ?? "")
    setNewPodOpen(true)
  }

  const openPod = (pod: Pod) => {
    returnToRef.current = `${location.pathname}${location.search}`
    loadedPodIdRef.current = null
    deletedPodIdRef.current = null
    setOpenMenuPodId(null)
    routerNavigate(`/pods/${pod.id}`)
  }

  const backFromPod = () => routerNavigate(returnToRef.current || "/pods")

  const drillIntoProject = (projectName: string) => {
    setProjectless(false)
    setPinnedOnly(false)
    setProjectFilter(projectName)
    routerNavigate(`/pods?project=${encodeURIComponent(projectName)}`)
  }

  const goToOverview = () => routerNavigate("/overview")

  const navigate = (tab: NavTab) => {
    const paths: Record<NavTab, string> = {
      overview: "/overview",
      "all-pods": "/pods",
      projects: "/projects",
      connections: "/connections",
    }
    routerNavigate(paths[tab])
  }

  const exitProjectDrilldown = () => {
    setProjectFilter("all")
    routerNavigate("/projects")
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
    setProjectless(false)
    setPinnedOnly(false)
  }

  const runTunnelAction = async (
    action: "start" | "stop" | "restart",
    provider: string
  ): Promise<TunnelActionResult> => {
    try {
      const result: TunnelActionResult = await api.tunnelAction(action, provider)
      const status = await api.tunnelStatus()
      setTunnel(status)
      notify(
        result.ok
          ? `${provider} ${action} succeeded`
          : result.error ?? `${provider} ${action} failed`
      )
      return result
    } catch (reason) {
      showError(reason)
      return {
        provider,
        action,
        ok: false,
        url: null,
        error: reason instanceof Error ? reason.message : "Unexpected error",
      }
    }
  }

  const quickIdeasCount = libraryPods.filter(
    (pod) => pod.category === "idea"
  ).length
  const recentNotesCount = libraryPods.filter(
    (pod) => pod.category === "learning" || pod.category === "reference"
  ).length
  const isPodCollectionView = location.pathname === "/pods" && !activePodId

  return {
    palette,
    togglePalette: () =>
      setPalette((current) => (current === "nl" ? "nd" : "nl")),
    pods,
    libraryPods,
    categories,
    projects,
    connections,
    refreshConnections: refreshMeta,
    tunnel,
    metaLoading,
    health,
    loading,
    error,
    podPagination,
    goToPage,
    totalPods: podPagination?.totalElements ?? 0,
    totalProjects: projectTotal,
    projectResults,
    projectCounts,
    saveProject,
    projectPagination,
    projectLoading,
    libraryLoading,
    projectSearch,
    setProjectSearch,
    goToProjectPage,
    activeTab,
    selectedProjectDrilldown,
    activePod,
    hasUnsavedChanges,
    visiblePods: pods,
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
    projectless,
    setProjectless,
    pinnedOnly,
    setPinnedOnly,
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
    pendingDelete,
    confirmDeletePod,
    cancelDeletePod,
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
    runTunnelAction,
  }
}

export type PodsWorkspace = ReturnType<typeof usePodsWorkspace>
