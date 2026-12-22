"""Read float arrays from a VTK XML PolyData file (appended, base64, zlib) without VTK installed.
Used for the ETOPO1 10-arc-minute grid that pyvista hosts (EarthModels/ETOPO_10min_Ice.vtp, NOAA ETOPO1 Ice, public domain)."""
import base64, math, re, struct, zlib
import numpy as np


def read_arrays(path, names=("altitude", "Points")):
    raw = open(path, "rb").read()
    head = raw[:raw.index(b"<AppendedData")].decode("latin-1")
    start = raw.index(b"_", raw.index(b"<AppendedData")) + 1
    out = {}
    for m in re.finditer(r'<DataArray type="(\w+)" Name="(\w+)"(?: NumberOfComponents="(\d+)")? format="appended".*?offset="(\d+)"', head):
        typ, name, comps, off = m.group(1), m.group(2), int(m.group(3) or 1), int(m.group(4))
        if name not in names: continue
        p = start + off
        nb = struct.unpack("<I", base64.b64decode(raw[p:p + 8])[:4])[0]
        hlen = 4 * math.ceil(4 * (3 + nb) / 3)
        hdr = struct.unpack(f"<{3 + nb}I", base64.b64decode(raw[p:p + hlen])[:4 * (3 + nb)])
        csz = hdr[3:]
        dlen = 4 * math.ceil(sum(csz) / 3)
        data = base64.b64decode(raw[p + hlen:p + hlen + dlen])[:sum(csz)]
        buf, q = [], 0
        for c in csz: buf.append(zlib.decompress(data[q:q + c])); q += c
        dt = {"Float32": "<f4", "Float64": "<f8", "Int64": "<i8"}[typ]
        a = np.frombuffer(b"".join(buf), dtype=dt)
        out[name] = a.reshape(-1, comps) if comps > 1 else a
    return out
