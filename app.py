"""Formula 1 Dashboard — backend (Flask + SQLite). Запуск: python app.py"""
import os, sqlite3, functools
from flask import Flask, jsonify, request, send_from_directory, abort

BASE = os.path.dirname(os.path.abspath(__file__))
DB = os.path.join(BASE, "data", "f1.db")
app = Flask(__name__, static_folder="static", static_url_path="/static")
app.json.ensure_ascii = False


def q(sql, args=(), one=False):
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    rows = [dict(r) for r in con.execute(sql, args).fetchall()]
    con.close()
    if one:
        return rows[0] if rows else None
    return rows


@app.route("/")
def index():
    return send_from_directory(app.static_folder, "index.html")


@app.route("/api/overview")
def overview():
    k = q("""SELECT (SELECT COUNT(*) FROM races) races,
                    (SELECT COUNT(DISTINCT driverId) FROM results) drivers,
                    (SELECT COUNT(DISTINCT constructorId) FROM results) teams,
                    (SELECT COUNT(DISTINCT year) FROM races) seasons,
                    (SELECT SUM(r.laps*ra.courseLength) FROM results r JOIN races ra ON ra.id=r.raceId) km,
                    (SELECT SUM(laps) FROM results) laps""", one=True)
    top_d = q("""SELECT d.name, d.id, COUNT(*) wins FROM results r JOIN drivers d ON d.id=r.driverId
                 WHERE r.pos=1 GROUP BY d.id ORDER BY wins DESC LIMIT 5""")
    top_t = q("""SELECT t.name, t.id, COUNT(*) wins FROM results r JOIN teams t ON t.id=r.constructorId
                 WHERE r.pos=1 GROUP BY t.id ORDER BY wins DESC LIMIT 5""")
    return jsonify(kpi=k, top_drivers=top_d, top_teams=top_t)


@app.route("/api/years")
def years():
    return jsonify([r["year"] for r in q("SELECT DISTINCT year FROM races ORDER BY year DESC")])


@app.route("/api/calendar/<int:year>")
def calendar(year):
    return jsonify(q("""SELECT ra.id, ra.round, ra.date, ra.officialName name, ra.laps,
                               c.id circuit, c.name cname, c.lat, c.lon, c.country,
                               d.name winner, r.constructorId wteam
                        FROM races ra JOIN circuits c ON c.id=ra.circuitId
                        LEFT JOIN results r ON r.raceId=ra.id AND r.pos=1
                        LEFT JOIN drivers d ON d.id=r.driverId
                        WHERE ra.year=? ORDER BY ra.round""", (year,)))


@app.route("/api/race/<int:rid>")
def race(rid):
    info = q("""SELECT ra.id, ra.year, ra.round, ra.date, ra.officialName name, ra.laps, ra.courseLength,
                       ra.turns, c.id circuit, c.name cname, c.country, c.lat, c.lon, c.type
                FROM races ra JOIN circuits c ON c.id=ra.circuitId WHERE ra.id=?""", (rid,), one=True)
    if not info:
        abort(404)
    res = q("""SELECT r.ord, r.pos, r.positionText ptxt, r.driverNumber num, r.driverId, d.name driver,
                      COALESCE(d.abbreviation, UPPER(SUBSTR(d.name,1,3))) abbr,
                      r.constructorId team, t.name tname, r.laps, r.timeMillis, r.gapMillis, r.gapLaps,
                      r.reasonRetired reason, r.points, r.grid, r.fl, r.pole
               FROM results r JOIN drivers d ON d.id=r.driverId JOIN teams t ON t.id=r.constructorId
               WHERE r.raceId=? ORDER BY r.ord""", (rid,))
    return jsonify(info=info, results=res)


@app.route("/api/circuits")
def circuits():
    return jsonify(q("""SELECT c.id, c.name, c.fullName, c.type, c.country, c.lat, c.lon, c.length, c.turns,
                               COUNT(ra.id) n, MIN(ra.year) y0, MAX(ra.year) y1
                        FROM circuits c LEFT JOIN races ra ON ra.circuitId=c.id
                        GROUP BY c.id HAVING n>0"""))


