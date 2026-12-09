from starlette.exceptions import HTTPException
from starlette.responses import JSONResponse


class UploadBodyLimit:
    def __init__(self, app, max_bytes: int):
        self.app = app
        self.max_bytes = max_bytes

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or (scope["method"], scope["path"]) not in {
            ("POST", "/api/resumes"), ("PUT", "/api/profile/avatar"),
        }:
            await self.app(scope, receive, send)
            return

        headers = dict(scope["headers"])
        quoted_size = headers.get(b"content-length", b"")
        if quoted_size.isdigit() and int(quoted_size) > self.max_bytes:
            response = JSONResponse({"detail": "This upload exceeds the permitted request size."}, status_code=413)
            await response(scope, receive, send)
            return

        received = 0

        async def limited_receive():
            nonlocal received
            event = await receive()
            received += len(event.get("body", b""))
            if received > self.max_bytes:
                raise HTTPException(413, "This upload exceeds the permitted request size.")
            return event

        await self.app(scope, limited_receive, send)
