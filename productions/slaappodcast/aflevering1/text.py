# (section, [paragraph = [sentences]]). Spoken text only. Title is not spoken.
P=[
["Good evening.","There is nothing you need to do now, and nowhere you need to be.","Tonight we are going for a slow walk through old London, just as the light is going, behind a man who carries a long wooden pole."],
["You don't have to follow every word.","If you drift away, the walk will go on quietly without you.","So let your shoulders settle, and let your hands grow heavy, and we will begin."],
["Imagine an evening in autumn, somewhere around the middle of the eighteen hundreds.","Perhaps it has been raining, very lightly, and the paving stones are dark and smooth.","The sky above the chimneys is the colour of a pigeon's wing."],
["And here he comes, our lamplighter, walking at his own unhurried pace.","At the end of his pole there is a small flame.","Every evening he carries it from street to street, and from lamp to lamp."],
["He comes to the first post, and he stops.","He reaches up with the pole, and opens the gas, and touches it with the flame.","And there is a warm circle of light, resting on the wet stones."],
["In those days, there was no glowing mantle inside the lamp.","There was only the open flame itself, wide and flat and thin.","One kind of burner had a narrow slit across the top, and it spread the flame out like a little wing.","People called it the batswing.","Another kind was called the fishtail."],
["So all along the street, in every glass lantern, there is a small bright wing, or the tail of a small bright fish.","Imagine them there, hardly moving, behind the glass."],
["Just below the lantern, there is a short iron bar, reaching out from the post.","It looks like an ornament, but it had a simple use.","It was a place to rest a ladder.","A lamplighter could lean his ladder there, and climb up, and see to the lamp."],
["It had not always been like this.","Before the gas came, a London street at night was a very dark place.","There were some oil lamps, here and there, and perhaps a candle in a window.","And there was the moon.","People had a friendly old name for the moon.","They called it the parish lantern."],
["Then, in the year eighteen hundred and seven, a man named Frederick Winsor lit up a part of Pall Mall, with a new kind of light.","It needed no candle, and no oil.","It was gas, travelling quietly along a pipe."],
["Pall Mall is a gentle place to begin.","It was named after a game, which people played there in the sixteen hundreds, with a ball, and a mallet.","So picture that, for a moment.","A long, quiet alley, and a ball, rolling slowly away over the ground."],
["A few years after Winsor's lamps, in eighteen hundred and twelve, there was a company to make the gas, with a royal charter, and a rather long name.","It was called the Gas Light and Coke Company.","You do not need to remember that."],
["At the very end of eighteen thirteen, there was gaslight on Westminster Bridge.","Imagine the lamps in a row above the river, and under each one, a long, soft reflection, trembling a little on the water."],
["The gas itself waited in great round iron holders, standing in deep tanks of water.","As the gas came in, the holder floated slowly upwards.","As the gas was used, it sank slowly down again.","Up, and then down.","Almost as if it were breathing."],
["The river does something very like it.","Twice a day the tide comes up the Thames, into the middle of London, and twice a day it goes out again.","It has no need to hurry.","It has always been on time."],
["Our lamplighter has turned a corner now.","Perhaps there is a man here, selling baked potatoes, beside a bright metal can, which he has polished until it shines.","The potatoes are hot, and the evening is cool.","In cold weather, people often bought one simply to warm their hands."],
["So imagine that you have one too.","It is wrapped in a little paper, and it sits in your coat pocket, and your hand is closed around it.","The warmth goes into your palm, and into each of your fingers.","And you walk on, a little more slowly than before."],
["Here is a square with tall trees in the middle.","They are plane trees.","Their bark comes away in broad, thin flakes, and leaves pale patches underneath, cream, and grey, and a soft green."],
["In Berkeley Square, there are plane trees that are thought to have been planted in seventeen eighty nine.","They were growing there before the first gas lamp was lit.","They are standing there tonight, in the dark, with all their branches still."],
["Later tonight, somewhere behind the rooftops, a bell will ring.","It will ring at nine o'clock.","For hundreds of years, the bell of Saint Mary le Bow rang at nine in the evening, and it was still ringing at nine, in the time of the gas lamps."],
["It was called the curfew.","The word comes from old French, and it meant, cover the fire.","When people heard the bell, it was time to draw the embers together, and cover them over, and let them sleep until the morning."],
["So perhaps, in a small room above the street, somebody will do that tonight.","The embers will be drawn together.","They will be covered over.","And the room will be warm for a long while yet."],
["Many years after this, Robert Louis Stevenson wrote a poem about a child at a window.","It is nearly time for tea, and the sun has left the sky.","And every evening, the child waits to see the lamplighter go by, with his lantern, and his ladder."],
["Perhaps there is a window like that in this street.","Our lamplighter looks up, and gives a small nod.","Then he walks on, to the next one."],
["The kindest part of the story is that it has not quite ended.","There are still more than a thousand gas lamps in London, and a small team of lamplighters who look after them.","Inside many of the lamps there is a little clock, which brings up the light as the evening comes.","And every two weeks, somebody climbs a ladder, and winds it."],
["Most people walk by, and do not notice.","The lamps simply begin to glow, a little softer than all the others."],
["And now the street is very quiet.","The stones are nearly dry.","Behind us, there is a long line of lights, and each of them is still burning."],
["There is nothing left for you to do.","He will see to the lamps.","You can let him walk ahead now, along the quiet street."],
["He stops.","He lifts his pole.","And there is a warm circle of light, resting on the stones."],
["Then he walks on.","One lamp.","And then another."],
["And a little further away, another."],
["And the light is soft, and the night is quiet."],
["And you can rest."],
]

# spelling for the voice only
SAY={"Berkeley Square":"Barkley Square","Pall Mall":"Pal Mal"}
def say(s):
    for a,b in SAY.items(): s=s.replace(a,b)
    return s