@app.route("/api/circuit/<cid>")
def circuit(cid):
    info = q("SELECT * FROM circuits WHERE id=?", (cid,), one=True)
    if not info:
        abort(404)
    win_d = q("""SELECT d.name, COUNT(*) wins FROM results r JOIN races ra ON ra.id=r.raceId
                 JOIN drivers d ON d.id=r.driverId WHERE ra.circuitId=? AND r.pos=1
                 GROUP BY d.id ORDER BY wins DESC LIMIT 6""", (cid,))
    win_t = q("""SELECT t.id, t.name, COUNT(*) wins FROM results r JOIN races ra ON ra.id=r.raceId
                 JOIN teams t ON t.id=r.constructorId WHERE ra.circuitId=? AND r.pos=1
                 GROUP BY t.id ORDER BY wins DESC LIMIT 5""", (cid,))
    last = q("""SELECT ra.id, ra.year, d.name winner, r.constructorId team FROM races ra
                LEFT JOIN results r ON r.raceId=ra.id AND r.pos=1 LEFT JOIN drivers d ON d.id=r.driverId
                WHERE ra.circuitId=? ORDER BY ra.year DESC LIMIT 8""", (cid,))
    n = q("SELECT COUNT(*) n FROM races WHERE circuitId=?", (cid,), one=True)["n"]
    return jsonify(info=info, n=n, win_drivers=win_d, win_teams=win_t, last=last)


@functools.lru_cache(maxsize=8)
def _cumulative(metric):
    cond = {"wins": "pos=1", "podiums": "pos<=3", "poles": "pole=1", "points": "1=1"}[metric]
    val = "SUM(points)" if metric == "points" else "COUNT(*)"
    rows = q(f"""SELECT r.year, r.driverId id, d.name, r.constructorId team, {val} v
                 FROM results r JOIN drivers d ON d.id=r.driverId WHERE {cond}
                 GROUP BY r.year, r.driverId""")
    cum, team, names, out = {}, {}, {}, {}
    by_year = {}
    for r in rows:
        by_year.setdefault(r["year"], []).append(r)
    for y in sorted(by_year):
        for r in by_year[y]:
            cum[r["id"]] = cum.get(r["id"], 0) + (r["v"] or 0)
            team[r["id"]] = r["team"]
            names[r["id"]] = r["name"]
        top = sorted(cum.items(), key=lambda kv: -kv[1])[:12]
        out[y] = [dict(id=i, name=names[i], team=team[i], v=round(v, 1)) for i, v in top]
    return out


@app.route("/api/cumulative")
def cumulative():
    m = request.args.get("metric", "wins")
    if m not in ("wins", "podiums", "poles", "points"):
        abort(400)
    return jsonify(_cumulative(m))


@app.route("/api/dynasty")
def dynasty():
    rows = q("""SELECT r.year, r.constructorId id, t.name, COUNT(*) w FROM results r
                JOIN teams t ON t.id=r.constructorId WHERE r.pos=1 GROUP BY r.year, r.constructorId""")
    tot = {}
    for r in rows:
        tot[r["id"]] = tot.get(r["id"], 0) + r["w"]
    top = [i for i, _ in sorted(tot.items(), key=lambda kv: -kv[1])[:14]]
    names = {r["id"]: r["name"] for r in rows}
    yrs = sorted({r["year"] for r in rows})
    series = {i: {y: 0 for y in yrs} for i in top}
    series["other"] = {y: 0 for y in yrs}
    for r in rows:
        series[r["id"] if r["id"] in top else "other"][r["year"]] += r["w"]
    order = top + ["other"]
    return jsonify(years=yrs, teams=[dict(id=i, name=names.get(i, "Прочие"),
                                          v=[series[i][y] for y in yrs]) for i in order])


@app.route("/api/drivers")
def drivers():
    return jsonify(q("""SELECT d.id, d.name, COUNT(*) starts, SUM(r.pos=1) wins, MIN(r.year) y0, MAX(r.year) y1
                        FROM drivers d JOIN results r ON r.driverId=d.id GROUP BY d.id
                        HAVING starts>=15 ORDER BY wins DESC, starts DESC"""))


