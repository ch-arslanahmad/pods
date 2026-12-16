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
            "id": 42, "pod_name": "Safety sample", "category": "general",
            "project": None, "content": "**Bold** [bad](javascript:alert(1)) <script>window.pwned=1</script>",
            "created_at": "2026-01-01", "updated_at": "2026-01-01", "pinned": False,
        }

        def handle(route):
            request = route.request
            path = request.url.split("?")[0]
            if path.endswith("/api/ping"):
                data = "pong"
            elif path.endswith("/api/categories"):
                data = []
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
                items = [] if filters.get("pinned") == ["true"] and not pod["pinned"] else [pod]
                data = {
                    "items": items, "page": 1, "size": 20, "totalElements": len(items),
                    "totalPages": 1, "first": True, "last": True,
                }
            elif path.endswith("/api/pods/42"):
                if request.method == "PATCH":
                    pod.update(request.post_data_json)
                data = pod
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
        page.get_by_role("button", name="Create project").click()
        page.get_by_role("button", name="Rename sample").click()
        page.get_by_label("Rename project").fill("renamed")
        page.get_by_role("button", name="Save name").click()
        page.get_by_role("button", name="Rename renamed").wait_for()
        page.set_viewport_size({"width": 375, "height": 700})
        page.get_by_role("button", name="Navigation menu").click()
        navigation = page.get_by_role("navigation", name="Mobile primary")
        assert navigation.is_visible()
        navigation.get_by_role("button", name="Pods").click()
        assert page.url.endswith("/pods")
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
        page.get_by_role("button", name="Preview").click()
        assert page.locator("strong").get_by_text("Bold").is_visible()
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
        browser.close()


if __name__ == "__main__":
    main()
