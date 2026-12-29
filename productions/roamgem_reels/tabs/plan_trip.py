"""python3 plan_trip.py <out.json> "Naples, Italy" "Amalfi, Italy" 3 2027-06-08 2027-06-11 hotel
Plans one real trip on roamgem.com as our own traffic (header x-rg-internal: 1) and prints its id. One call costs us one planning."""
import json, subprocess, sys, time
out, a, b, days, start, end, stay = sys.argv[1:8]
cur = lambda *x: subprocess.run(["curl", "-s", "-m", "180", "-H", "x-rg-internal: 1", *x], capture_output=True, text=True).stdout
body = dict(startLocation=a, destination=b, days=int(days), startDate=start, endDate=end, travelStyle="balanced", transportType="own_car", vehicle="car", kmPerDay=350, gemsPerDay=3, gemsEnabled=True, stayTypes=[stay], travellers=2, budget=1000)
d = json.loads(cur("-X", "POST", "https://roamgem.com/api/trips/generate", "-H", "content-type: application/json", "-d", json.dumps(body)))
tid = d.get("id") or d.get("trip", {}).get("id") or d.get("tripId"); time.sleep(100)                 # the day texts are filled in afterwards
open(out, "w").write(cur(f"https://roamgem.com/api/trips/{tid}")); print(tid, f"https://roamgem.com/trips/{tid}")
