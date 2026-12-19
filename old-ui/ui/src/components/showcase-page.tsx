import { useEffect, useState } from "react"

import { CreatableCombobox } from "@/components/creatable-combobox"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Badge as DsBadge } from "@/showcase/badge"
import { Button as DsButton } from "@/showcase/button"
import { Card } from "@/components/ui/card"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
} from "@/components/ui/avatar"
import { Bubble, BubbleContent, BubbleGroup } from "@/components/ui/bubble"
import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import { Input } from "@/components/ui/input"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card"
import { Label } from "@/components/ui/label"
import { Marker, MarkerContent } from "@/components/ui/marker"
import {
  Message,
  MessageContent,
  MessageGroup,
  MessageHeader,
} from "@/components/ui/message"
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu"
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Toaster, toast } from "@/components/ui/toast"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Toggle } from "@/components/ui/toggle"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { INITIAL_PODS } from "@/data/initialPods"
import { CATEGORY_OPTIONS } from "@/lib/constants"
import type { Palette } from "@/lib/types"
import {
  Area,
  AreaChart,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts"
import "@/showcase/profile.css"

type PreviewMode = "current" | "profile"

const showcaseActivity = [
  { day: "Mon", pods: 3 },
  { day: "Tue", pods: 5 },
  { day: "Wed", pods: 4 },
  { day: "Thu", pods: 7 },
  { day: "Fri", pods: 6 },
  { day: "Sat", pods: 9 },
  { day: "Sun", pods: 8 },
]

export function ShowcasePage({ palette }: { palette: Palette }) {
  const [mode, setMode] = useState<PreviewMode>("profile")
  const [category, setCategory] = useState("all")
  const [componentQuery, setComponentQuery] = useState("")
  const options = [
    { value: "all", label: "All Categories" },
    ...CATEGORY_OPTIONS,
  ]
  const projectOptions = ["pods", "workbase", "design-system"].map((value) => ({
    value,
    label: value,
  }))

  const scopeClass =
    mode === "profile"
      ? "ds-scope showcase-controls flex flex-col gap-4"
      : "showcase-controls flex flex-col gap-4"
  const normalizedQuery = componentQuery.trim().toLowerCase()
  const isVisible = (...terms: string[]) =>
    !normalizedQuery ||
    terms.some((term) => term.toLowerCase().includes(normalizedQuery))

  useEffect(() => {
    const preconnect = document.createElement("link")
    preconnect.rel = "preconnect"
    preconnect.href = "https://fonts.googleapis.com"
    preconnect.crossOrigin = "anonymous"
    const fontLink = document.createElement("link")
    fontLink.rel = "stylesheet"
    fontLink.href =
      "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=DM+Mono:wght@400;500&family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=Fraunces:opsz,wght@9..144,500..700&display=swap"
    document.head.append(preconnect, fontLink)
    return () => {
      preconnect.remove()
      fontLink.remove()
    }
  }, [])

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="ds-title text-2xl text-text-default sm:text-3xl">
            Showcase
          </h1>
          <p className="mt-1 text-xs text-text-muted sm:text-sm">
            Mock states only. Nothing here is written to the app or API.
          </p>
        </div>
        <div
          className="flex items-center gap-1.5"
          role="group"
          aria-label="Preview mode"
        >
          <Button
            variant={mode === "current" ? "primary" : "secondary"}
            size="sm"
            aria-pressed={mode === "current"}
            onClick={() => setMode("current")}
          >
            Current app
          </Button>
          <Button
            variant={mode === "profile" ? "primary" : "secondary"}
            size="sm"
            aria-pressed={mode === "profile"}
            onClick={() => setMode("profile")}
          >
            DS profile
          </Button>
        </div>
      </div>

      <div
        className={scopeClass}
        data-ds-mode={
          mode === "profile" ? (palette === "nd" ? "dark" : "light") : undefined
        }
      >
        <Card className="flex flex-col gap-3 p-4">
          <label
            htmlFor="showcase-component-search"
            className="ds-title text-sm text-text-default"
          >
            Find a component
          </label>
          <Input
            id="showcase-component-search"
            aria-label="Search components"
            value={componentQuery}
            onChange={(event) => setComponentQuery(event.target.value)}
            placeholder="Search buttons, forms, navigation, feedback…"
          />
          <nav
            aria-label="Component groups"
            className="flex flex-wrap gap-2 text-xs"
          >
            {[
              "Buttons",
              "Forms & search",
              "Navigation",
              "Feedback",
              "Data display",
              "Overlays",
            ].map((group) => (
              <a
                key={group}
                href={`#showcase-${group.toLowerCase().replaceAll(/[^a-z]+/g, "-")}`}
                className="rounded-full border border-border-subtle px-3 py-1.5 text-text-muted hover:text-text-default"
              >
                {group}
              </a>
            ))}
          </nav>
        </Card>

        {isVisible(
          "forms",
          "search",
          "input",
          "textarea",
          "select",
          "combobox",
          "label",
          "validation"
        ) && (
          <Card id="showcase-forms-search" className="flex flex-col gap-4 p-5">
            <h2 className="ds-title text-sm text-text-default">
              Forms &amp; search
            </h2>
            {isVisible(
              "forms",
              "search",
              "input",
              "input group",
              "textarea",
              "select",
              "combobox",
              "label",
              "validation"
            ) && (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="showcase-title">Title</Label>
                    <Input
                      id="showcase-title"
                      aria-label="Example title"
                      className="showcase-text-field"
                      placeholder="A useful note"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="showcase-search">Search</Label>
                    <Input
                      id="showcase-search"
                      type="search"
                      className="showcase-text-field"
                      placeholder="Search your library…"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label>Category select</Label>
                    <Select defaultValue="reference">
                      <SelectTrigger
                        aria-label="Showcase category"
                        className="showcase-select-trigger w-full"
                      >
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                      <SelectContent>
                        {options.slice(1).map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label>Project</Label>
                    <Select defaultValue={projectOptions[0].value}>
                      <SelectTrigger
                        aria-label="Showcase project"
                        className="showcase-select-trigger w-full"
                      >
                        <SelectValue placeholder="Select a project" />
                      </SelectTrigger>
                      <SelectContent>
                        {projectOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Textarea
                  aria-label="Example description"
                  className="showcase-textarea"
                  placeholder="Add context…"
                />
                <InputGroup className="max-w-md">
                  <InputGroupAddon>
                    <InputGroupText>pods.dev/</InputGroupText>
                  </InputGroupAddon>
                  <InputGroupInput
                    aria-label="Slug"
                    className="showcase-text-field"
                    placeholder="your-project"
                  />
                </InputGroup>
                <div
                  role="group"
                  aria-label="Invalid field example"
                  className="rounded-md border border-destructive/50 p-3"
                >
                  <Label htmlFor="invalid-example">Error state</Label>
                  <Input
                    id="invalid-example"
                    aria-invalid="true"
                    defaultValue="Missing required value"
                    className="showcase-text-field"
                  />
                  <p className="mt-1 text-xs text-destructive">
                    Please enter a value.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <Toggle aria-label="Pin example" defaultPressed>
                    Pinned
                  </Toggle>
                  <ToggleGroup
                    defaultValue={["all"]}
                    aria-label="Example filter"
                  >
                    <ToggleGroupItem value="all">All</ToggleGroupItem>
                    <ToggleGroupItem value="saved">Saved</ToggleGroupItem>
                  </ToggleGroup>
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox defaultChecked className="showcase-checkbox" />{" "}
                    Keep in sync
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <Switch defaultChecked /> Enabled
                  </label>
                </div>
              </>
            )}
          </Card>
        )}

        {isVisible("navigation", "breadcrumbs", "tabs", "pagination") && (
          <Card id="showcase-navigation" className="flex flex-col gap-4 p-5">
            <h2 className="ds-title text-sm text-text-default">Navigation</h2>
            {isVisible("navigation", "breadcrumbs", "tabs", "pagination") && (
              <>
                <Breadcrumb>
                  <BreadcrumbList>
                    <BreadcrumbItem>
                      <BreadcrumbLink href="#showcase-navigation">
                        Library
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbPage>Research</BreadcrumbPage>
                    </BreadcrumbItem>
                  </BreadcrumbList>
                </Breadcrumb>
                <Tabs defaultValue="overview">
                  <TabsList>
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="activity">Activity</TabsTrigger>
                  </TabsList>
                  <TabsContent
                    value="overview"
                    className="pt-3 text-sm text-muted-foreground"
                  >
                    Overview tab selected.
                  </TabsContent>
                  <TabsContent
                    value="activity"
                    className="pt-3 text-sm text-muted-foreground"
                  >
                    Recent activity and sync history.
                  </TabsContent>
                </Tabs>
                <div className="h-36 max-w-full overflow-hidden rounded-md border border-border-subtle">
                  <SidebarProvider
                    defaultOpen
                    className="h-full min-h-0 w-full"
                    style={{ height: "9rem", minHeight: 0 }}
                  >
                    <Sidebar collapsible="none" className="h-full min-h-0 w-52">
                      <SidebarHeader className="text-xs font-semibold">
                        Workspace
                      </SidebarHeader>
                      <SidebarContent>
                        <SidebarGroup>
                          <SidebarGroupLabel>Library</SidebarGroupLabel>
                          <SidebarMenu>
                            <SidebarMenuItem>
                              <SidebarMenuButton isActive>
                                All pods
                              </SidebarMenuButton>
                            </SidebarMenuItem>
                            <SidebarMenuItem>
                              <SidebarMenuButton>Favorites</SidebarMenuButton>
                            </SidebarMenuItem>
                          </SidebarMenu>
                        </SidebarGroup>
                      </SidebarContent>
                      <SidebarFooter className="text-xs text-muted-foreground">
                        24 items
                      </SidebarFooter>
                    </Sidebar>
                  </SidebarProvider>
                </div>
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious href="#showcase-navigation" />
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationLink href="#showcase-navigation" isActive>
                        1
                      </PaginationLink>
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationLink href="#showcase-navigation">
                        2
                      </PaginationLink>
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationNext href="#showcase-navigation" />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </>
            )}
          </Card>
        )}

        {isVisible(
          "feedback",
          "alert",
          "loading",
          "progress",
          "toast",
          "empty",
          "status"
        ) && (
          <Card id="showcase-feedback" className="flex flex-col gap-4 p-5">
            <h2 className="ds-title text-sm text-text-default">
              Feedback &amp; loading
            </h2>
            {isVisible(
              "feedback",
              "alert",
              "loading",
              "progress",
              "toast",
              "empty",
              "status",
              "attachment",
              "marker",
              "message",
              "bubble"
            ) && (
              <>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Alert variant="success">
                    <AlertTitle>Saved</AlertTitle>
                    <AlertDescription>
                      Your changes are up to date.
                    </AlertDescription>
                  </Alert>
                  <Alert variant="error">
                    <AlertTitle>Sync failed</AlertTitle>
                    <AlertDescription>
                      Check your connection and retry.
                    </AlertDescription>
                  </Alert>
                </div>
                <Progress value={62}>
                  <ProgressLabel>Syncing workspace</ProgressLabel>
                  <ProgressValue />
                </Progress>
                <div className="flex items-center gap-4 text-sm">
                  <span className="flex items-center gap-2">
                    <Spinner /> Loading
                  </span>
                  <span className="text-muted-foreground">Skeleton state</span>
                  <Skeleton className="h-4 w-28" />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    toast.add({
                      title: "Mock sync complete",
                      description:
                        "This notification does not change app data.",
                    })
                  }
                >
                  Show toast state
                </Button>
                <Empty className="min-h-36 border">
                  <EmptyHeader>
                    <EmptyTitle>No matching pods</EmptyTitle>
                    <EmptyDescription>
                      Try a different search or clear filters.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
                <Marker variant="separator">
                  <MarkerContent>Today</MarkerContent>
                </Marker>
                <Attachment state="uploading">
                  <AttachmentMedia>
                    <Spinner />
                  </AttachmentMedia>
                  <AttachmentContent>
                    <AttachmentTitle>research-notes.pdf</AttachmentTitle>
                    <AttachmentDescription>
                      Uploading · 62%
                    </AttachmentDescription>
                  </AttachmentContent>
                </Attachment>
                <MessageScrollerProvider autoScroll>
                  <MessageScroller className="h-36 rounded-md border border-border-subtle p-3">
                    <MessageScrollerViewport>
                      <MessageScrollerContent className="gap-3 p-1">
                        <MessageScrollerItem messageId="assistant" scrollAnchor>
                          <MessageGroup>
                            <Message>
                              <MessageContent>
                                <MessageHeader>
                                  Assistant · just now
                                </MessageHeader>
                                <BubbleGroup>
                                  <Bubble>
                                    <BubbleContent>
                                      Here is a mock response with a useful
                                      reference.
                                    </BubbleContent>
                                  </Bubble>
                                </BubbleGroup>
                              </MessageContent>
                            </Message>
                          </MessageGroup>
                        </MessageScrollerItem>
                        <MessageScrollerItem messageId="user">
                          <Message align="end">
                            <MessageContent>
                              <MessageHeader>You · just now</MessageHeader>
                              <Bubble align="end" variant="secondary">
                                <BubbleContent>
                                  Thanks, that helps.
                                </BubbleContent>
                              </Bubble>
                            </MessageContent>
                          </Message>
                        </MessageScrollerItem>
                      </MessageScrollerContent>
                    </MessageScrollerViewport>
                  </MessageScroller>
                </MessageScrollerProvider>
              </>
            )}
          </Card>
        )}

        {isVisible(
          "data",
          "avatar",
          "table",
          "cards",
          "separator",
          "pods",
          "chart",
          "activity"
        ) && (
          <Card
            id="showcase-data-display"
            className="flex min-w-0 flex-col gap-4 p-5"
          >
            <h2 className="ds-title text-sm text-text-default">Data display</h2>
            {isVisible(
              "data",
              "avatar",
              "table",
              "cards",
              "separator",
              "pods"
            ) && (
              <>
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarFallback>AS</AvatarFallback>
                  </Avatar>
                  <AvatarGroup>
                    <Avatar>
                      <AvatarFallback>AS</AvatarFallback>
                    </Avatar>
                    <Avatar>
                      <AvatarFallback>PK</AvatarFallback>
                    </Avatar>
                    <AvatarGroupCount>+3</AvatarGroupCount>
                  </AvatarGroup>
                  <span className="text-sm text-muted-foreground">
                    Workspace members
                  </span>
                </div>
                <Separator />
                <div className="min-w-0 overflow-hidden">
                  <h3 className="mb-2 text-sm font-medium">
                    Weekly pod activity
                  </h3>
                  <ChartContainer
                    className="max-h-56 w-full min-w-0"
                    config={{
                      pods: {
                        label: "Pods",
                        color: "var(--action-primary)",
                      },
                    }}
                  >
                    <AreaChart data={showcaseActivity} accessibilityLayer>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="day" tickLine={false} axisLine={false} />
                      <YAxis allowDecimals={false} width={28} />
                      <RechartsTooltip content={<ChartTooltipContent />} />
                      <Area
                        dataKey="pods"
                        type="monotone"
                        fill="var(--color-pods)"
                        fillOpacity={0.24}
                        stroke="var(--color-pods)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ChartContainer>
                </div>
                <div className="overflow-x-auto">
                  <Table className="min-w-[420px]">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Project</TableHead>
                        <TableHead>Updated</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {INITIAL_PODS.slice(0, 5).map((pod) => (
                        <TableRow key={pod.id}>
                          <TableCell className="font-medium">
                            {pod.title}
                          </TableCell>
                          <TableCell className="text-text-muted capitalize">
                            {pod.category}
                          </TableCell>
                          <TableCell className="text-text-muted">
                            {pod.project}
                          </TableCell>
                          <TableCell className="text-text-muted">
                            {pod.updatedLabel}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </Card>
        )}

        {isVisible(
          "overlays",
          "dialog",
          "tooltip",
          "accordion",
          "collapsible",
          "separator",
          "dropdown",
          "context menu",
          "sheet",
          "hover card",
          "navigation menu"
        ) && (
          <Card id="showcase-overlays" className="flex flex-col gap-4 p-5">
            <h2 className="ds-title text-sm text-text-default">
              Overlays &amp; disclosure
            </h2>
            {isVisible(
              "overlays",
              "dialog",
              "tooltip",
              "accordion",
              "collapsible",
              "separator",
              "dropdown",
              "context menu",
              "sheet",
              "hover card",
              "navigation menu"
            ) && (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <Dialog>
                    <DialogTrigger render={<Button variant="outline" />}>
                      Open dialog
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Confirm example</DialogTitle>
                        <DialogDescription>
                          This is a preview only; no data will be changed.
                        </DialogDescription>
                      </DialogHeader>
                    </DialogContent>
                  </Dialog>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger render={<Button variant="secondary" />}>
                        Hover or focus me
                      </TooltipTrigger>
                      <TooltipContent>
                        Helpful contextual guidance
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="outline" />}>
                      More actions
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem>Rename</DropdownMenuItem>
                      <DropdownMenuItem>Duplicate</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Sheet>
                    <SheetTrigger render={<Button variant="outline" />}>
                      Open sheet
                    </SheetTrigger>
                    <SheetContent>
                      <SheetHeader>
                        <SheetTitle>Quick preview</SheetTitle>
                        <SheetDescription>
                          A responsive side panel for secondary tasks.
                        </SheetDescription>
                      </SheetHeader>
                    </SheetContent>
                  </Sheet>
                  <HoverCard>
                    <HoverCardTrigger render={<Button variant="ghost" />}>
                      Preview project
                    </HoverCardTrigger>
                    <HoverCardContent>
                      <strong>Design system</strong>
                      <p className="mt-1 text-muted-foreground">
                        12 pods · updated recently
                      </p>
                    </HoverCardContent>
                  </HoverCard>
                </div>
                <NavigationMenu>
                  <NavigationMenuList>
                    <NavigationMenuItem>
                      <NavigationMenuTrigger>Browse</NavigationMenuTrigger>
                      <NavigationMenuContent>
                        <div className="w-52 p-3 text-sm">
                          Projects · Recent · Favorites
                        </div>
                      </NavigationMenuContent>
                    </NavigationMenuItem>
                  </NavigationMenuList>
                </NavigationMenu>
                <ContextMenu>
                  <ContextMenuTrigger className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                    Right-click or use the context-menu key here
                  </ContextMenuTrigger>
                  <ContextMenuContent>
                    <ContextMenuItem>Open pod</ContextMenuItem>
                    <ContextMenuItem>Copy link</ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenu>
                <Accordion className="max-w-xl">
                  <AccordionItem value="details">
                    <AccordionTrigger>Accordion disclosure</AccordionTrigger>
                    <AccordionContent>
                      Use this pattern for optional details that should not
                      compete with the main content.
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
                <Collapsible>
                  <CollapsibleTrigger className="text-sm font-medium">
                    Show more details
                  </CollapsibleTrigger>
                  <CollapsibleContent className="pt-2 text-sm text-muted-foreground">
                    Collapsible content is revealed on demand.
                  </CollapsibleContent>
                </Collapsible>
              </>
            )}
          </Card>
        )}

        {isVisible("design profile", "palette", "typography") && (
          <Card className="flex flex-col gap-3 p-5">
            <h2 className="ds-title text-sm text-text-default">
              {mode === "profile" ? "Design profile" : "Current app"}
            </h2>
            {mode === "profile" ? (
              <div className="flex flex-wrap gap-2">
                <DsBadge>
                  {palette === "nd" ? "Nordic Dark" : "Nordic Light"}
                </DsBadge>
                <DsBadge variant="secondary">Design profile fonts</DsBadge>
                <DsBadge variant="outline">Serif titles off</DsBadge>
                <DsBadge variant="info">Compact</DsBadge>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Badge>
                  {palette === "nd" ? "Nordic Dark" : "Nordic Light"}
                </Badge>
                <Badge variant="secondary">Current app fonts</Badge>
                <Badge variant="outline">Serif titles off</Badge>
                <Badge variant="ghost">Compact</Badge>
              </div>
            )}
            <p className="ds-mono text-[11px] text-text-muted">
              BODY DM SANS · TITLE BRICOLAGE GROTESQUE · MONO DM MONO
            </p>
          </Card>
        )}

        {isVisible("buttons") && (
          <Card id="showcase-buttons" className="flex flex-col gap-4 p-5">
            <h2 className="ds-title text-sm text-text-default">Buttons</h2>
            <p className="text-[11px] text-text-muted">
              {mode === "profile"
                ? "Copied ds Button — hover, press and check every state."
                : "Hover, press and focus any key to check its states."}
            </p>
            {mode === "profile" ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <DsButton variant="primary" size="sm">
                    Primary
                  </DsButton>
                  <DsButton variant="secondary" size="sm">
                    Secondary
                  </DsButton>
                  <DsButton variant="quiet" size="sm">
                    Quiet
                  </DsButton>
                  <DsButton variant="ghost" size="sm">
                    Ghost
                  </DsButton>
                  <DsButton variant="destructive" size="sm">
                    Destructive
                  </DsButton>
                  <DsButton variant="destructiveOutline" size="sm">
                    Destructive outline
                  </DsButton>
                  <DsButton variant="destructiveGhost" size="sm">
                    Destructive ghost
                  </DsButton>
                  <DsButton variant="secondary" size="sm" disabled>
                    Disabled
                  </DsButton>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <DsButton variant="iconPrimary" aria-label="Mock icon button">
                    +
                  </DsButton>
                  <DsButton
                    variant="iconGhost"
                    aria-label="Mock ghost icon button"
                  >
                    ⋯
                  </DsButton>
                  <DsButton variant="primary" size="sm" state="loading">
                    Loading
                  </DsButton>
                  <DsButton variant="primary" size="sm" state="success">
                    Saved
                  </DsButton>
                  <DsButton variant="primary" size="sm" state="error">
                    Try again
                  </DsButton>
                  <DsButton
                    variant="primary"
                    size="sm"
                    state="progress"
                    progress={60}
                  >
                    Progress
                  </DsButton>
                  <DsButton variant="secondary" size="sm" state="confirm">
                    Confirm
                  </DsButton>
                  <DsButton variant="secondary" size="sm" state="hold">
                    Hold
                  </DsButton>
                  <DsButton
                    variant="secondary"
                    size="sm"
                    state="cooldown"
                    cooldown={30}
                  >
                    Resend
                  </DsButton>
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="primary" size="sm">
                    Primary
                  </Button>
                  <Button variant="secondary" size="sm">
                    Secondary
                  </Button>
                  <Button variant="outline" size="sm">
                    Outline
                  </Button>
                  <Button variant="ghost" size="sm">
                    Ghost
                  </Button>
                  <Button variant="destructive" size="sm">
                    Destructive
                  </Button>
                  <Button variant="secondary" size="sm" disabled>
                    Disabled
                  </Button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="primary">Default size</Button>
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label="Mock icon button"
                  >
                    +
                  </Button>
                  <Button variant="ghost" aria-label="Mock ghost icon button">
                    ⋯
                  </Button>
                </div>
              </>
            )}
          </Card>
        )}

        {isVisible("badges", "feedback", "status") && (
          <Card className="flex flex-col gap-4 p-5">
            <h2 className="ds-title text-sm text-text-default">Badges</h2>
            {mode === "profile" ? (
              <div className="flex flex-wrap items-center gap-2">
                <DsBadge>Default</DsBadge>
                <DsBadge variant="secondary">Secondary</DsBadge>
                <DsBadge variant="destructive">Destructive</DsBadge>
                <DsBadge variant="outline">Outline</DsBadge>
                <DsBadge variant="good">Good</DsBadge>
                <DsBadge variant="warn">Warn</DsBadge>
                <DsBadge variant="bad">Bad</DsBadge>
                <DsBadge variant="info">Info</DsBadge>
                <DsBadge variant="support">Support</DsBadge>
                <DsBadge variant="note">Note</DsBadge>
                <DsBadge variant="supportOutline">Support outline</DsBadge>
                <DsBadge variant="noteOutline">Note outline</DsBadge>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <Badge>Default</Badge>
                <Badge variant="secondary">Secondary</Badge>
                <Badge variant="destructive">Destructive</Badge>
                <Badge variant="outline">Outline</Badge>
                <Badge variant="ghost">Ghost</Badge>
                <Badge variant="link">Link</Badge>
              </div>
            )}
          </Card>
        )}

        {isVisible("form controls", "forms", "search", "combobox", "input") && (
          <Card className="flex flex-col gap-4 p-5">
            <h2 className="ds-title text-sm text-text-default">
              Form controls
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                aria-label="Mock input"
                placeholder="Mock input"
                className="showcase-text-field w-48"
              />
              <CreatableCombobox
                value={category}
                onValueChange={setCategory}
                options={options}
                ariaLabel="Creatable category"
                placeholder="Search or create category"
                className="showcase-creatable-field w-48 text-sm"
                showClear={false}
              />
              <Select defaultValue={projectOptions[0].value}>
                <SelectTrigger
                  aria-label="Mock project select"
                  className="showcase-select-trigger w-48"
                >
                  <SelectValue placeholder="Select a project" />
                </SelectTrigger>
                <SelectContent>
                  {projectOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Textarea
              aria-label="Mock textarea"
              placeholder="Mock textarea"
              className="showcase-textarea max-w-md"
            />
          </Card>
        )}

        {isVisible("table", "data display", "pods") && (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <Table className="min-w-[420px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Updated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {INITIAL_PODS.slice(0, 5).map((pod) => (
                    <TableRow key={pod.id}>
                      <TableCell className="font-medium">{pod.title}</TableCell>
                      <TableCell className="text-text-muted capitalize">
                        {pod.category}
                      </TableCell>
                      <TableCell className="text-text-muted">
                        {pod.project}
                      </TableCell>
                      <TableCell className="text-text-muted">
                        {pod.updatedLabel}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        )}
      </div>
      <Toaster />
    </section>
  )
}
