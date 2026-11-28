import { Badge } from "@/components/ui/badge"
import { getCategoryBadgeStyle } from "@/lib/constants"
import type { Category } from "@/lib/types"

export function CategoryBadge({ category }: { category: Category }) {
  return <Badge style={getCategoryBadgeStyle(category)}>{category}</Badge>
}
