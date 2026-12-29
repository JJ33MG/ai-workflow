"""Writes kits.json: the channel texts, 20 uploads in order, the 4-week plan and 5 scripts for the repeatable format.
Numbers come from plotflight_site (EXAMPLES and build/facts); test/plotflight-youtube-kits.test.ts checks each of them."""
import json, subprocess
from pathlib import Path
HERE = Path(__file__).parent
SITE = HERE.parent / "plotflight_site"
EX = {e["slug"]: e for e in json.loads(subprocess.check_output(["node", "--input-type=module", "-e",
      "import {EXAMPLES} from './build/config.mjs'; console.log(JSON.stringify(EXAMPLES))"], cwd=SITE))}
PHOTO = {"blanco": "StratMap 2022 aerial photo (TxGIO)", "llano": "StratMap 2022 aerial photo (TxGIO)", "gregg": "StratMap 2024 aerial photo (TxGIO)",
         "brewster": "NAIP 2022 aerial photo (USDA)", "gillespie": "NAIP 2022 aerial photo (USDA)", "hale": "NAIP 2022 aerial photo (USDA)",
         "crescent": "NAIP aerial photo, January 2023 (USGS/USDA)", "watauga": "NAIP aerial photo, October 2022 (USGS/USDA)", "bridger": "NAIP aerial photo, September 2021 (USGS/USDA)",
         "beemster": "PDOK aerial photo 2026", "zwalm": "Flanders aerial photo, winter 2026 (Digitaal Vlaanderen)", "tieltwinge": "Flanders aerial photo, winter 2026 (Digitaal Vlaanderen)"}
KIND = {"land": "land", "home": "home"}

def link(medium, content): return f"https://plotflight.com/?utm_source=youtube&utm_medium={medium}&utm_campaign=channel&utm_content={content}"

def sources(slug):
    out = []
    for _, _, s in EX[slug]["facts"]:
        x = s.split(" · ")[-1].strip()
        if x not in out: out.append(x)
    return "; ".join(out + [PHOTO[slug]])

def note(slug, extra=""):
    e = EX[slug]
    return (f"PlotFlight example film, {e['where']}, {e['region']}. Facts from the public records: "
            + ". ".join(f"{a}: {b} ({c})" for a, b, c in e["facts"]) + f". {extra}Made from maps, elevation data and aerial photos, no drone. An example, not for sale.")

def upload(n, slug, form, title, body, tags, hashtags, thumb=None, extra=""):
    e, short, uid = EX[slug], form == "short", f"{slug}-{form}"
    home = e["type"] == "home"
    cta = ("See your own home from above at plotflight.com (link on our channel page)." if home else "See your own land from above at plotflight.com (link on our channel page).") if short \
        else f"See your own {'home' if home else 'land'} from above (one preview picture is free): {link('video', slug)}"
    desc = f"{body}\n\n{cta}\n\nThis is an example, not for sale. Made from official maps and aerial photos, without a drone; not a survey or legal advice.\n\nSources: {sources(slug)}.\n\n{hashtags}"
    return {"order": n, "id": uid, "example": slug, "form": form, "title": f"PlotFlight {n}: {e['kind']}, {e['where']} ({'Short' if short else '16:9'})", "business": "plotflight",
            "videoUrl": e["tall"] if short else e["wide"], "seconds": e["seconds"], "ytTitle": title, "ytDescription": desc, "ytTags": tags,
            "thumb": None if short else f"thumbs/{slug}.jpg", "thumbWords": thumb, "note": note(slug, extra), "status": "ready"}