_STAT = """COUNT(*) starts, COALESCE(SUM(pos=1),0) wins, COALESCE(SUM(pos<=3),0) podiums,
           COALESCE(SUM(pole),0) poles, COALESCE(SUM(fl),0) fl, COALESCE(SUM(pos IS NULL),0) dnf,
           COALESCE(SUM(points),0) pts, AVG(grid) avg_grid, AVG(pos) avg_pos, MIN(year) y0, MAX(year) y1"""


@functools.lru_cache(maxsize=1)
def _scales():
    rows = q(f"SELECT {_STAT} FROM results GROUP BY driverId HAVING starts>=40")
    mx = lambda f: max(f(r) for r in rows)
    return dict(win=mx(lambda r: r["wins"] / r["starts"]), pod=mx(lambda r: r["podiums"] / r["starts"]),
                pole=mx(lambda r: r["poles"] / r["starts"]), fl=mx(lambda r: r["fl"] / r["starts"]),
                fin=1.0, exp=mx(lambda r: r["starts"]))


def _driver(did):
    info = q("SELECT id, name, fullName, abbreviation, nationalityCountryId nat, totalChampionshipWins titles "
             "FROM drivers WHERE id=?", (did,), one=True)
    if not info:
        abort(404)
    s = q(f"SELECT {_STAT} FROM results WHERE driverId=?", (did,), one=True)
    by_year = q("""SELECT year, COUNT(*) races, COALESCE(SUM(points),0) pts, COALESCE(SUM(pos=1),0) wins,
                          COALESCE(SUM(pos<=3),0) podiums, AVG(pos) avg_pos, MAX(constructorId) team
                   FROM results WHERE driverId=? GROUP BY year ORDER BY year""", (did,))
    team = q("""SELECT constructorId id, COUNT(*) n FROM results WHERE driverId=?
                GROUP BY constructorId ORDER BY n DESC LIMIT 1""", (did,), one=True)
    n = s["starts"] or 1
    radar = dict(win=s["wins"] / n, pod=s["podiums"] / n, pole=s["poles"] / n, fl=s["fl"] / n,
                 fin=1 - s["dnf"] / n, exp=s["starts"])
    return dict(info=info, stats=s, years=by_year, team=team["id"] if team else None, radar=radar)


@app.route("/api/compare")
def compare():
    a, b = request.args.get("a"), request.args.get("b")
    h = q("""SELECT SUM(x.pos IS NOT NULL AND (y.pos IS NULL OR x.pos<y.pos)) a_ahead,
                    SUM(y.pos IS NOT NULL AND (x.pos IS NULL OR y.pos<x.pos)) b_ahead, COUNT(*) together
             FROM results x JOIN results y ON x.raceId=y.raceId AND x.driverId=? AND y.driverId=?""",
          (a, b), one=True)
    return jsonify(a=_driver(a), b=_driver(b), h2h=h, scale=_scales())


@app.route("/api/pred/ranking")
def pred_rank():
    return jsonify(q("SELECT * FROM rank2026 ORDER BY rank"))


@app.route("/api/pred/round/<int:rnd>")
def pred_round(rnd):
    return jsonify(q("SELECT * FROM pred2026 WHERE round=? ORDER BY pred_pos", (rnd,)))


@app.route("/api/pred/rounds")
def pred_rounds():
    return jsonify(q("SELECT round, MAX(circuit) circuit, COUNT(*) n FROM pred2026 GROUP BY round ORDER BY round"))


@app.route("/api/ml")
def ml():
    return jsonify(
        metrics=q("SELECT * FROM metrics"), params=q("SELECT * FROM reg_params"),
        confusion=q("SELECT * FROM confusion"), report=q("SELECT * FROM classification"),
        reg=q("SELECT * FROM reg2025"), cluster_summary=q("SELECT * FROM cluster_summary"),
        cluster_counts=q("SELECT * FROM cluster_counts"),
        clusters=q("SELECT pos, grid, qual, cluster, cname FROM cluster_data ORDER BY RANDOM() LIMIT 700"),
        top_by_cluster=q("""SELECT driver, cname, races FROM driver_clusters
                            ORDER BY races DESC LIMIT 12"""))


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    print(f"\n  🏁  Formula 1 Dashboard:  http://127.0.0.1:{port}\n")
    app.run(host="127.0.0.1", port=port, debug=False)
