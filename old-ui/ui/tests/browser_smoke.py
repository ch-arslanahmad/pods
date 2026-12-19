"""Run against the UI dev server with Python Playwright and Chromium installed."""

from playwright.sync_api import sync_playwright
from urllib.parse import parse_qs, urlsplit


def main():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page()
        projects = []
        actions = []
        pod = {
            "id": 42, "pod_name": "Safety sample", "category": "workflow",
            "project": None, "content": "# Markdown heading\n\n**Bold** [bad](javascript:alert(1)) <script>window.pwned=1</script>\n\n- First item\n- Second item\n\n`inline code`\n\n```js\nconst x = 1\n```",
            "created_at": "2026-01-01", "updated_at": "2026-01-01", "pinned": False,
        }
        second_pod = {
            "id": 43, "pod_name": "Bulk survivor", "category": "general",
            "project": None, "content": "Still active after partial delete.",
            "created_at": "2026-01-02", "updated_at": "2026-01-02", "pinned": False,
        }
        pod_store = {42: pod, 43: second_pod}
        deleted_ids = set()
        patch_bodies = []

        def handle(route):
            request = route.request
            path = request.url.split("?")[0]
            if path.endswith("/api/ping"):
                data = "pong"
            elif path.endswith("/api/categories"):
                data = ["workflow"]
            elif "/api/projects" in path:
                if request.method == "POST":
                    projects.append(request.post_data_json["name"])
                elif request.method == "PATCH":
                    projects[0] = request.post_data_json["name"]
                data = {
                    "items": projects,
                    "counts": {name: 0 for name in projects},
                    "page": 1, "size": 12, "totalElements": len(projects),
                    "totalPages": 1, "first": True, "last": True,
                }
            elif path.endswith("/api/pods"):
                filters = parse_qs(urlsplit(request.url).query)
                items = [
                    item for pod_id, item in pod_store.items()
                    if pod_id not in deleted_ids
                    and not (filters.get("pinned") == ["true"] and not item["pinned"])
                    and not (filters.get("projectless") == ["true"] and item["project"])
                ]
                data = {
                    "items": items, "page": 1, "size": 20, "totalElements": len(items),
                    "totalPages": 1, "first": True, "last": True,
                }
            elif path.startswith("http://127.0.0.1:5178/api/pods/"):
                pod_id = int(path.rsplit("/", 1)[1])
                if request.method == "DELETE":
                    if pod_id == 43:
                        route.fulfill(status=500, json={"success": False, "error": "fixture delete failure"})
                        return
                    deleted_ids.add(pod_id)
                    data = {"deleted": True}
                    route.fulfill(json={"success": True, "data": data})
                    return
                item = pod_store[pod_id]
                if request.method == "PATCH":
                    patch_bodies.append(request.post_data_json)
                    item.update(request.post_data_json)
                data = item
            elif path.endswith("/api/oauth/status"):
                data = [{
                    "client_id": "example", "client_name": "Example client",
                    "connected": False, "connected_at": None,
                    "last_used_at": None, "expires_at": None,
                }]
            elif path.endswith("/api/owner/login"):
                assert request.post_data_json["password"] == "test-password"
                data = {"csrf": "test-csrf"}
            elif path.endswith("/api/owner/oauth/example/rotate"):
                assert request.headers.get("x-csrf-token") == "test-csrf"
                actions.append("rotate")
                data = {"secret": "test-secret"}
            elif path.endswith("/api/owner/oauth/example/revoke"):
                assert request.headers.get("x-csrf-token") == "test-csrf"
                actions.append("revoke")
                data = {"revoked": True}
            elif path.endswith("/api/tunnel"):
                data = {"providers": []}
            else:
                route.fulfill(status=404, json={"success": False, "error": "unknown"})
                return
            route.fulfill(json={"success": True, "data": data})

        page.route("**/api/**", handle)
        page.goto("http://127.0.0.1:5178/ui/pods", wait_until="networkidle")
        assert page.locator("nav[aria-label='Primary'] .active").inner_text() == "Pods"
        page.goto("http://127.0.0.1:5178/ui/projects", wait_until="networkidle")
        assert page.locator("nav[aria-label='Primary'] .active").inner_text() == "Projects"
        page.get_by_label("New project name").fill("sample")
        page.get_by_role("button", name="Create", exact=True).click()
        page.get_by_role("button", name="Rename sample").click()
        page.get_by_label("Rename project").fill("renamed")
        page.get_by_role("button", name="Save", exact=True).click()
        page.get_by_role("button", name="Rename renamed").wait_for()
        page.set_viewport_size({"width": 375, "height": 700})
        page.get_by_role("button", name="Navigation menu").click()
        navigation = page.get_by_role("navigation", name="Mobile primary")
        assert navigation.is_visible()
        navigation.get_by_role("button", name="Pods").click()
        assert page.url.endswith("/pods")
        if page.get_by_role("button", name="Switch to Nordic Dark").count():
            page.get_by_role("button", name="Switch to Nordic Dark").click()
        assert page.locator("html").get_attribute("data-palette") == "nd"
        assert page.get_by_role("button", name="Settings").is_disabled()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.get_by_role("button", name="Without a project").click()
        page.get_by_role("button", name="Actions for Safety sample").click()
        page.get_by_role("menuitem", name="Pin", exact=True).click()
        page.get_by_label("Pinned").wait_for()
        page.get_by_role("button", name="Pinned pods").click()
        page.get_by_role("heading", name="Safety sample").wait_for()
        page.get_by_role("button").filter(has=page.get_by_role("heading", name="Safety sample")).click()
        page.get_by_label("Title").fill("Edited safety sample")
        page.get_by_role("button", name="Save", exact=True).click()
        assert pod["category"] == "workflow"
        assert patch_bodies[-1] == {"pod_name": "Edited safety sample"}
        page.get_by_label("Title").fill("Unsaved safety sample")
        page.get_by_role("button", name="Back").click()
        assert page.get_by_role("alertdialog", name="Unsaved changes").is_visible()
        page.get_by_role("button", name="Keep editing").click()
        assert page.get_by_label("Title").input_value() == "Unsaved safety sample"
        page.get_by_role("button", name="Preview").click()
        assert page.locator("strong").get_by_text("Bold").is_visible()
        markdown = page.locator(".pod-markdown")
        assert markdown.locator("h1").inner_text() == "Markdown heading"
        assert markdown.locator("ul > li").count() == 2
        assert markdown.locator("pre code").inner_text().strip() == "const x = 1"
        assert markdown.locator("code").first.evaluate(
            "element => getComputedStyle(element).backgroundColor"
        ) != "rgba(0, 0, 0, 0)"
        assert not page.evaluate("Boolean(window.pwned)")
        assert not page.locator('a[href^="javascript:"]').count()
        page.keyboard.press("Tab")
        assert page.evaluate("document.activeElement !== document.body")
        assert page.evaluate("parseFloat(getComputedStyle(document.activeElement).outlineWidth) > 0")
        page.goto("http://127.0.0.1:5178/ui/connections", wait_until="networkidle")
        page.get_by_role("button", name="Rotate", exact=True).click()
        page.get_by_label("Owner password").fill("test-password")
        page.get_by_role("button", name="Confirm rotate").click()
        page.get_by_text("test-secret").wait_for()
        page.get_by_role("button", name="Done", exact=True).click()
        assert page.get_by_text("test-secret").count() == 0
        page.get_by_role("button", name="Revoke", exact=True).click()
        page.get_by_role("button", name="Cancel", exact=True).click()
        assert actions == ["rotate"]
        page.get_by_role("button", name="Revoke", exact=True).click()
        page.get_by_label("Owner password").fill("test-password")
        page.get_by_role("button", name="Confirm revoke").click()
        page.get_by_role("button", name="Confirm revoke").wait_for(state="hidden")
        assert actions == ["rotate", "revoke"]
        page.goto("http://127.0.0.1:5178/ui/pods", wait_until="networkidle")
        page.get_by_label("Multi-select").click()
        page.get_by_label("Select all visible pods").click()
        page.get_by_label("Delete selected").click()
        page.get_by_role("dialog", name="Delete 2 pods?").get_by_role("button", name="Delete").click()
        page.get_by_text("Deleted 1; 1 failed.", exact=True).wait_for()
        assert page.get_by_role("heading", name="Bulk survivor").is_visible()
        assert page.get_by_text("1 selected", exact=True).is_visible()
        page.route("**/api/**", lambda route: route.fulfill(
            status=500, json={"success": False, "error": "offline"}
        ))
        page.goto("http://127.0.0.1:5178/ui/pods", wait_until="networkidle")
        assert page.get_by_text("Your library has not been confirmed empty.").is_visible()
        assert page.get_by_role("button", name="Create your first pod").count() == 0
        page.set_viewport_size({"width": 1440, "height": 1000})
        page.goto("http://127.0.0.1:5178/ui/showcase", wait_until="networkidle")
        assert page.get_by_role("navigation", name="Component groups").is_visible()
        assert page.get_by_role("heading", name="Buttons").is_visible()
        assert page.get_by_role("heading", name="Forms & search").is_visible()
        for state in ("loading", "success", "error", "progress", "confirm", "hold"):
            assert page.locator(f"#showcase-buttons [data-state='{state}']").count() == 1
        assert page.locator("#showcase-buttons [data-cooldown='30']").is_disabled()
        progress_button = page.get_by_role("button", name="Progress")
        assert progress_button.inner_text() == "Progress"
        assert progress_button.evaluate(
            "element => getComputedStyle(element).backgroundImage"
        ).startswith("linear-gradient")
        category_select = page.get_by_role("combobox", name="Showcase category")
        project_select = page.get_by_role("combobox", name="Showcase project")
        assert category_select.count() == 1
        assert project_select.count() == 1
        assert category_select.get_attribute("class") == project_select.get_attribute("class")
        assert page.get_by_role("textbox", name="Example title").get_attribute("class").find("showcase-text-field") >= 0
        assert page.get_by_role("textbox", name="Example description").get_attribute("class").find("showcase-textarea") >= 0
        assert page.get_by_role("checkbox", name="Keep in sync").evaluate(
            "element => element.getBoundingClientRect().width"
        ) >= 20
        assert page.get_by_role("heading", name="Weekly pod activity").is_visible()
        assert page.get_by_text("Workspace", exact=True).is_visible()
        assert page.locator("[data-slot='message-scroller']").is_visible()
        page.get_by_role("button", name="Show toast state").click()
        assert page.get_by_text("Mock sync complete").is_visible()
        page.get_by_role("textbox", name="Search components").fill("accordion")
        assert page.get_by_text("Accordion disclosure").is_visible()
        assert page.get_by_role("heading", name="Buttons").count() == 0
        page.get_by_role("textbox", name="Search components").fill("")
        if page.get_by_role("button", name="Switch to Nordic Dark").count():
            page.get_by_role("button", name="Switch to Nordic Dark").click()
        scope = page.locator(".ds-scope")
        assert scope.get_attribute("data-ds-mode") == "dark"
        colors = scope.evaluate(
            "element => ({background: getComputedStyle(element).backgroundColor, color: getComputedStyle(element).color})"
        )
        assert colors["background"] == "rgb(16, 22, 32)"
        assert colors["color"] == "rgb(226, 233, 240)"
        card_background = scope.locator("[data-slot='card']").first.evaluate(
            "element => getComputedStyle(element).backgroundColor"
        )
        assert card_background == "rgb(21, 30, 41)"
        primary_button = scope.locator("#showcase-buttons .btn-primary").first
        primary_button_style = primary_button.evaluate(
            "element => ({backgroundImage: getComputedStyle(element).backgroundImage, cursor: getComputedStyle(element).cursor})"
        )
        assert primary_button_style["backgroundImage"] != "none"
        assert primary_button_style["cursor"] == "pointer"
        page.set_viewport_size({"width": 390, "height": 844})
        mobile_widths = page.evaluate(
            """() => ({
              viewport: document.documentElement.clientWidth,
              scroll: document.documentElement.scrollWidth,
              offenders: [...document.querySelectorAll('body *')]
                .map(element => ({tag: element.tagName, cls: typeof element.className === 'string' ? element.className : '', right: element.getBoundingClientRect().right}))
                .filter(element => element.right > innerWidth + 1)
                .slice(0, 8)
            })"""
        )
        assert mobile_widths["scroll"] <= mobile_widths["viewport"], mobile_widths
        browser.close()


if __name__ == "__main__":
    main()
