"""Image-to-video shots. Acting is described in order; the camera stays locked so shots cut cleanly."""
import sys, gen, concurrent.futures as cf
T="Hand-painted 2D cartoon animation, same drawing style and characters as the image, bold ink outlines. Snappy expressive acting. Static camera. No new people, no text. "
V={
"a":("a2",3,"The guard walks towards the right on the spot, pinching his nose shut with his fingers, he glances back over his shoulder at the carriage and gags. Horses trot, wheels turn, dust, green smell wisps rise from the closed carriage. Curtains stay closed."),
"c":("c2",3,"The emperor laughs, then swings his raised arm down across the table and knocks over the little wooden kings; they fall and roll over the map. He grins proudly. Torches flicker."),
"d":("d_mirror",3,"The skeleton in the mirror cheerfully waves its bony hand and nods its skull. The emperor gasps, his jaw trembles and he leans back in fear. Candle flames flicker."),
"e":("e_ships",3,"The three ships sail steadily away towards the horizon, getting smaller, sails full of wind, passengers waving. The emperor keeps pointing, beads of his crown swinging, sleeve blowing in the wind."),
"f":("f3",3,"The alchemist pours the shining liquid silver into the bowl, chuckles and looks up proudly, wiggling his eyebrows. Green steam swirls, fire flickers, the silver pills gleam."),
"g":("g2",4,"He puts the silver ball into his mouth, closes his mouth and swallows with a gulp, smiles proudly for a moment. Then his smile drops, his eyes bulge and cross, his cheeks puff up and his face slowly turns green."),
"h":("h2",3,"The sick emperor fans himself weakly, his eyes close, his hand with the fan drops into his lap, his head sinks down onto his chest and he goes completely still, his crown tipping forward. The carriage sways gently."),
"i":("i2",3,"The two men stare in horror, look at each other, look nervously left and right, then quickly pull both crimson curtains shut in front of themselves so the picture becomes dark. The emperor in the foreground does not move at all."),
"j":("j_dinner",3,"The round man's hand quickly grabs the bowl of rice and pulls it inside behind the red curtain, the curtain falls shut. The kneeling servant looks surprised with an empty tray, then bows."),
"k":("k3",3,"The soldiers shake the basket and a stream of silver fish tumbles out into the wooden cart, filling it. The old man holds his nose and nods. Green smell clouds drift out of the carriage, its curtains stay closed."),
"l":("l2",3,"The guard with the raised finger opens his mouth to ask a question; the round man in purple shakes his head slowly with a threatening smile, finger on his lips; the guard shuts his mouth, lowers his hand and gulps. The others hold their breath with puffed cheeks."),
"m":("m_clay",3,"Everything is completely still, lamps flicker; only the front clay soldier moves: he slides his eyes to the side, then winks."),
"n":("n_king",3,"The king takes a huge happy bite of the cream bun, chews with full cheeks and reaches for the next one. Candles flicker."),
}
def go(k): i,s,p=V[k]; gen.vid(k,T+p,i,s)
if __name__=="__main__": list(cf.ThreadPoolExecutor(3).map(go,sys.argv[1:])); print("mine",gen.spent())
