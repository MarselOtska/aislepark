"""Local controller adapter. Never operates a motor or bypasses safety interlocks."""
import json
import os
from urllib.request import Request, build_opener, HTTPRedirectHandler, ProxyHandler


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def authorize_exit(ticket, observed_plate, port=3000):
    """Call once after the operator confirms the vehicle. Fail closed on any error."""
    try:
        token = os.environ["GATE_TOKEN"]
        body = json.dumps(dict(action="claim", id=ticket, plate=observed_plate)).encode()
        request = Request(f"http://127.0.0.1:{int(port)}/api/lot", body,
                          {"Authorization": "Bearer " + token, "Content-Type": "application/json"})
        with build_opener(ProxyHandler({}), NoRedirect).open(request, timeout=2) as response:
            result = json.load(response)
            return result == {"authorized": True, "matched": True, "simulation": False}
    except (OSError, ValueError, KeyError, TypeError):
        return False
