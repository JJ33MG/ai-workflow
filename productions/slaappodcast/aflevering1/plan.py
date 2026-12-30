from text import P
N=len(P)
def u(i,a=.55): return max(0,(i/(N-1)-a)/(1-a))      # 0 until 55% of the paragraphs, then to 1
def speed(i): return round(.80-.06*u(i),3)            # founder's .8, easing to .74
def pauses(i): return .95+.75*u(i), 1.95+1.75*u(i)    # after a sentence, after a paragraph
def level(i): return -4.0*u(i)                        # dB
