import json,sys,concurrent.futures as cf,gen
K=json.load(open("keys.json"));NO={"f_pills","m_clay","n_king"}
names=sys.argv[1:] or [k for k in K if not any(r["name"]==k for r in gen.led())]
list(cf.ThreadPoolExecutor(4).map(lambda k:gen.img(k,K[k],None if k in NO else "cast"),names)); print("mine",gen.spent())
