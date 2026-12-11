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
            var VERSION = "1.3.1"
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
                ".hr-lists-row input{accent-color:#6152df;cursor:pointer}" +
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

            function listData(card) {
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
                var sig = id + "|" + raw + "|" + (d ? d.at : 0)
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
                    checkDialog()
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

            var lastOpen = { id: "", at: 0 }
            var requestCounter = 0

            // Every message to the plugin gets its own number, so the plugin can ignore a message it already handled
            function send(bridge) {
                bridge.setAttribute("data-seq", Date.now() + "-" + (++requestCounter))
                bridge.click()
            }

            function toBridge(card, act, extra) {
                var bridge = document.querySelector("[data-hr-bridge]")
                if (!bridge) return null
                var list = card ? listData(card) : null
                var title = card ? card.querySelector(".hr-jp") : null
                bridge.setAttribute("data-act", act)
                bridge.setAttribute("data-mid", (card ? card.getAttribute("data-media-id") : lastOpen.id) || "")
                bridge.setAttribute("data-st", list && list.status ? String(list.status) : "NONE")
                bridge.setAttribute("data-pr", list && list.progress ? String(list.progress) : "0")
                bridge.setAttribute("data-sc", list && list.score ? String(list.score) : "0")
                bridge.setAttribute("data-ti", (card ? (title ? title.textContent : nativeTitle(card)) : "") || "Anime")
                Object.keys(extra || {}).forEach(function (k) { bridge.setAttribute(k, extra[k]) })
                return bridge
            }

            // "+" opens Seanime's own AniList window, through the button the page keeps in the hidden card
            function openEditor(card, tries) {
                var button = card.querySelector("[data-media-entry-card-hover-popup-footer] button")
                if (button) {
                    button.click()
                    return
                }
                if (tries < 12) {
                    setTimeout(function () { openEditor(card, tries + 1) }, 100)
                    return
                }
                // The page's own button never showed up: use the plugin's window instead
                lastOpen = { id: "", at: 0 }
                var bridge = toBridge(card, "open")
                if (bridge) send(bridge)
            }

            function onClick(e) {
                var target = e.target && e.target.closest ? e.target.closest(".hr-add") : null
                if (!target) return
                e.preventDefault()
                e.stopPropagation()
                var card = target.closest(CARD)
                if (!card) return
                lastOpen = { id: card.getAttribute("data-media-id") || "", at: Date.now() }
                openEditor(card, 0)
            }
            document.addEventListener("click", onClick, true)

            // ---------------------------------------------------------------- custom lists inside Seanime's window

            function injectLists(dialog) {
                if (dialog.querySelector("[data-hr-lists]")) return
                var form = dialog.querySelector("form[data-anilist-media-entry-modal-form]")
                var save = form ? form.querySelector('button[type="submit"]') : null
                if (!save || !save.parentElement) return
                var mediaId = lastOpen.id
                lastOpen.at = 0
                var footer = save.parentElement
                footer.style.position = "relative"
                footer.style.zIndex = "5"

                var box = document.createElement("div")
                box.className = "hr-lists"
                box.setAttribute("data-hr-lists", "")
                box.style.display = "none"
                box.innerHTML = '<button type="button" class="hr-lists-btn">Custom lists</button><div class="hr-lists-pop" hidden></div>'
                footer.appendChild(box)
                var button = box.querySelector(".hr-lists-btn")
                var pop = box.querySelector(".hr-lists-pop")

                var names = []
                var selected = {}
                var loaded = false
                var dirty = false

                function label() {
                    var n = names.filter(function (name) { return selected[name] }).length
                    button.textContent = n ? "Custom lists (" + n + ")" : "Custom lists"
                }

                function fill() {
                    pop.innerHTML = ""
                    names.forEach(function (name) {
                        var row = document.createElement("label")
                        row.className = "hr-lists-row"
                        var input = document.createElement("input")
                        input.type = "checkbox"
                        input.checked = !!selected[name]
                        input.addEventListener("change", function () {
                            selected[name] = input.checked
                            dirty = true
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

                button.addEventListener("click", function (ev) {
                    ev.preventDefault()
                    ev.stopPropagation()
                    pop.hidden = !pop.hidden
                })
                dialog.addEventListener("click", function (ev) {
                    if (!box.contains(ev.target)) pop.hidden = true
                })

                // Ask the plugin for the lists, and wait for its answer
                var rid = String(++requestCounter) + "-" + Date.now()
                var bridge = toBridge(null, "lists", { "data-rid": rid })
                if (!bridge) return
                bridge.setAttribute("data-mid", mediaId)
                send(bridge)
                var waited = 0
                var poll = setInterval(function () {
                    waited += 150
                    if (!document.body.contains(box) || waited > 12000) {
                        clearInterval(poll)
                        return
                    }
                    var b = document.querySelector("[data-hr-bridge]")
                    if (!b || b.getAttribute("data-rrid") !== rid) return
                    clearInterval(poll)
                    try {
                        names = JSON.parse(b.getAttribute("data-names") || "[]")
                        var picked = JSON.parse(b.getAttribute("data-sel") || "[]")
                        picked.forEach(function (name) { selected[name] = true })
                    } catch (e) {
                        names = []
                    }
                    if (!names.length) return
                    loaded = true
                    fill()
                    box.style.display = ""
                }, 150)

                // When the page's own Save is pressed, save the custom lists too, once the entry exists
                form.addEventListener("submit", function () {
                    if (!loaded || !dirty) return
                    var picked = names.filter(function (name) { return selected[name] })
                    dirty = false
                    setTimeout(function () {
                        var b = document.querySelector("[data-hr-bridge]")
                        if (!b) return
                        b.setAttribute("data-act", "setlists")
                        b.setAttribute("data-mid", mediaId)
                        b.setAttribute("data-sel", JSON.stringify(picked))
                        send(b)
                    }, 1200)
                })
            }

            function checkDialog() {
                if (!lastOpen.id || Date.now() - lastOpen.at > 15000) return
                var form = document.querySelector('[role="dialog"] form[data-anilist-media-entry-modal-form]')
                if (!form) return
                var dialog = form.closest('[role="dialog"]')
                if (dialog) injectLists(dialog)
            }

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
                document.removeEventListener("mouseover", onOver, true)
                window.__hrClient = ""
            }

            scan()
        }

        const STATUS_OPTIONS = [
            { label: "Planning", value: "PLANNING" },
            { label: "Watching", value: "CURRENT" },
            { label: "Completed", value: "COMPLETED" },
            { label: "Rewatching", value: "REPEATING" },
            { label: "Paused", value: "PAUSED" },
            { label: "Dropped", value: "DROPPED" },
        ]
        const BRIDGE = "[data-hr-bridge]"
        const target = ctx.state(null)
        const statusRef = ctx.fieldRef("PLANNING")
        const scoreRef = ctx.fieldRef("")
        const progressRef = ctx.fieldRef("0")
        const modal = ctx.newModal({ title: "Hover Redesign 1.3.1" })

        // Custom lists can only be changed with a direct AniList request that uses the token Seanime already holds
        const MAX_LISTS = 24
        const listRefs = []
        for (let i = 0; i < MAX_LISTS; i++) listRefs.push(ctx.fieldRef(false))
        const listNames = ctx.state([])
        const listSummary = ctx.state("None")
        const listLoading = ctx.state(false)
        let initialLists = []
        let loadId = 0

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

        // AniList can hand back empty or non-text names, and a checkbox without a label crashes the window
        function cleanNames(list) {
            const out = []
            ;(list || []).forEach((n) => {
                const name = n === null || n === undefined ? "" : String(n).trim()
                if (name && out.indexOf(name) < 0) out.push(name)
            })
            return out
        }

        function selectedLists() {
            return listNames.get().filter((n, i) => i < MAX_LISTS && !!listRefs[i].current)
        }

        function updateSummary() {
            const picked = selectedLists()
            listSummary.set(picked.length ? picked.join(", ") : "None")
        }

        ctx.registerEventHandler("hr-list-change", () => updateSummary())

        function readRemote(mediaId) {
            const data = gql(
                "query($id:Int){Media(id:$id){mediaListEntry{status score(format:POINT_100) progress customLists(asArray:true)}} Viewer{mediaListOptions{animeList{customLists}}}}",
                { id: Number(mediaId) },
            )
            const entry = data.Media && data.Media.mediaListEntry
            const result = { found: !!entry, status: "", score: 0, progress: 0, lists: [], names: [] }
            result.names = cleanNames((((data.Viewer || {}).mediaListOptions || {}).animeList || {}).customLists || [])
            if (entry) {
                result.status = entry.status || ""
                result.score = entry.score || 0
                result.progress = entry.progress || 0
                const cl = entry.customLists || []
                result.lists = cleanNames(Array.isArray(cl)
                    ? cl.filter((c) => c && c.enabled).map((c) => c.name)
                    : Object.keys(cl).filter((k) => cl[k]))
            }
            return result
        }

        function applyLists(names, lists) {
            names = names.slice(0, MAX_LISTS)
            initialLists = lists.slice()
            listNames.set(names)
            for (let i = 0; i < MAX_LISTS; i++) listRefs[i].setValue(names[i] !== undefined && lists.indexOf(names[i]) > -1)
            listSummary.set(lists.length ? lists.join(", ") : "None")
        }

        modal.render(() => {
            const current = target.get()
            const names = listNames.get()
            const lists = names.length ? [
                modal.text("Add to custom lists", { style: { fontSize: "0.875rem", fontWeight: "500" } }),
                modal.dropdownMenu({
                    trigger: modal.button(listSummary.get(), {
                        intent: "gray-outline",
                        style: { width: "min(28rem, 80vw)", justifyContent: "flex-start", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
                    }),
                    items: names.map((name, i) => modal.div([
                        modal.checkbox(name, { fieldRef: listRefs[i], onChange: "hr-list-change" }),
                    ], { style: { padding: "0.4rem 0.75rem" } })),
                }),
            ] : listLoading.get() ? [
                modal.text("Add to custom lists", { style: { fontSize: "0.875rem", fontWeight: "500" } }),
                modal.button("Loading your lists...", { intent: "gray-outline", disabled: true, style: { width: "min(28rem, 80vw)", justifyContent: "flex-start" } }),
            ] : []
            return modal.stack([
                modal.text(String(current && current.title ? current.title : "Anime"), { style: { fontWeight: "600" } }),
                modal.select("Status", { fieldRef: statusRef, options: STATUS_OPTIONS }),
                modal.flex([
                    modal.input("Score (0-10)", { fieldRef: scoreRef }),
                    modal.input("Progress", { fieldRef: progressRef }),
                ], { gap: 2 }),
            ].concat(lists, [modal.button("Save", { onClick: "hr-save", intent: "primary" })]), { gap: 3 })
        })

        ctx.registerEventHandler("hr-save", () => {
            const current = target.get()
            if (!current) return
            const progress = Math.max(0, parseInt(String(progressRef.current), 10) || 0)
            const score = Math.max(0, Math.min(10, Number(String(scoreRef.current).replace(",", ".")) || 0))
            try {
                $anilist.updateEntry(current.id, String(statusRef.current || "PLANNING"), Math.round(score * 10), progress, undefined, undefined)
                let listError = ""
                if (listNames.get().length) {
                    const selected = selectedLists()
                    const changed = selected.length !== initialLists.length || selected.some((n) => initialLists.indexOf(n) < 0)
                    if (changed) {
                        try {
                            gql("mutation($mediaId:Int,$customLists:[String]){SaveMediaListEntry(mediaId:$mediaId,customLists:$customLists){id}}",
                                { mediaId: Number(current.id), customLists: selected })
                        }
                        catch (e) {
                            listError = String(e)
                        }
                    }
                }
                if (listError) ctx.toast.error("Saved, but the custom lists failed: " + listError)
                else ctx.toast.success("AniList updated")
            }
            catch (e) {
                ctx.toast.error("Could not update AniList: " + e)
                return
            }
            modal.close()
            ctx.setTimeout(() => {
                try {
                    $anilist.refreshAnimeCollection()
                }
                catch (e) {
                    console.warn("Could not refresh the collection", e)
                }
            }, 300)
        })

        function openWindow(id, title, status, progress, score) {
            target.set({ id: id, title: title })
            statusRef.setValue(status || "PLANNING")
            progressRef.setValue(progress)
            scoreRef.setValue(score > 0 ? String(Math.round(score) / 10) : "")
            applyLists([], [])
            const hasToken = !!getToken()
            listLoading.set(hasToken)
            modal.open()
            if (!hasToken) return

            // The exact data and the custom lists, a moment later so the window never waits
            const mine = ++loadId
            ctx.setTimeout(() => {
                if (mine !== loadId) return
                try {
                    const info = readRemote(id)
                    if (mine === loadId) {
                        applyLists(info.names, info.lists)
                        if (info.found) {
                            statusRef.setValue(info.status || "PLANNING")
                            progressRef.setValue(String(info.progress || 0))
                            scoreRef.setValue(info.score ? String(info.score / 10) : "")
                        }
                    }
                }
                catch (e) {
                    console.warn("Could not read the custom lists", e)
                }
                if (mine === loadId) {
                    listLoading.set(false)
                    modal.update()
                }
            }, 30)
        }

        let setupRunning = false
        let handledSeq = ""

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
            // The injected script clicks this hidden element when "+" is pressed
            const bridge = await ctx.dom.createElement("div")
            bridge.setAttribute("data-hr-bridge", "")
            bridge.setCssText("display:none")
            ctx.dom.asElement(bridge.id).addEventListener("click", async () => {
                try {
                    const el = await ctx.dom.queryOne(BRIDGE)
                    if (!el) return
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
                    const act = await read("act", "open")
                    const id = Number(await read("mid", "0"))
                    if (!id) return

                    // The page asks for the custom lists to show inside Seanime's own window
                    if (act === "lists") {
                        const rid = await read("rid", "")
                        let names = []
                        let picked = []
                        if (getToken()) {
                            try {
                                const info = readRemote(id)
                                names = info.names
                                picked = info.lists
                            }
                            catch (e) {
                                console.warn("Could not read the custom lists", e)
                            }
                        }
                        el.setAttribute("data-names", JSON.stringify(names))
                        el.setAttribute("data-sel", JSON.stringify(picked))
                        el.setAttribute("data-rrid", rid)
                        return
                    }

                    // The page saved the entry: now save the custom lists that were ticked
                    if (act === "setlists") {
                        let picked = []
                        try {
                            picked = cleanNames(JSON.parse(await read("sel", "[]")))
                        }
                        catch (e) {
                            picked = []
                        }
                        try {
                            gql("mutation($mediaId:Int,$customLists:[String]){SaveMediaListEntry(mediaId:$mediaId,customLists:$customLists){id}}",
                                { mediaId: id, customLists: picked })
                            ctx.toast.success("Custom lists updated")
                        }
                        catch (e) {
                            ctx.toast.error("Could not update the custom lists: " + e)
                        }
                        return
                    }

                    // Fallback window, used only when Seanime's own window cannot be opened
                    const status = await read("st", "NONE")
                    const progress = await read("pr", "0")
                    const score = Number(await read("sc", "0")) || 0
                    const title = await read("ti", "Anime")
                    openWindow(id, title, status === "NONE" ? "" : status, progress, score)
                }
                catch (e) {
                    ctx.toast.error("Could not open the AniList window: " + e)
                }
            })

            const script = await ctx.dom.createElement("script")
            script.setProperty("text", "(" + String(hrClient) + ")()")
        }

        ctx.dom.onReady(() => {
            setup()
        })
        ctx.dom.onMainTabReady(() => {
            setup()
        })
    })
}
