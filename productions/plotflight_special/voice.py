"""Voice-overs of the two films (local Kokoro): /tmp/claude-0/tts/bin/python3 voice.py <out dir>"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from voicekit import narrate
C = [dict(text="Somebody owns this crater.", mood="tense", pause=.35),
     dict(text="It's three quarters of a mile wide.", mood="plain", pause=.35),
     dict(text="Stand the Washington Monument inside...", mood="build", pause=.25),
     dict(text="and the tip only just reaches the rim.", mood="punch", pause=.45),
     dict(text="A meteorite did this, about fifty thousand years ago.", mood="hush", pause=.35),
     dict(text="One man claimed it, to mine the iron.", mood="plain", pause=.3),
     dict(text="He never found it.", mood="dry", pause=.35),
     dict(text="But his family still owns the hole.", mood="punch", pause=.55),
     dict(text="PlotFlight dot com.", say="Plot Flight dot com.", mood="plain", pause=.6)]
F = [dict(text="This glass house keeps flooding.", mood="tense", pause=.5),
     dict(text="Its architect put it on steel legs, above the known flood level.", mood="plain", pause=.45),
     dict(text="Three years later, the river came in.", mood="dry", pause=.6),
     dict(text="In nineteen ninety-six, five feet of water stood inside.", mood="build", pause=.6),
     dict(text="In two thousand eight, it came back.", mood="hush", pause=.6),
     dict(text="So before you fall for the view...", mood="tense", pause=.2),
     dict(text="look at the land.", say="look, at the land.", mood="punch", pause=.4),
     dict(text="PlotFlight dot com.", say="Plot Flight dot com.", mood="plain", pause=.6)]
for n, l in (('crater', C), ('farnsworth', F)):
    r = narrate(l, f'{sys.argv[1]}/{n}.wav'); print(n, r['total']); [print(' ', x['start'], x['end'], x['text']) for x in r['lines']]