US = "land, buying land, vacant land, land for sale tips, real estate, land agent, property lines, aerial view"
U = [
 upload(1, "brewster", "wide", "162 Acres of Texas Canyon, and No Mapped Road Touches It", "Nearly 162 acres of dry canyon country, 15 miles by road from Terlingua, and we found no mapped road along its boundary. Before you buy land like this, ask for the legal access in writing.",
        US + ", brewster county, terlingua, landlocked land, west texas", "#land #texas #realestate", "NO MAPPED ROAD"),
 upload(2, "llano", "wide", "This Lake LBJ Peninsula Is 64% Flood Zone", "2.2 acres with water around it, and 64% of it lies in FEMA flood zone AE. The film shows where that zone runs, so you can see what is left.",
        US + ", lake lbj, waterfront land, flood zone ae, fema flood map, llano county", "#waterfront #texas #realestate", "64% FLOOD ZONE"),
 upload(3, "crescent", "short", "830 Feet of Florida Lakeshore, Seen From Above", "15.8 acres on Crescent Lake, with about 830 ft of shoreline and only 6% in FEMA zone AE.",
        US + ", florida land, lakefront, crescent lake, putnam county", "#florida #lakefront #land"),
 upload(4, "beemster", "wide", "This Dutch Field Lies 4 Metres Below Sea Level", "4.25 hectares of level farmland in the Beemster polder, about 4 metres below sea level. A ditch runs along about 830 m of its boundary, and the whole lot is inside a UNESCO World Heritage site.",
        "polder, beemster, netherlands, below sea level, dutch farmland, unesco world heritage, farmland, geography, land, aerial view", "#netherlands #polder #farmland", "BELOW SEA LEVEL"),
 upload(5, "watauga", "wide", "20 Acres of North Carolina Mountain: Only 0.2 Acres Are Gentle", "20.2 acres of mountainside, 14 miles by road from Boone, between 4,200 and 4,750 ft. Only about 0.2 acres has a slope under 15%, which is worth knowing before you plan a driveway.",
        US + ", north carolina, watauga county, boone nc, mountain land, steep land", "#northcarolina #mountains #land", "0.2 GENTLE ACRES"),
 upload(6, "blanco", "short", "On Paper It Is 16.71 Acres. On the Map, 15.", "One wooded hillside in Blanco County, Texas, two sizes: 16.71 acres on the deed and 15.0 acres by the mapped outline. Only a survey settles which one is right.",
        US + ", blanco county, texas hill country, land survey, acreage", "#texas #hillcountry #land"),
 upload(7, "bridger", "wide", "233 Acres in Montana, and FEMA Has Not Studied the Flood Risk", "233.4 acres of grazing and forest land under the Bridger Range, in FEMA zone D: flood risk is possible, but nobody has determined it. About 19.9 acres has a slope under 15%.",
        US + ", montana land, bridger range, gallatin county, ranch land, fema zone d", "#montana #ranchland #land", "ZONE D?"),
 upload(9, "hale", "wide", "77 Acres of Texas Without a Hill", "76.8 acres of level farmland on the High Plains, 7 miles by road from Plainview, with about 1,290 ft along a county road. Flat does not mean dry: 6% of it is in FEMA flood zone A.",
        US + ", hale county, plainview, texas farmland, high plains", "#farmland #texas #land", "NOT ONE HILL"),
 upload(10, "gregg", "wide", "A Texas Home From Above, Without a Drone", "A home built in 2022 on a 0.24-acre lot in Longview, Gregg County. Every picture comes from an official aerial photo and elevation data; no drone went up.",
        "real estate, real estate video, home video, listing video, longview texas, gregg county, drone alternative, realtor, aerial view", "#realestate #texas #realtor", "NO DRONE USED"),
 upload(11, "zwalm", "wide", "A Belgian Meadow 7 Metres From the Brook: 61% Can Flood", "2.73 hectares beside the Zwalmbeek in East Flanders. By the open flood maps 61% of it is flood-prone; this is not the official P-score or G-score, which a seller must state.",
        "belgium, flanders, zwalm, farmland, flood maps, land, meadow, aerial view, buying land", "#belgium #flanders #land", "61% FLOOD-PRONE"),
 upload(13, "crescent", "wide", "15.8 Acres Between a Highway and a Florida Lake", "One side is a highway, the other is Crescent Lake: about 970 ft of road frontage and about 830 ft of shoreline. The water line moves, so a survey sets the boundary.",
        US + ", florida land, lakefront, crescent lake, putnam county", "#florida #lakefront #realestate", "830 FT SHORELINE"),
 upload(14, "hale", "short", "77 Acres Near Plainview, Texas, and All of It Is Level", "76.8 acres near Plainview, Texas, all of it level, with about 1,290 ft along a county road.",
        US + ", hale county, plainview, texas farmland, high plains", "#farmland #texas #highplains"),
 upload(15, "blanco", "wide", "15 Acres of Texas Hill Country: Where Is the Gentle Ground?", "15.0 acres of wooded hillside with about 730 ft along the road, and only about 2.4 acres with a slope under 15%. The film shows where they are.",
        US + ", blanco county, texas hill country, build on a slope", "#texas #hillcountry #realestate", "2.4 GENTLE ACRES"),
 upload(17, "gillespie", "wide", "19 Acres Near Fredericksburg, Texas: Less Than Half Is Gentle", "19.2 acres of hillside, about 15 miles by road from Fredericksburg. About 8.5 acres has a slope under 15%, and no mapped road touches the boundary.",
        US + ", gillespie county, fredericksburg texas, texas hill country", "#texas #hillcountry #land", "LESS THAN HALF"),
 upload(18, "tieltwinge", "wide", "A Home in Flanders From Above, With the Houses Standing Up", "A detached house on a level lot of 1,186 m² in Tielt-Winge. The house heights come from the public laser survey of 2013–2015; newer buildings stay flat.",
        "belgium, flanders, tielt-winge, real estate, home video, lidar, aerial view, listing video", "#belgium #flanders #realestate", "BUILT FROM LASER", extra="The house heights come from the public laser survey of 2013–2015, and newer buildings stay flat. "),
]
def script(n, slug, title, body, lines, check, tags, hashtags, extra=""):
    e = EX[slug]; words = sum(len(l["say"].split()) for l in lines)
    desc = f"{body}\n\n{check}\n\nThis is an example, not for sale. Not a survey or legal advice.\n\nSee your own land from above at plotflight.com (link on our channel page).\n\nSources: {sources(slug)}.\n\n{hashtags}"
    return {"order": n, "id": f"photos-{slug}", "example": slug, "form": "short", "title": f"PlotFlight {n}: What the photos don't show, {e['where']} (Short)", "business": "plotflight", "videoUrl": None,
            "ytTitle": title, "ytDescription": desc, "ytTags": tags, "thumb": None, "thumbWords": None, "note": note(slug, extra), "status": "to render", "script": lines, "words": words, "seconds": round(words / 2.5) + 2}
