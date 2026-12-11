"""Загрузка Excel -> SQLite (data/f1.db). Запуск: python build_db.py"""
import sqlite3, os, sys
import pandas as pd

BASE = os.path.dirname(os.path.abspath(__file__))
XLSX = sys.argv[1] if len(sys.argv) > 1 else os.path.join(BASE, "data", "Formula1_Project_Complete.xlsx")
DB = os.path.join(BASE, "data", "f1.db")
if os.path.exists(DB):
    os.remove(DB)
con = sqlite3.connect(DB)
rd = lambda s: pd.read_excel(XLSX, s)

# ---------- результаты гонок (только стартовавшие) ----------
r = rd("Source_Results")
r = r[~r.positionText.isin(["DNQ", "DNPQ", "DNP", "DNS"])]
r = r.rename(columns={"positionNumber": "pos", "gridPositionNumber": "grid",
                      "qualificationPositionNumber": "qual", "polePosition": "pole",
                      "fastestLap": "fl", "driverOfTheDay": "dotd",
                      "positionDisplayOrder": "ord"})
for c in ("pole", "fl", "dotd"):
    r[c] = r[c].fillna(False).astype(int)
r = r[["raceId", "year", "round", "ord", "pos", "positionText", "driverNumber", "driverId",
       "constructorId", "laps", "timeMillis", "gapMillis", "gapLaps", "reasonRetired",
       "points", "pole", "qual", "grid", "positionsGained", "pitStops", "fl", "dotd"]]
r.to_sql("results", con, index=False)

# ---------- справочники ----------
ra = rd("Source_Races")[["id", "year", "round", "date", "grandPrixId", "officialName",
                         "circuitId", "courseLength", "turns", "laps", "circuitType"]]
ra.to_sql("races", con, index=False)
d = rd("Source_Drivers")
d = d[["id", "name", "fullName", "abbreviation", "permanentNumber", "nationalityCountryId",
       "dateOfBirth", "totalRaceWins", "totalPodiums", "totalPolePositions",
       "totalChampionshipWins", "totalPoints"]]
d.to_sql("drivers", con, index=False)
t = rd("Source_Teams")[["id", "name", "fullName", "countryId", "totalRaceWins",
                        "totalChampionshipWins", "totalPoints"]]
t.to_sql("teams", con, index=False)
c = rd("Source_Circuits")[["id", "name", "fullName", "type", "direction", "placeName",
                           "countryId", "latitude", "longitude", "length", "turns"]]
c = c.rename(columns={"latitude": "lat", "longitude": "lon", "countryId": "country"})
c.to_sql("circuits", con, index=False)

# ---------- ML-листы ----------
def put(sheet, table, cols):
    df = rd(sheet)
    df.columns = cols
    df.to_sql(table, con, index=False)

put("Predictions_2026", "pred2026", ["year", "round", "driver", "team", "circuit", "qual",
                                     "pred_pos", "top10_prob", "pred_top10", "pred_points"])
put("Season_Ranking_2026", "rank2026", ["rank", "driver", "team", "points", "avg_pos", "top10", "races"])
put("Regression_2025", "reg2025", ["driver", "team", "actual", "predicted", "error"])
put("Model_Metrics", "metrics", ["model", "metric", "value"])
put("Regression_Params", "reg_params", ["param", "value"])
put("Confusion_Matrix", "confusion", ["actual", "pred0", "pred1"])
put("Classification_Report", "classification", ["cls", "precision", "recall", "f1", "support"])
put("Cluster_Data", "cluster_data", ["driver", "pos", "prev", "prev3", "qual", "grid", "cluster", "cname"])
put("Cluster_Summary", "cluster_summary", ["cluster", "pos", "prev", "prev3", "qual", "grid"])
put("Cluster_Counts", "cluster_counts", ["cname", "records"])
put("Driver_Cluster_Counts", "driver_clusters", ["driver", "cname", "races"])

for ix in ("CREATE INDEX i1 ON results(driverId)", "CREATE INDEX i2 ON results(raceId)",
           "CREATE INDEX i3 ON results(constructorId)", "CREATE INDEX i4 ON results(year)",
           "CREATE INDEX i5 ON races(year, round)"):
    con.execute(ix)
con.commit()
for (n,) in con.execute("select name from sqlite_master where type='table'").fetchall():
    print(f"{n:16s}", con.execute(f"select count(*) from {n}").fetchone()[0])
con.close()
print("OK ->", DB)
