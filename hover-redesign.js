/// <reference path="./plugin.d.ts" />
/// <reference path="./app.d.ts" />
/// <reference path="./core.d.ts" />

// Hover Redesign
// Replaces Seanime's hover card on anime posters with a cleaner one:
// your progress, your rating, the romaji title, season | type, and the next episode.
// Everything runs inside the page through a small injected script, so it reacts instantly.

function init() {
    $ui.register((ctx) => {
        function hrClient() {
            var VERSION = "1.4.0"
            if (window.__hrClient === VERSION) return
            // An older copy of this script is still running in the page: stop it and clean up after it
            if (typeof window.__hrDispose === "function") {
                try {
                    window.__hrDispose()
                } catch (e) {
                    // nothing to stop
                }
            }
            Array.prototype.forEach.call(document.querySelectorAll("[data-hr-style], .hr-over"), function (el) { el.remove() })
            window.__hrClient = VERSION

            var CARD = '[data-media-entry-card-container][data-media-type="anime"]'
            var CACHE_KEY = "hover-redesign-cache-v1"
            var STALE_MS = 3 * 60 * 60 * 1000
            var RETRY_MS = 60 * 1000
            var MAX_CACHE = 500

            var FORMATS = {
                TV: "TV Show",
                TV_SHORT: "TV Short",
                MOVIE: "Movie",
                SPECIAL: "Special",
                OVA: "OVA",
                ONA: "ONA",
                MUSIC: "Music",
            }

            var ICON_ADD = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>'
            var ICON_EDIT = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>'
            var ICON_LINK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>'
            var ICON_STAR = '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="m12 2.5 2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8Z"/></svg>'
            var ICON_HEART = '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2 0 3.5 1 5.4 3 1.9-2 3.4-3 5.4-3 3.6 0 5.7 3.7 4.2 7.2C19.500 16.400 12 21 12 21Z"/></svg>'
            var ICON_RADIO = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4"/><path d="M7.8 16.2a6 6 0 0 1 0-8.4"/><path d="M19.1 4.9a10 10 0 0 1 0 14.2"/><path d="M4.9 19.1a10 10 0 0 1 0-14.2"/></svg>'

            var CSS =
                "[data-media-entry-card-hover-popup]{opacity:0!important;pointer-events:none!important}" +
                ".hr-over{position:absolute;top:0;left:0;width:100%;aspect-ratio:6/8;z-index:16;box-sizing:border-box;" +
                "border-radius:var(--radius,0.5rem);overflow:hidden;opacity:0;transition:opacity .15s;pointer-events:none;" +
                "display:flex;flex-direction:column;justify-content:space-between;padding:.5rem;" +
                "background:linear-gradient(to top,rgba(0,0,0,.95),rgba(0,0,0,.6) 60%,rgba(0,0,0,.72))}" +
                "[data-media-entry-card-container]:hover>.hr-over{opacity:1}" +
                ".hr-top{display:flex;justify-content:space-between;align-items:flex-start;gap:.4rem;min-height:1.5rem}" +
                ".hr-pill{display:inline-flex;align-items:center;gap:.25rem;font-size:.78rem;font-weight:700;line-height:1;" +
                "padding:.3rem .5rem;border-radius:.5rem;background:rgba(0,0,0,.6);color:#fff;border:1px solid rgba(255,255,255,.12)}" +
                ".hr-rate{color:#fcd34d}" +
                ".hr-status{position:absolute;left:50%;top:.5rem;transform:translateX(-50%);width:1.7rem;height:1.7rem;pointer-events:auto;cursor:default;" +
                "border-radius:9999px;display:flex;align-items:center;justify-content:center;color:#fff;box-shadow:0 2px 8px rgba(0,0,0,.5)}" +
                ".hr-status::after{content:attr(data-tip);position:absolute;top:2.1rem;left:50%;transform:translateX(-50%);white-space:nowrap;" +
                "font-size:.72rem;font-weight:600;padding:.25rem .5rem;border-radius:.4rem;background:rgba(9,9,11,.95);color:#fff;" +
                "border:1px solid rgba(255,255,255,.12);opacity:0;pointer-events:none;transition:opacity .12s}" +
                ".hr-status:hover::after{opacity:1}" +
                ".hr-status.hr-rel{background:#6152df}" +
                ".hr-status.hr-nyr{background:#52525b}" +
                ".hr-bottom{display:flex;flex-direction:column;gap:.2rem;min-width:0}" +
                ".hr-jp{font-size:1.05rem;font-weight:800;line-height:1.2;color:#fff;overflow:hidden;display:-webkit-box;" +
                "-webkit-line-clamp:3;-webkit-box-orient:vertical;word-break:break-word}" +
                ".hr-en{font-size:.76rem;line-height:1.25;color:rgba(255,255,255,.75);overflow:hidden;display:-webkit-box;" +
                "-webkit-line-clamp:2;-webkit-box-orient:vertical}" +
                ".hr-meta{font-size:.75rem;color:rgba(255,255,255,.62)}" +
                ".hr-next{font-size:.75rem;font-weight:600;color:#a5b4fc}" +
                ".hr-foot{display:flex;align-items:center;gap:.5rem;margin-top:.3rem}" +
                ".hr-btn{pointer-events:auto;display:inline-flex;align-items:center;justify-content:center;flex:none;width:2rem;height:2rem;" +
                "border-radius:.5rem;background:rgba(255,255,255,.16);color:#fff;cursor:pointer;text-decoration:none;border:0;padding:0}" +
                ".hr-btn:hover{background:rgba(255,255,255,.3);color:#fff}" +
                ".hr-lists{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}" +
                ".hr-lists-btn{height:2.25rem;padding:0 .8rem;border-radius:.5rem;border:1px solid rgba(255,255,255,.14);" +
                "background:rgba(255,255,255,.06);color:#e4e4e7;font-size:.8rem;cursor:pointer;white-space:nowrap}" +
                ".hr-lists-btn:hover{background:rgba(255,255,255,.12)}" +
                ".hr-lists-pop{position:absolute;bottom:calc(100% + .4rem);left:50%;transform:translateX(-50%);min-width:12rem;max-width:20rem;" +
                "max-height:13rem;overflow:auto;background:#0c0c0f;border:1px solid rgba(255,255,255,.14);border-radius:.6rem;padding:.3rem;" +
                "z-index:100;box-shadow:0 8px 24px rgba(0,0,0,.6)}" +
                ".hr-lists-pop[hidden]{display:none}" +
                ".hr-lists-row{display:flex;align-items:center;gap:.5rem;padding:.4rem .5rem;border-radius:.4rem;cursor:pointer;font-size:.85rem;color:#e4e4e7}" +
                ".hr-lists-row:hover{background:rgba(255,255,255,.08)}" +
                ".hr-m .hr-lists-row input{width:1rem;height:1rem;padding:0;border:0;background:transparent;accent-color:#6152df;cursor:pointer;-webkit-appearance:checkbox;appearance:auto}" +
                ".hr-m-back{position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483000;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:1rem}" +
                ".hr-m{position:relative;width:min(44rem,100%);box-sizing:border-box;background:#0b0b0e;border:1px solid rgba(255,255,255,.1);border-radius:1rem;" +
                "padding:1.5rem;box-shadow:0 20px 60px rgba(0,0,0,.7);color:#e4e4e7;max-height:96vh;overflow:visible}" +
                ".hr-m-title{font-size:1.25rem;font-weight:600;color:#d4d4d8;margin:0 2.5rem 1.1rem 0;line-height:1.3}" +
                ".hr-m-x{position:absolute;top:1rem;right:1rem;width:2rem;height:2rem;border:0;border-radius:.5rem;background:transparent;color:#a1a1aa;cursor:pointer;font-size:1.3rem;line-height:1}" +
                ".hr-m-x:hover{background:rgba(255,255,255,.08);color:#fff}" +
                ".hr-m-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem}" +
                "@media (max-width:560px){.hr-m-grid{grid-template-columns:minmax(0,1fr)}}" +
                ".hr-m-field label{display:block;font-weight:600;font-size:.85rem;margin-bottom:.35rem;color:#e4e4e7}" +
                ".hr-m input,.hr-m select{width:100%;height:2.6rem;box-sizing:border-box;background:#101013;color:#e4e4e7;" +
                "border:1px solid rgba(255,255,255,.14);border-radius:.55rem;padding:0 .75rem;font-size:.9rem;color-scheme:dark;outline:none}" +
                ".hr-m input:focus,.hr-m select:focus{border-color:#6152df}" +
                ".hr-m-foot{position:relative;display:flex;justify-content:space-between;align-items:center;margin-top:1.25rem;min-height:2.5rem}" +
                ".hr-m-del{width:2.4rem;height:2.4rem;border-radius:9999px;border:0;background:rgba(255,255,255,.08);color:#f87171;cursor:pointer;font-size:.8rem;font-weight:700;padding:0}" +
                ".hr-m-del.hr-sure{width:auto;padding:0 .9rem;background:#7f1d1d;color:#fff}" +
                ".hr-m-save{height:2.4rem;padding:0 1.2rem;border-radius:.55rem;border:0;background:#4f3fb9;color:#fff;font-weight:600;cursor:pointer;font-size:.9rem}" +
                ".hr-m-save:hover{background:#5b4ac9}" +
                ".hr-m-save[disabled]{opacity:.55;cursor:default}" +
                ".hr-m-err{color:#f87171;font-size:.8rem;margin-top:.6rem;min-height:1rem}" +
                ".hr-mean{margin:0 auto;display:inline-flex;align-items:center;gap:.25rem;font-size:.8rem;font-weight:600;" +
                "padding:.15rem .5rem;border-radius:9999px;background:rgba(0,0,0,.45);color:#6ee7b7}"

            // ---------------------------------------------------------------- data

            var cache = {}
            try {
                cache = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}") || {}
            } catch (e) {
                cache = {}
            }
            var pending = {}
            var failed = {}
            var queue = []
            var timer = null

            function saveCache() {
                try {
                    var keys = Object.keys(cache)
                    if (keys.length > MAX_CACHE) {
                        keys.sort(function (a, b) { return cache[a].at - cache[b].at })
                        keys.slice(0, keys.length - MAX_CACHE).forEach(function (k) { delete cache[k] })
                    }
                    localStorage.setItem(CACHE_KEY, JSON.stringify(cache))
                } catch (e) {
                    // storage is full or blocked: the cache simply lives in memory
                }
            }

            function isStale(id) {
                var d = cache[id]
                if (!d) return true
                if (Date.now() - d.at > STALE_MS) return true
                // The episode that was coming has aired: ask again
                if (d.next && d.next.airingAt * 1000 < Date.now() - 60000) return true
                return false
            }

            function normalize(m) {
                var title = m.title || {}
                var next = m.nextAiringEpisode
                var start = m.startDate || {}
                return {
                    romaji: title.romaji || "",
                    english: title.english || "",
                    season: m.season || "",
                    year: m.seasonYear || start.year || 0,
                    format: m.format || "",
                    status: m.status || "",
                    episodes: m.episodes || 0,
                    score: m.averageScore || m.meanScore || 0,
                    start: { year: start.year || 0, month: start.month || 0, day: start.day || 0 },
                    next: next && next.airingAt ? { episode: next.episode, airingAt: next.airingAt } : null,
                    at: Date.now(),
                }
            }

            var QUERY = "query($ids:[Int],$n:Int){Page(perPage:$n){media(id_in:$ids,type:ANIME){id title{romaji english} format status season seasonYear episodes averageScore startDate{year month day} nextAiringEpisode{episode airingAt}}}}"

            function fromAniList(ids) {
                return fetch("https://graphql.anilist.co", {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Accept: "application/json" },
                    body: JSON.stringify({ query: QUERY, variables: { ids: ids.map(Number), n: ids.length } }),
                })
                    .then(function (res) {
                        if (!res.ok) throw new Error("AniList answered " + res.status)
                        return res.json()
                    })
                    .then(function (json) {
                        var list = json && json.data && json.data.Page && json.data.Page.media
                        if (!list) throw new Error("no media")
                        var out = {}
                        list.forEach(function (m) { out[m.id] = normalize(m) })
                        return out
                    })
            }

            // Seanime's own server, one anime at a time
            function fromSeanime(id) {
                return fetch("/api/v1/library/anime-entry/" + id)
                    .then(function (res) {
                        if (!res.ok) throw new Error("Seanime answered " + res.status)
                        return res.json()
                    })
                    .then(function (json) {
                        var data = json && json.data ? json.data : json
                        if (!data || !data.media) throw new Error("no media")
                        return normalize(data.media)
                    })
            }

            function done(ids, found) {
                ids.forEach(function (id) {
                    delete pending[id]
                    if (found[id]) {
                        cache[id] = found[id]
                        delete failed[id]
                    } else {
                        failed[id] = Date.now()
                    }
                })
                saveCache()
                scan()
            }

            function flush() {
                timer = null
                var ids = queue.splice(0, 50)
                if (!ids.length) return
                ids.forEach(function (id) { pending[id] = true })
                fromAniList(ids)
                    .then(function (found) { done(ids, found) })
                    .catch(function () {
                        // AniList could not be reached from the page: use Seanime's server instead
                        var found = {}
                        var chain = Promise.resolve()
                        ids.forEach(function (id) {
                            chain = chain.then(function () {
                                return fromSeanime(id).then(function (d) { found[id] = d }, function () {})
                            })
                        })
                        chain.then(function () { done(ids, found) })
                    })
                if (queue.length) timer = setTimeout(flush, 400)
            }

            function request(id) {
                if (pending[id] || queue.indexOf(id) > -1) return
                if (failed[id] && Date.now() - failed[id] < RETRY_MS) return
                if (!isStale(id)) return
                queue.push(id)
                if (!timer) timer = setTimeout(flush, 120)
            }

            // ---------------------------------------------------------------- card

            function esc(text) {
                return String(text == null ? "" : text)
                    .replace(/&/g, "&amp;")
                    .replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;")
                    .replace(/"/g, "&quot;")
            }

            function capitalize(text) {
                text = String(text || "").toLowerCase()
                return text.charAt(0).toUpperCase() + text.slice(1)
            }

            // What was just saved from the menu wins for a couple of minutes, until Seanime's own data catches up
            var overrides = {}

            function listData(card) {
                var o = overrides[card.getAttribute("data-media-id")]
                if (o && Date.now() - o.at < 120000) return o.data
                var raw = card.getAttribute("data-list-data")
                if (!raw) return null
                try {
                    return JSON.parse(raw)
                } catch (e) {
                    return null
                }
            }

            function scoreText(score) {
                var value = Math.round(score) / 10
                return String(value)
            }

            // "Episode 11 in 3 days"
            function nextText(next) {
                if (!next) return ""
                var seconds = next.airingAt - Date.now() / 1000
                var when
                if (seconds < 60) when = "soon"
                else if (seconds < 3600) when = "in " + Math.floor(seconds / 60) + " min"
                else if (seconds < 86400) {
                    var hours = Math.floor(seconds / 3600)
                    when = "in " + hours + (hours === 1 ? " hour" : " hours")
                }
                else {
                    var days = Math.floor(seconds / 86400)
                    when = "in " + days + (days === 1 ? " day" : " days")
                }
                return "Episode " + next.episode + " " + when
            }

            var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

            function startText(start) {
                if (!start || !start.year) return ""
                var parts = []
                if (start.month) parts.push(MONTHS[start.month - 1])
                if (start.month && start.day) parts.push(String(start.day) + ",")
                parts.push(String(start.year))
                return "Starts " + parts.join(" ")
            }

            // The title the page itself shows, used until the real data arrives
            function nativeTitle(card) {
                var img = card.querySelector("[data-media-entry-card-body] img")
                if (img && img.getAttribute("alt")) return img.getAttribute("alt")
                var p = card.querySelector("p")
                return p ? p.textContent.trim() : ""
            }

            function render(card, id, d, list) {
                var total = d && d.episodes ? d.episodes : 0
                if (!total) {
                    var badge = card.querySelector("[data-media-entry-progress-badge-progress]")
                    total = badge ? parseInt(badge.getAttribute("data-progress-total"), 10) || 0 : 0
                }
                var progress = list && list.progress ? list.progress : 0
                var top = '<div class="hr-top"><span class="hr-pill">' + progress + (total ? "/" + total : "") + "</span>"
                if (list && list.score > 0) top += '<span class="hr-pill hr-rate">' + ICON_STAR + scoreText(list.score) + "</span>"
                top += "</div>"

                var status = ""
                if (d && d.status === "RELEASING") status = '<div class="hr-status hr-rel" data-tip="Releasing">' + ICON_RADIO + "</div>"
                else if (d && d.status === "NOT_YET_RELEASED") status = '<div class="hr-status hr-nyr" data-tip="Not yet released">' + ICON_RADIO + "</div>"

                var jp = (d && d.romaji) || nativeTitle(card)
                var en = d && d.english && d.english !== jp ? d.english : ""
                var meta = []
                if (d) {
                    var season = (capitalize(d.season) + " " + (d.year || "")).trim()
                    if (season) meta.push(season)
                    if (d.format) meta.push(FORMATS[d.format] || capitalize(d.format.replace(/_/g, " ")))
                }
                var next = d ? nextText(d.next) : ""
                if (!next && d && d.status === "NOT_YET_RELEASED") next = startText(d.start)

                var bottom = '<div class="hr-bottom">' +
                    '<div class="hr-jp">' + esc(jp) + "</div>" +
                    (en ? '<div class="hr-en">' + esc(en) + "</div>" : "") +
                    (meta.length ? '<div class="hr-meta">' + esc(meta.join(" | ")) + "</div>" : "") +
                    '<div class="hr-next" data-at="' + (d && d.next ? d.next.airingAt : "") + '" data-ep="' + (d && d.next ? d.next.episode : "") + '">' + esc(next) + "</div>" +
                    '<div class="hr-foot">' +
                    '<button type="button" class="hr-btn hr-add" title="' + (list ? "Edit this anime on AniList" : "Add to my AniList") + '">' + (list ? ICON_EDIT : ICON_ADD) + "</button>" +
                    (d && d.score ? '<span class="hr-mean">' + ICON_HEART + scoreText(d.score) + "</span>" : '<span style="flex:1"></span>') +
                    '<a class="hr-btn hr-link" title="Open on AniList" href="https://anilist.co/anime/' + esc(id) + '" target="_blank" rel="noopener noreferrer">' + ICON_LINK + "</a>" +
                    "</div></div>"

                return top + status + bottom
            }

            function build(card) {
                var id = card.getAttribute("data-media-id")
                if (!id) return
                var d = cache[id] || null
                if (!d || isStale(id)) request(id)
                var raw = card.getAttribute("data-list-data") || ""
                var ov = overrides[id]
                var sig = id + "|" + raw + "|" + (d ? d.at : 0) + "|" + (ov ? ov.at : 0)
                var over = null
                for (var i = 0; i < card.children.length; i++) {
                    if (card.children[i].classList && card.children[i].classList.contains("hr-over")) {
                        over = card.children[i]
                        break
                    }
                }
                if (over && over.getAttribute("data-sig") === sig) return
                if (!over) {
                    over = document.createElement("div")
                    over.className = "hr-over"
                    card.appendChild(over)
                }
                over.setAttribute("data-sig", sig)
                over.innerHTML = render(card, id, d, listData(card))
            }

            var scheduled = false

            function scan() {
                if (scheduled) return
                scheduled = true
                requestAnimationFrame(function () {
                    scheduled = false
                    var cards = document.querySelectorAll(CARD)
                    for (var i = 0; i < cards.length; i++) build(cards[i])
                })
            }

            // ---------------------------------------------------------------- page

            var style = document.createElement("style")
            style.setAttribute("data-hr-style", "")
            style.textContent = CSS
            document.head.appendChild(style)

            var observer = new MutationObserver(function (records) {
                for (var i = 0; i < records.length; i++) {
                    var r = records[i]
                    if (r.target.closest && r.target.closest(".hr-over")) continue
                    if (r.type === "childList" && r.addedNodes.length && r.removedNodes.length === 0) {
                        var own = true
                        for (var j = 0; j < r.addedNodes.length; j++) {
                            var n = r.addedNodes[j]
                            if (!(n.classList && n.classList.contains("hr-over"))) own = false
                        }
                        if (own) continue
                    }
                    scan()
                    return
                }
            })
            observer.observe(document.body, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ["data-list-data", "data-media-id"],
            })

            var requestCounter = 0

            // ---------------------------------------------------------------- talking to the plugin

            // Every message gets its own number, so the plugin can ignore a message it already handled
            function ask(act, id, payload, done) {
                var bridge = document.querySelector("[data-hr-bridge]")
                if (!bridge) {
                    done(null)
                    return
                }
                var rid = Date.now() + "-" + (++requestCounter)
                bridge.setAttribute("data-act", act)
                bridge.setAttribute("data-mid", String(id))
                bridge.setAttribute("data-payload", JSON.stringify(payload || {}))
                bridge.setAttribute("data-rid", rid)
                bridge.setAttribute("data-seq", rid)
                bridge.click()
                var waited = 0
                var poll = setInterval(function () {
                    waited += 120
                    var b = document.querySelector("[data-hr-bridge]")
                    if (b && b.getAttribute("data-rrid") === rid) {
                        clearInterval(poll)
                        var res = null
                        try {
                            res = JSON.parse(b.getAttribute("data-res") || "null")
                        } catch (e) {
                            res = null
                        }
                        done(res)
                    } else if (waited > 20000) {
                        clearInterval(poll)
                        done(null)
                    }
                }, 120)
            }

            // ---------------------------------------------------------------- the menu

            var STATUS_LIST = [
                ["CURRENT", "Watching"],
                ["PLANNING", "Planning"],
                ["PAUSED", "Paused"],
                ["COMPLETED", "Completed"],
                ["DROPPED", "Dropped"],
                ["REPEATING", "Repeating"],
            ]

            function closeMenu() {
                var open = document.querySelector(".hr-m-back")
                if (open) open.remove()
                document.removeEventListener("keydown", onKey, true)
            }

            function onKey(e) {
                if (e.key === "Escape") {
                    e.stopPropagation()
                    closeMenu()
                }
            }

            function openMenu(card) {
                closeMenu()
                var id = card.getAttribute("data-media-id")
                var list = listData(card)
                var titleEl = card.querySelector(".hr-jp")
                var title = (titleEl ? titleEl.textContent : nativeTitle(card)) || "Anime"

                var back = document.createElement("div")
                back.className = "hr-m-back"
                var statusOptions = STATUS_LIST.map(function (s) {
                    return '<option value="' + s[0] + '">' + s[1] + "</option>"
                }).join("")
                back.innerHTML =
                    '<div class="hr-m" role="dialog" aria-label="AniList">' +
                    '<button type="button" class="hr-m-x" title="Close">&times;</button>' +
                    '<div class="hr-m-title"></div>' +
                    '<div class="hr-m-grid">' +
                    '<div class="hr-m-field"><label>Status</label><select data-f="status">' + statusOptions + "</select></div>" +
                    '<div class="hr-m-field"><label>Score</label><input data-f="score" type="number" min="0" max="10" step="0.1"></div>' +
                    '<div class="hr-m-field"><label>Progress</label><input data-f="progress" type="number" min="0" step="1"></div>' +
                    '<div class="hr-m-field"><label>Start date</label><input data-f="started" type="date"></div>' +
                    '<div class="hr-m-field"><label>Completion date</label><input data-f="completed" type="date"></div>' +
                    '<div class="hr-m-field"><label>Total rewatches</label><input data-f="repeat" type="number" min="0" step="1"></div>' +
                    "</div>" +
                    '<div class="hr-m-foot">' +
                    '<button type="button" class="hr-m-del" title="Remove from my list" style="visibility:hidden">&#128465;</button>' +
                    '<div class="hr-lists" style="display:none"><button type="button" class="hr-lists-btn">Custom lists</button><div class="hr-lists-pop" hidden></div></div>' +
                    '<button type="button" class="hr-m-save" disabled>Save</button>' +
                    "</div>" +
                    '<div class="hr-m-err"></div>' +
                    "</div>"
                document.body.appendChild(back)

                var panel = back.querySelector(".hr-m")
                var field = function (name) { return panel.querySelector('[data-f="' + name + '"]') }
                panel.querySelector(".hr-m-title").textContent = title
                field("status").value = list && list.status ? String(list.status) : "PLANNING"
                field("score").value = list && list.score > 0 ? String(Math.round(list.score) / 10) : ""
                field("progress").value = list && list.progress ? String(list.progress) : "0"
                field("repeat").value = "0"

                var saveBtn = panel.querySelector(".hr-m-save")
                var delBtn = panel.querySelector(".hr-m-del")
                var err = panel.querySelector(".hr-m-err")
                var box = panel.querySelector(".hr-lists")
                var listBtn = panel.querySelector(".hr-lists-btn")
                var pop = panel.querySelector(".hr-lists-pop")
                var names = []
                var selected = {}
                var entryId = 0
                var loaded = false

                function label() {
                    var n = names.filter(function (name) { return selected[name] }).length
                    listBtn.textContent = n ? "Custom lists (" + n + ")" : "Custom lists"
                }

                function fillLists() {
                    pop.innerHTML = ""
                    names.forEach(function (name) {
                        var row = document.createElement("label")
                        row.className = "hr-lists-row"
                        var input = document.createElement("input")
                        input.type = "checkbox"
                                                input.checked = !!selected[name]
                        input.addEventListener("change", function () {
                            selected[name] = input.checked
                            label()
                        })
                        var text = document.createElement("span")
                        text.textContent = name
                        row.appendChild(input)
                        row.appendChild(text)
                        pop.appendChild(row)
                    })
                    label()
                }

                listBtn.addEventListener("click", function (e) {
                    e.stopPropagation()
                    pop.hidden = !pop.hidden
                })
                panel.addEventListener("click", function (e) {
                    if (!box.contains(e.target)) pop.hidden = true
                })
                back.addEventListener("mousedown", function (e) {
                    if (e.target === back) closeMenu()
                })
                panel.querySelector(".hr-m-x").addEventListener("click", closeMenu)
                panel.addEventListener("keydown", function (e) {
                    if (e.key !== "Escape") e.stopPropagation()
                })
                document.addEventListener("keydown", onKey, true)

                // The exact entry and the custom lists come from AniList, through the plugin
                ask("load", id, {}, function (res) {
                    if (!document.body.contains(back)) return
                    if (res && res.ok) {
                        loaded = true
                        entryId = res.entryId || 0
                        names = res.names || []
                        ;(res.lists || []).forEach(function (name) { selected[name] = true })
                        if (res.found) {
                            field("status").value = res.status || field("status").value
                            field("score").value = res.score ? String(res.score / 10) : ""
                            field("progress").value = String(res.progress || 0)
                            field("started").value = res.started || ""
                            field("completed").value = res.completed || ""
                            field("repeat").value = String(res.repeat || 0)
                        }
                        if (names.length) {
                            fillLists()
                            box.style.display = ""
                        }
                        if (res.found) delBtn.style.visibility = "visible"
                    }
                    saveBtn.disabled = false
                })
                // Do not wait forever when the plugin cannot answer
                setTimeout(function () { saveBtn.disabled = false }, 4000)

                function failed(message) {
                    err.textContent = message || "Something went wrong."
                    saveBtn.disabled = false
                    saveBtn.textContent = "Save"
                }

                saveBtn.addEventListener("click", function () {
                    err.textContent = ""
                    var score = Math.max(0, Math.min(10, Number(String(field("score").value).replace(",", ".")) || 0))
                    var progress = Math.max(0, parseInt(field("progress").value, 10) || 0)
                    var repeat = Math.max(0, parseInt(field("repeat").value, 10) || 0)
                    var payload = {
                        loaded: loaded,
                        status: field("status").value || "PLANNING",
                        score: Math.round(score * 10),
                        progress: progress,
                        repeat: repeat,
                        started: field("started").value || "",
                        completed: field("completed").value || "",
                        lists: names.filter(function (name) { return selected[name] }),
                        hasLists: names.length > 0,
                    }
                    saveBtn.disabled = true
                    saveBtn.textContent = "Saving..."
                    ask("save", id, payload, function (res) {
                        if (!res || !res.ok) {
                            failed(res && res.error ? res.error : "Could not save. Is the plugin running?")
                            return
                        }
                        overrides[id] = { at: Date.now(), data: { status: payload.status, progress: payload.progress, score: payload.score } }
                        scan()
                        closeMenu()
                    })
                })

                var sureTimer = null
                delBtn.addEventListener("click", function () {
                    if (!delBtn.classList.contains("hr-sure")) {
                        delBtn.classList.add("hr-sure")
                        delBtn.textContent = "Remove? Click again"
                        sureTimer = setTimeout(function () {
                            delBtn.classList.remove("hr-sure")
                            delBtn.innerHTML = "&#128465;"
                        }, 3000)
                        return
                    }
                    clearTimeout(sureTimer)
                    delBtn.disabled = true
                    ask("delete", id, { entryId: entryId }, function (res) {
                        if (!res || !res.ok) {
                            delBtn.disabled = false
                            failed(res && res.error ? res.error : "Could not remove it.")
                            return
                        }
                        overrides[id] = { at: Date.now(), data: null }
                        scan()
                        closeMenu()
                    })
                })
            }

            // "+" on an anime that is not on the list: add it to Planning first, if that option is on
            function onClick(e) {
                var target = e.target && e.target.closest ? e.target.closest(".hr-add") : null
                if (!target) return
                e.preventDefault()
                e.stopPropagation()
                var card = target.closest(CARD)
                if (!card) return
                var bridge = document.querySelector("[data-hr-bridge]")
                var instant = bridge && bridge.getAttribute("data-instant") === "1"
                if (instant && !listData(card)) {
                    var id = card.getAttribute("data-media-id")
                    ask("instant", id, {}, function (res) {
                        if (res && res.ok) {
                            overrides[id] = { at: Date.now(), data: { status: "PLANNING", progress: 0, score: 0 } }
                            scan()
                        }
                        openMenu(card)
                    })
                    return
                }
                openMenu(card)
            }
            document.addEventListener("click", onClick, true)

            // The time left changes: write it again when the card is hovered
            var lastHover = null
            function onOver(e) {
                var card = e.target && e.target.closest ? e.target.closest(CARD) : null
                if (!card || card === lastHover) return
                lastHover = card
                var el = card.querySelector(".hr-next")
                if (!el || !el.getAttribute("data-at")) return
                var text = nextText({ airingAt: Number(el.getAttribute("data-at")), episode: el.getAttribute("data-ep") })
                if (text) el.textContent = text
            }
            document.addEventListener("mouseover", onOver, true)

            window.__hrDispose = function () {
                observer.disconnect()
                document.removeEventListener("click", onClick, true)
                closeMenu()
                document.removeEventListener("mouseover", onOver, true)
                window.__hrClient = ""
            }

            scan()
        }

        const BRIDGE = "[data-hr-bridge]"
        const ICON = "https://raw.githubusercontent.com/Naluks/seanime-hover-redesign/main/icon.png"

        // The page and the plugin talk through a hidden element: the page writes a request on it and clicks it,
        // the plugin answers by writing on it as well.
        function getToken() {
            try {
                return String($database.anilist.getToken() || "")
            }
            catch (e) {
                return ""
            }
        }

        function gql(query, variables) {
            const res = $anilist.customQuery({ query: query, variables: variables }, getToken())
            if (res && res.errors && res.errors.length) throw new Error(String(res.errors[0].message))
            return res && res.data ? res.data : res
        }

        // AniList can hand back empty or non-text names
        function cleanNames(list) {
            const out = []
            ;(list || []).forEach((n) => {
                const name = n === null || n === undefined ? "" : String(n).trim()
                if (name && out.indexOf(name) < 0) out.push(name)
            })
            return out
        }

        function pad(n) {
            return n < 10 ? "0" + n : String(n)
        }

        function dateText(d) {
            return d && d.year && d.month && d.day ? d.year + "-" + pad(d.month) + "-" + pad(d.day) : ""
        }

        function toFuzzy(text) {
            const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text || ""))
            return m ? { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) } : { year: null, month: null, day: null }
        }

        function readRemote(mediaId) {
            const data = gql(
                "query($id:Int){Media(id:$id){mediaListEntry{id status score(format:POINT_100) progress repeat startedAt{year month day} completedAt{year month day} customLists(asArray:true)}} Viewer{mediaListOptions{animeList{customLists}}}}",
                { id: Number(mediaId) },
            )
            const entry = data.Media && data.Media.mediaListEntry
            const result = {
                ok: true,
                found: !!entry,
                entryId: 0,
                status: "",
                score: 0,
                progress: 0,
                repeat: 0,
                started: "",
                completed: "",
                lists: [],
                names: cleanNames((((data.Viewer || {}).mediaListOptions || {}).animeList || {}).customLists || []),
            }
            if (entry) {
                result.entryId = entry.id || 0
                result.status = entry.status || ""
                result.score = entry.score || 0
                result.progress = entry.progress || 0
                result.repeat = entry.repeat || 0
                result.started = dateText(entry.startedAt)
                result.completed = dateText(entry.completedAt)
                const cl = entry.customLists || []
                result.lists = cleanNames(Array.isArray(cl)
                    ? cl.filter((c) => c && c.enabled).map((c) => c.name)
                    : Object.keys(cl).filter((k) => cl[k]))
            }
            return result
        }

        function refreshLater() {
            ctx.setTimeout(() => {
                try {
                    $anilist.refreshAnimeCollection()
                }
                catch (e) {
                    console.warn("Could not refresh the collection", e)
                }
            }, 300)
        }

        const SAVE_MUTATION = "mutation($mediaId:Int,$status:MediaListStatus,$scoreRaw:Int,$progress:Int,$repeat:Int,$startedAt:FuzzyDateInput,$completedAt:FuzzyDateInput,$customLists:[String]){SaveMediaListEntry(mediaId:$mediaId,status:$status,scoreRaw:$scoreRaw,progress:$progress,repeat:$repeat,startedAt:$startedAt,completedAt:$completedAt,customLists:$customLists){id}}"

        function save(id, p) {
            const status = String(p.status || "PLANNING")
            const score = Math.max(0, Math.min(100, Math.round(Number(p.score) || 0)))
            const progress = Math.max(0, parseInt(p.progress, 10) || 0)
            // With the token, everything is saved in one request: dates, rewatches and custom lists too
            if (p.loaded && getToken()) {
                const variables = {
                    mediaId: id,
                    status: status,
                    scoreRaw: score,
                    progress: progress,
                    repeat: Math.max(0, parseInt(p.repeat, 10) || 0),
                    startedAt: toFuzzy(p.started),
                    completedAt: toFuzzy(p.completed),
                }
                if (p.hasLists) variables.customLists = cleanNames(p.lists)
                gql(SAVE_MUTATION, variables)
            }
            else {
                $anilist.updateEntry(id, status, score, progress, undefined, undefined)
            }
            refreshLater()
        }

        async function handle(el) {
            const read = async (name, fallback) => {
                try {
                    const value = await el.getDataAttribute(name)
                    return value === undefined || value === null || value === "" ? fallback : String(value)
                }
                catch (e) {
                    return fallback
                }
            }
            // Each page load adds another copy of this listener, so a message must only be handled once
            const seq = await read("seq", "")
            if (!seq || seq === handledSeq) return
            handledSeq = seq

            const act = await read("act", "")
            const id = Number(await read("mid", "0"))
            const rid = await read("rid", "")
            let payload = {}
            try {
                payload = JSON.parse(await read("payload", "{}"))
            }
            catch (e) {
                payload = {}
            }
            if (!id || !rid) return

            let res = { ok: false, error: "Unknown request" }
            try {
                if (act === "load") {
                    res = getToken() ? readRemote(id) : { ok: false, error: "No AniList token" }
                }
                else if (act === "save") {
                    save(id, payload)
                    ctx.toast.success("AniList updated")
                    res = { ok: true }
                }
                else if (act === "delete") {
                    const entryId = Number(payload.entryId) || 0
                    if (!entryId) throw new Error("The entry was not found")
                    gql("mutation($id:Int){DeleteMediaListEntry(id:$id){deleted}}", { id: entryId })
                    ctx.toast.success("Removed from your list")
                    refreshLater()
                    res = { ok: true }
                }
                else if (act === "instant") {
                    if (getToken()) gql(SAVE_MUTATION, { mediaId: id, status: "PLANNING" })
                    else $anilist.updateEntry(id, "PLANNING", 0, 0, undefined, undefined)
                    ctx.toast.success("Added to Planning")
                    refreshLater()
                    res = { ok: true }
                }
            }
            catch (e) {
                res = { ok: false, error: String(e && e.message ? e.message : e) }
                if (act !== "load") ctx.toast.error("AniList: " + res.error)
            }
            el.setAttribute("data-res", JSON.stringify(res))
            el.setAttribute("data-rrid", rid)
        }

        let setupRunning = false
        let handledSeq = ""

        function stored() {
            try {
                return !!$storage.get("instantPlanning")
            }
            catch (e) {
                return false
            }
        }

        async function setup() {
            // Page ready and tab ready can both fire at once: only one bridge, and so one handler, may be made
            if (setupRunning) return
            setupRunning = true
            try {
                await build()
            }
            finally {
                setupRunning = false
            }
        }

        async function build() {
            if (await ctx.dom.queryOne(BRIDGE)) return
            const bridge = await ctx.dom.createElement("div")
            bridge.setAttribute("data-hr-bridge", "")
            bridge.setAttribute("data-instant", stored() ? "1" : "0")
            bridge.setCssText("display:none")
            ctx.dom.asElement(bridge.id).addEventListener("click", async () => {
                try {
                    const el = await ctx.dom.queryOne(BRIDGE)
                    if (el) await handle(el)
                }
                catch (e) {
                    console.warn("Could not handle the request", e)
                }
            })

            const script = await ctx.dom.createElement("script")
            script.setProperty("text", "(" + String(hrClient) + ")()")
        }

        // ------------------------------------------------------------------ option

        const instantRef = ctx.fieldRef(stored() ? "on" : "off")
        const tray = ctx.newTray({ iconUrl: ICON, withContent: true, width: "20rem" })

        ctx.registerEventHandler("hr-instant", async (event) => {
            const value = event && event.value ? event.value : instantRef.current
            const on = String(value) === "on"
            try {
                $storage.set("instantPlanning", on)
            }
            catch (e) {
                console.warn("Could not save the option", e)
            }
            const el = await ctx.dom.queryOne(BRIDGE)
            if (el) el.setAttribute("data-instant", on ? "1" : "0")
        })

        tray.render(() => tray.stack([
            tray.text("Hover Redesign", { style: { fontWeight: "600", fontSize: "1rem" } }),
            tray.select("When I press + on an anime that is not on my list", {
                fieldRef: instantRef,
                onChange: "hr-instant",
                options: [
                    { label: "Open the menu first (nothing is added until Save)", value: "off" },
                    { label: "Add it to Planning right away, then open the menu", value: "on" },
                ],
            }),
        ], { gap: 3 }))

        ctx.dom.onReady(() => {
            setup()
        })
        ctx.dom.onMainTabReady(() => {
            setup()
        })
    })
}