def L(say, show): return {"say": say, "show": show}
U += [
 script(8, "brewster", "162 Acres of Canyon. How Do You Get In?", "Nearly 162 acres in West Texas, and no mapped road touches the boundary. That does not prove there is no way in; it means you ask.", [
   L("162 acres of canyon. How do you get in?", "The canyon fills the screen, the outline is already there; the question stands big on top."),
   L("This is Brewster County, Texas.", "Slow turn over the ridges."),
   L("We laid every mapped road over this land.", "All mapped roads draw in, one by one, white."),
   L("Not one touches the boundary.", "The outline pulses gold; the gap to the nearest road stays empty."),
   L("Is there no way in? Not necessarily.", "A dotted line with a question mark crosses the gap."),
   L("You may cross a neighbour's land, if you have the right.", "The dotted line runs over the neighbour's land."),
   L("That right is called an easement. Think of a hallway through someone else's house.", "The word EASEMENT; the dotted line becomes a corridor."),
   L("So ask for it in writing, before you buy.", "A simple page icon with a tick box."),
   L("The photos show a view. They don't show the way in.", "Back out: the whole canyon, no road."),
   L("Real land, an example, not for sale.", "PlotFlight mark, plotflight.com.")],
   "Check it yourself: ask the seller, a title company or the county clerk for the recorded access.", US + ", easement, landlocked land, brewster county, west texas", "#land #texas #realestate"),
 script(12, "llano", "Almost Two Thirds of This Lake Lot Is Flood Zone", "2.2 acres on Lake LBJ with 64% in FEMA zone AE. Over 30 years, a yearly 1% chance adds up to about 26%, FEMA says.", [
   L("Almost two thirds of this lake lot is flood zone.", "The peninsula from above; blue washes over 64% of it."),
   L("It is a peninsula on Lake LBJ, in Texas.", "Slow turn, the lake around it."),
   L("2.2 acres. Water on both long sides.", "The outline draws itself."),
   L("The blue part is FEMA zone AE.", "The words ZONE AE on the blue part."),
   L("There, a big flood has at least a 1 percent chance every year.", "A counter: 1 in 100."),
   L("That sounds small. But you roll that dice every year.", "A dice rolls once per year, a row of 30 appears."),
   L("Over 30 years, it adds up to about 1 in 4.", "The row fills: about 26%."),
   L("So look at the map before you look at the view.", "The blue part next to the dry part."),
   L("Real land, an example, not for sale.", "PlotFlight mark, plotflight.com.")],
   "Check it yourself, free: type an address at msc.fema.gov, FEMA's own flood map site.", US + ", flood zone ae, fema flood map, lake lbj, waterfront land", "#floodzone #texas #realestate"),
 script(16, "watauga", "20 Acres of Mountain. Guess How Much Is Gentle.", "20.2 acres near Boone, North Carolina, and only about 0.2 acres has a slope under 15%.", [
   L("20 acres of mountain. Guess how much is gentle.", "The autumn woods, the outline, a big question mark."),
   L("Half? A quarter?", "50% and 25% appear and are crossed out."),
   L("About 0.2 acres. That is one percent.", "The gentle bits light up: tiny specks."),
   L("This is Watauga County, North Carolina.", "Slow turn over the slope."),
   L("The typical slope here is 41 percent.", "A slope triangle appears on the land."),
   L("Walk 100 feet, and you climb 41.", "The triangle: 100 ft along, 41 ft up."),
   L("A driveway up that costs more than one on flat ground.", "A line zigzags up the slope."),
   L("Photos make a hill look flat. The height map does not.", "The aerial photo flattens, then rises again."),
   L("Real land, an example, not for sale.", "PlotFlight mark, plotflight.com.")],
   "Check it yourself, free: the USGS National Map shows elevation for the whole United States.", US + ", steep land, north carolina, boone nc, slope, mountain land", "#northcarolina #mountains #land"),
 script(19, "beemster", "This Field Used to Be the Bottom of a Lake", "Dutch farmland about 4 metres below sea level, on land that was a lake until 1612.", [
   L("This field used to be the bottom of a lake.", "The green field; water rises over it and stays."),
   L("Right now it lies 4 metres below the sea.", "A height line: sea level far above the grass."),
   L("It is in the Beemster, in the Netherlands.", "Pull back: straight fields to the horizon."),
   L("In 1612, windmills had pumped the lake dry.", "The water sinks away; the field appears; 1612."),
   L("So why does it stay dry today?", "One drop falls on the field."),
   L("Rain runs into the ditches, and pumps lift it out.", "Arrows: field, ditch, pump, up."),
   L("Like a boat that is always being bailed out.", "A simple boat with a bucket, once."),
   L("This lot has about 830 metres of ditch along it.", "The ditch lights up blue along the boundary."),
   L("Real land, an example, not for sale.", "PlotFlight mark, plotflight.com.")],
   "Check it yourself, free: the Dutch height map is at ahn.nl. The year 1612: whc.unesco.org/en/list/899.", "polder, beemster, netherlands, below sea level, dutch windmills, unesco world heritage, geography, land", "#netherlands #polder #geography"),
 script(20, "bridger", "This Flood Map Says: We Don't Know", "233.4 acres in Montana in FEMA zone D: flood hazards are possible, but not determined.", [
   L("This flood map says: we don't know.", "The Montana foothills; a grey layer with a question mark."),
   L("These are 233 acres in Gallatin County, Montana.", "The outline draws itself."),
   L("Most flood maps say yes or no.", "Blue = in the zone; clear = outside it."),
   L("This one is zone D.", "A big D on the grey layer."),
   L("It means nobody has studied the risk here.", "The words POSSIBLE, NOT DETERMINED."),
   L("Like a weather report that says: we didn't look outside.", "A closed window, once."),
   L("Three mapped streams cross this land, part of the year.", "Three blue lines light up."),
   L("So no answer is not the same as safe.", "NO ANSWER, not equal to, SAFE."),
   L("Real land, an example, not for sale.", "PlotFlight mark, plotflight.com.")],
   "Check it yourself, free: look for the zone letter at msc.fema.gov.", US + ", fema zone d, flood map, montana land, gallatin county", "#floodzone #montana #land",
   extra="Three mapped streams run part of the year. "),
]
U.sort(key=lambda u: u["order"])
CHANNEL = {
 "id": "UCxCvZrFRBi13gXM5iwEUnvg", "name": "PlotFlight", "handles": ["@PlotFlight", "@PlotFlightVideo", "@PlotFlightFilms"], "email": "hello@plotflight.com",
 "description": "Real pieces of land and homes, seen from above, with the facts the listing photos don't show: how steep it is, where the flood zone runs, whether a road reaches it. Every fact comes from public records, and every video names its sources.\n\n"
   "PlotFlight makes these flyover films for estate agents and owners, from official maps and aerial photos, without a drone. The land on this channel is shown as an example and is not for sale. See your own land from above at plotflight.com.",
 "links": [{"title": "See your own land from above", "url": "https://plotflight.com/?utm_source=youtube&utm_medium=profile&utm_campaign=channel"},
           {"title": "Who we are and how to check us", "url": "https://plotflight.com/about/?utm_source=youtube&utm_medium=profile&utm_campaign=channel"}],
}
FORMAT = {"name": "What the photos don't show", "length": "25-40 s, 1080x1920",
 "rule": "One real parcel, one public fact, one everyday comparison, one free way to check it yourself. First picture is the land, sharp, with the question on it; never a black or fading first frame. Sentences of at most 14 words. Ends with: Real land, an example, not for sale."}
PLAN = [{"week": w + 1, "uploads": [u["id"] for u in U[w * 5:w * 5 + 5]]} for w in range(4)]
LATER = {"dutch": [{"example": s, "wide": w, "tall": t, "why": "Dutch-spoken text for Flanders and the Netherlands: keep for a Dutch playlist once Dutch pages bring visitors; an English channel should not mix languages in its first month."}
  for s, w, t in [("zwalm", "d3c18b75fab260e2", "eb58f9a911e8a5b9"), ("tieltwinge", "20661b7a2e3b3c01", "26bf10bf6ab102a5"), ("beemster", "23b42f47e1604f38", "45d5f5a440c397a1")]]}
(HERE / "kits.json").write_text(json.dumps({"channel": CHANNEL, "format": FORMAT, "plan": PLAN, "uploads": U, "later": LATER}, ensure_ascii=False, indent=1) + "\n")
print(len(U), [(u["id"], u.get("words"), u["seconds"], len(u["ytTitle"])) for u in U])
