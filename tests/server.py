"""Instagram-shaped mock pages for testing the script locally."""
import http.server, pathlib
JS = pathlib.Path(__file__).parent.parent / "friends-only-feed.user.js"
def post(id, user, extra="", caption="nice day"):
    return (f'<article id="{id}"><div><img alt="{user}&#39;s profile picture"><a href="/{user}/"><span>{user}</span></a>{extra}</div>'
            f'<video></video><section><button>Like</button><svg aria-label="Repost"></svg></section><span>{caption}</span></article>')
NAV = '<nav style="display:flex;justify-content:space-evenly;width:390px">' + "".join(
    f'<div id="slot{i}"><span><a id="{i}" href="{h}" style="display:block;width:48px">{i[3:]}</a></span></div>'
    for i, h in [("navhome", "/"), ("navexp", "/explore/"), ("navreels", "/reels/"), ("navdm", "/direct/inbox/")]) + '</nav>'
CLOSE = '<button id="{0}"><svg aria-label="Close"></svg></button>'
BANNER = ('<div id="banner" style="position:fixed;bottom:50px"><div><svg></svg><span>Instagram</span><span>Get the full experience</span></div>'
  '<div><button><div>Use the app</div></button>' + CLOSE.format("x1") + '</div></div>'
  '<header id="top"><a id="logo" href="/">Instagram</a><div id="topbtn"><a href="https://applink.instagram.com/x">Open app</a></div></header>')
POPUP = ('<div id="layer">' + CLOSE.format("x2") + '<div role="dialog" aria-label="See full profile in the app"><span>See full profile in the app</span>'
  '<button>Open Instagram</button></div></div><script>document.body.style.overflow="hidden";x2.onclick=()=>{document.body.style.overflow="";document.body.dataset.closed=1;layer.remove()}</script>')
STUCK = ('<div id="layer"><div role="dialog"><button>Open app</button></div></div><script>document.body.style.overflow="hidden"</script>')
SAFE = ('<div role="dialog" id="sheet"><button>Copy link</button><input></div><div role="row"><div role="button" id="dm"><span>use the app</span></div></div>')
HOME = ('<main><div id="tray"><a href="/stories/amy/">amy</a></div><div id="feed">'
  + post("friend","amy") + post("friendreel","bob",'<a href="/reel/AAA/">x</a>')
  + post("sugg","brand","<span>Suggested for you</span>") + post("ad","shop","<span>Sponsored</span>")
  + post("follow","rando","<button><div>Follow</div></button>")
  + post("repost","stranger",'<svg aria-label="Repost"></svg>')
  + post("repostfriend","amy",'<svg aria-label="Repost"></svg>')
  + post("captiontrap","cat",caption="Follow") + post("usertrap","ad")
  + '<div id="carousel"><div><h2>Suggested for you</h2></div><ul><li>x</li></ul></div>'
  + '</div><div id="loader" role="progressbar">loading</div></main>')
EXPLORE = '<main><nav><input type="text" placeholder="Search"><div id="res" style="height:16px;overflow:auto"><a href="/zed/">zed</a></div></nav><div><a id="g1" href="/p/X/">p</a><a id="g2" href="/reel/Y/">r</a></div><a id="person" href="/amy/">amy</a></main>'
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        p = self.path.split("?")[0]
        if p == "/script.js": body, t = JS.read_bytes(), "text/javascript"
        elif p == "/test": body, t = (pathlib.Path(__file__).parent / "test.html").read_bytes(), "text/html"
        else:
            m = HOME if p == "/" else EXPLORE if p.startswith("/explore") else ("<main>"+post("single","amy")+"<div id='more'><div><span>More posts from <a href='/amy/'>amy</a></span></div><a href='/p/Q/'>q</a></div></main>") if p.startswith("/p/") else f"<main><h1>{p}</h1><a id='r' href='/reel/BBB/'>reel</a><a id='au' href='/reels/audio/123/'>audio</a></main>"
            m += {"/popup": POPUP, "/stuck": STUCK, "/safe": SAFE}.get(p, BANNER if p == "/" else "")
            body, t = f'<!doctype html><html><head><script src="/script.js"></script></head><body>{NAV}{m}</body></html>'.encode(), "text/html"
        self.send_response(200); self.send_header("Content-Type", t); self.send_header("Cache-Control","no-store"); self.end_headers(); self.wfile.write(body)
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(("127.0.0.1", 8765), H).serve_forever()
